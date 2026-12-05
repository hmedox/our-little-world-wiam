/*
 * Synchronisation temps réel Firebase (REST + SSE) partagée entre Ahmed et Wiam.
 *
 * Principes :
 *  - Firebase est la seule source de vérité. Le cache local ne sert qu'à afficher
 *    la dernière valeur connue du serveur pendant le chargement / hors-ligne.
 *  - Chaque écriture passe par une file d'attente persistante (outbox) stockée en
 *    localStorage, rejouée jusqu'à succès (au chargement, au retour du réseau,
 *    et périodiquement). Plus aucune donnée "uniquement locale" définitive.
 *  - Les ajouts utilisent une clé générée côté client (PUT path/key) : l'id est
 *    stable dès la création, pas de remplacement d'id temporaire.
 *  - Les vues affichées = valeur serveur + opérations encore en attente.
 */

export const FIREBASE_DB_URL =
  'https://our-little-world-wiam-default-rtdb.europe-west1.firebasedatabase.app';

const CACHE_PREFIX = 'wiam_rtdb_v2_cache_';
const OUTBOX_KEY = 'wiam_rtdb_v2_outbox';
const LEGACY_CACHE_PREFIX = 'wiam_rtdb_cache_';
const LEGACY_MEDIA_KEY = 'wiam_custom_media_fallback_v1';
const MIGRATION_FLAG = 'wiam_rtdb_v2_migrated';

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function lsGet(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function lsSet(key, value) {
  try {
    if (value === null || value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const splitPath = (p) => p.split('/').filter(Boolean);
const normPath = (p) => splitPath(p).join('/');

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
  }
}

/** Clé triable par date, unique entre appareils (même principe que les push-ids Firebase). */
export function generateKey() {
  const time = Date.now().toString(36).padStart(9, '0');
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(8)))
    .map((b) => (b % 36).toString(36))
    .join('');
  return `k${time}${rand}`;
}

/* ------------------------------------------------------------------ */
/*  Outbox persistante                                                 */
/* ------------------------------------------------------------------ */

let outbox = lsGet(OUTBOX_KEY, []);
if (!Array.isArray(outbox)) outbox = [];

function saveOutbox() {
  lsSet(OUTBOX_KEY, outbox.length ? outbox : null);
}

function enqueue(op) {
  outbox.push({ ...op, path: normPath(op.path), opId: generateKey() });
  saveOutbox();
  notifyAll();
  flushOutbox();
}

let flushing = false;
let flushGeneration = 0;

async function sendOp(op) {
  const url = `${FIREBASE_DB_URL}/${op.path}.json`;
  if (op.type === 'delete') {
    return fetchWithTimeout(url, { method: 'DELETE' });
  }
  return fetchWithTimeout(url, {
    method: op.type === 'update' ? 'PATCH' : 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(op.value),
  });
}

export async function flushOutbox() {
  if (flushing || outbox.length === 0) return;
  flushing = true;
  let changed = false;
  try {
    while (outbox.length > 0) {
      const op = outbox[0];
      let res;
      try {
        res = await sendOp(op);
      } catch {
        break; // réseau indisponible : on réessaiera plus tard
      }
      if (!res.ok && (res.status >= 500 || res.status === 429)) break;
      if (!res.ok) console.warn(`Firebase a refusé ${op.type} ${op.path} (${res.status})`);
      outbox.shift();
      saveOutbox();
      changed = true;
    }
  } finally {
    flushing = false;
  }
  if (changed) {
    flushGeneration++;
    refreshAll();
  }
}

/* ------------------------------------------------------------------ */
/*  Vue = valeur serveur + opérations en attente                       */
/* ------------------------------------------------------------------ */

function applyAt(root, relParts, op) {
  if (relParts.length === 0) {
    if (op.type === 'delete') return null;
    if (op.type === 'update') {
      const base = root && typeof root === 'object' ? { ...root } : {};
      Object.entries(op.value || {}).forEach(([k, v]) => {
        base[k] = clone(v);
      });
      return base;
    }
    return clone(op.value);
  }
  const base = root && typeof root === 'object' ? { ...root } : {};
  const [head, ...rest] = relParts;
  const next = applyAt(base[head], rest, op);
  if (next === null || next === undefined) delete base[head];
  else base[head] = next;
  return Object.keys(base).length ? base : null;
}

function getAt(root, parts) {
  let cur = root;
  for (const p of parts) {
    if (!cur || typeof cur !== 'object') return null;
    cur = cur[p];
  }
  return cur === undefined ? null : cur;
}

function hasServerValue(v) {
  return JSON.stringify(v ?? null).includes('".sv"');
}

function overlay(path, serverValue) {
  const parts = splitPath(path);
  let value = clone(serverValue ?? null);
  for (const op of outbox) {
    if (hasServerValue(op.value)) continue; // ex : incrément serveur, non simulable
    const opParts = splitPath(op.path);
    if (opParts.length >= parts.length && parts.every((p, i) => opParts[i] === p)) {
      // Op à l'intérieur (ou sur) du chemin écouté
      value = applyAt(value, opParts.slice(parts.length), op);
    } else if (opParts.every((p, i) => parts[i] === p)) {
      // Op sur un parent du chemin écouté
      const [first, ...rest] = parts.slice(opParts.length);
      if (op.type === 'delete') value = null;
      else if (op.type === 'set') value = clone(getAt(op.value, [first, ...rest]));
      else if (op.value && first in op.value) value = clone(getAt(op.value[first], rest));
    }
  }
  return value ?? null;
}

/* ------------------------------------------------------------------ */
/*  Lecture & abonnements                                              */
/* ------------------------------------------------------------------ */

const subscribers = new Set(); // { path, onData, lastServer }

function notify(sub) {
  sub.onData(overlay(sub.path, sub.lastServer));
}

function notifyAll() {
  subscribers.forEach(notify);
}

function refreshAll() {
  subscribers.forEach((sub) => sub.refresh());
}

/** Lit la valeur serveur. Renvoie { ok, value }. */
async function fetchServer(path) {
  try {
    const res = await fetchWithTimeout(`${FIREBASE_DB_URL}/${path}.json`, {}, 12000);
    if (!res.ok) return { ok: false };
    const value = await res.json();
    lsSet(CACHE_PREFIX + path, value);
    return { ok: true, value };
  } catch {
    return { ok: false };
  }
}

export async function readNode(path) {
  path = normPath(path);
  const r = await fetchServer(path);
  const server = r.ok ? r.value : lsGet(CACHE_PREFIX + path);
  return overlay(path, server);
}

export function subscribeNode(path, onData, pollMs = 5000) {
  path = normPath(path);
  let closed = false;
  let eventSource = null;
  let inFlight = false;
  let again = false;

  const sub = {
    path,
    onData: (v) => {
      if (!closed) onData(v);
    },
    lastServer: lsGet(CACHE_PREFIX + path),
    refresh: async () => {
      if (closed) return;
      if (inFlight) {
        again = true;
        return;
      }
      inFlight = true;
      try {
        do {
          again = false;
          const gen = flushGeneration;
          const r = await fetchServer(path);
          // Si une écriture a abouti pendant la lecture, la réponse peut être périmée
          if (gen !== flushGeneration) {
            again = true;
            continue;
          }
          if (r.ok) {
            sub.lastServer = r.value;
            notify(sub);
          }
        } while (again && !closed);
      } finally {
        inFlight = false;
      }
    },
  };

  subscribers.add(sub);
  notify(sub); // affichage immédiat depuis le cache
  sub.refresh();

  try {
    eventSource = new EventSource(`${FIREBASE_DB_URL}/${path}.json`);
    const onEvent = () => sub.refresh();
    eventSource.addEventListener('put', onEvent);
    eventSource.addEventListener('patch', onEvent);
  } catch {}

  const interval = setInterval(() => {
    flushOutbox();
    sub.refresh();
  }, pollMs);

  return () => {
    closed = true;
    subscribers.delete(sub);
    if (eventSource) eventSource.close();
    clearInterval(interval);
  };
}

/* ------------------------------------------------------------------ */
/*  Écritures                                                          */
/* ------------------------------------------------------------------ */

/** Remplace la valeur à `path`. */
export function writeNode(path, value) {
  enqueue({ type: 'set', path, value });
  return Promise.resolve(value);
}

/** Met à jour certains champs à `path` sans écraser les autres. */
export function updateNode(path, fields) {
  enqueue({ type: 'update', path, value: fields });
  return Promise.resolve(fields);
}

/** Ajoute un élément dans la liste `path`. Renvoie { name } (id définitif). */
export function pushNode(path, value) {
  const key = generateKey();
  enqueue({ type: 'set', path: `${normPath(path)}/${key}`, value });
  return Promise.resolve({ name: key });
}

export function deleteNode(path) {
  enqueue({ type: 'delete', path });
  return Promise.resolve();
}

/** Valeur spéciale Firebase : incrément atomique côté serveur. */
export const serverIncrement = (n = 1) => ({ '.sv': { increment: n } });

/* ------------------------------------------------------------------ */
/*  Migration des anciennes données restées uniquement en local        */
/* ------------------------------------------------------------------ */

function migrateLegacyLocalData() {
  if (lsGet(MIGRATION_FLAG)) return;
  try {
    const legacyKeys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(LEGACY_CACHE_PREFIX)) legacyKeys.push(k);
    }
    legacyKeys.forEach((k) => {
      const path = k.slice(LEGACY_CACHE_PREFIX.length);
      const data = lsGet(k);
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        Object.entries(data).forEach(([id, item]) => {
          // Ajouts jamais arrivés sur Firebase avec l'ancienne version
          if (id.startsWith('local_') && item && typeof item === 'object') {
            outbox.push({ type: 'set', path: `${path}/${generateKey()}`, value: item, opId: generateKey() });
          }
        });
      }
      localStorage.removeItem(k);
    });

    const legacyMedia = lsGet(LEGACY_MEDIA_KEY, []);
    if (Array.isArray(legacyMedia)) {
      legacyMedia.forEach((m) => {
        if (m && String(m.id).startsWith('local_') && String(m.url).startsWith('http')) {
          const { id, isCustom, ...record } = m;
          outbox.push({ type: 'set', path: `media/${generateKey()}`, value: record, opId: generateKey() });
        }
      });
    }
    localStorage.removeItem(LEGACY_MEDIA_KEY);
    saveOutbox();
  } catch {}
  lsSet(MIGRATION_FLAG, true);
}

/* ------------------------------------------------------------------ */
/*  Démarrage                                                          */
/* ------------------------------------------------------------------ */

if (typeof window !== 'undefined') {
  migrateLegacyLocalData();
  flushOutbox();
  window.addEventListener('online', () => {
    flushOutbox();
    refreshAll();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      flushOutbox();
      refreshAll();
    }
  });
  // Dernière chance d'envoyer avant de quitter la page
  window.addEventListener('pagehide', () => flushOutbox());
}
