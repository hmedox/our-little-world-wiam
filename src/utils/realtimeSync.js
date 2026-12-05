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
      if (hasServerValue(op.value)) writeGeneration++;
      if (!res.ok) console.warn(`Firebase a refusé ${op.type} ${op.path} (${res.status})`);
      // Écriture confirmée : on l'applique à la copie serveur pour éviter tout clignotement
      // (les incréments serveur arriveront par le flux temps réel).
      if (res.ok && !hasServerValue(op.value)) {
        serverTree = applyAt(serverTree, splitPath(op.path), op);
        writeGeneration++;
        persistTree();
      }
      outbox.shift();
      saveOutbox();
      changed = true;
    }
  } finally {
    flushing = false;
  }
  if (changed) notifyAll();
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
/*                                                                     */
/*  Firebase REST est en HTTP/1.1 : le navigateur partage 6 connexions */
/*  par serveur entre TOUS les onglets. Les flux permanents (SSE)      */
/*  finissaient par occuper toutes les places et bloquer lectures et   */
/*  écritures. On n'utilise donc plus aucune connexion permanente :    */
/*  chaque onglet relit toute la base en une requête courte toutes les */
/*  ~2,5 s, et la connexion est libérée aussitôt.                      */
/* ------------------------------------------------------------------ */

const TREE_KEY = 'wiam_rtdb_v2_tree';
const POLL_VISIBLE_MS = 2500;
const POLL_HIDDEN_MS = 8000;

let serverTree = lsGet(TREE_KEY); // dernière copie connue de la base
let writeGeneration = 0; // incrémenté à chaque écriture confirmée
const subscribers = new Set(); // { path, onData }

let persistTimer = null;
function persistTree() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => lsSet(TREE_KEY, serverTree), 400);
}

function viewOf(path) {
  return overlay(path, getAt(serverTree, splitPath(path)));
}

function notifyAll() {
  subscribers.forEach((sub) => sub.onData(viewOf(sub.path)));
}

/** Lit `path` sur le serveur et met à jour la copie locale. */
async function fetchServer(path) {
  const gen = writeGeneration;
  try {
    const res = await fetchWithTimeout(`${FIREBASE_DB_URL}/${path}.json`, {}, 10000);
    if (!res.ok) return false;
    const data = await res.json();
    // Une écriture a été confirmée pendant la lecture : réponse peut-être périmée.
    if (gen !== writeGeneration) return false;
    serverTree = applyAt(serverTree, splitPath(path), { type: 'set', value: data });
    persistTree();
    return true;
  } catch {
    return false;
  }
}

let polling = false;
async function pollNow() {
  if (polling) return;
  polling = true;
  try {
    await flushOutbox();
    if (subscribers.size && (await fetchServer(''))) notifyAll();
  } finally {
    polling = false;
  }
}

let pollTimer = null;
function schedulePoll() {
  clearTimeout(pollTimer);
  const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
  pollTimer = setTimeout(async () => {
    await pollNow();
    schedulePoll();
  }, hidden ? POLL_HIDDEN_MS : POLL_VISIBLE_MS);
}

function resync() {
  pollNow();
  schedulePoll();
}

export async function readNode(path) {
  path = normPath(path);
  await fetchServer(path);
  return viewOf(path);
}

export function subscribeNode(path, onData) {
  const sub = { path: normPath(path), onData };
  subscribers.add(sub);
  onData(viewOf(sub.path)); // affichage immédiat depuis la dernière copie connue
  if (subscribers.size === 1) resync();
  return () => {
    subscribers.delete(sub);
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
  window.addEventListener('online', resync);
  window.addEventListener('focus', resync);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') resync();
  });
  // Dernière chance d'envoyer avant de quitter la page
  window.addEventListener('pagehide', () => flushOutbox());
}
