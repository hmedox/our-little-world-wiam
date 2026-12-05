/*
 * Synchronisation temps réel partagée entre Ahmed et Wiam, via le SDK officiel
 * Firebase Realtime Database.
 *
 *  - Une seule connexion WebSocket par onglet (multiplexée pour toutes les
 *    sections) : instantané, et pas soumis à la limite des 6 connexions HTTP.
 *  - Le SDK applique les écritures immédiatement à l'écran puis les envoie,
 *    et se reconnecte tout seul après une coupure.
 *  - En plus, chaque écriture est notée dans une file persistante (localStorage)
 *    jusqu'à confirmation du serveur : si la page est fermée/rechargée avant
 *    l'envoi, elle est rejouée à la prochaine ouverture.
 *  - La dernière valeur reçue de chaque section est mise en cache pour un
 *    affichage immédiat au chargement.
 */

import { initializeApp } from 'firebase/app';
import {
  getDatabase,
  ref,
  onValue,
  get,
  set,
  update,
  remove,
} from 'firebase/database';

export const FIREBASE_DB_URL =
  'https://our-little-world-wiam-default-rtdb.europe-west1.firebasedatabase.app';

const app = initializeApp({
  projectId: 'our-little-world-wiam',
  databaseURL: FIREBASE_DB_URL,
});
const db = getDatabase(app);

const CACHE_PREFIX = 'wiam_rtdb_v3_cache_';
const OUTBOX_KEY = 'wiam_rtdb_v2_outbox'; // conservé : rejoue ce qui restait en attente
const LEGACY_CACHE_PREFIX = 'wiam_rtdb_cache_';
const LEGACY_MEDIA_KEY = 'wiam_custom_media_fallback_v1';
const MIGRATION_FLAG = 'wiam_rtdb_v2_migrated';
const OBSOLETE_KEYS = ['wiam_rtdb_v2_tree'];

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

const normPath = (p) => p.split('/').filter(Boolean).join('/');

/** Clé triable par date, unique entre appareils. */
export function generateKey() {
  const time = Date.now().toString(36).padStart(9, '0');
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(8)))
    .map((b) => (b % 36).toString(36))
    .join('');
  return `k${time}${rand}`;
}

/* ------------------------------------------------------------------ */
/*  File persistante des écritures non confirmées                      */
/* ------------------------------------------------------------------ */

function readOutbox() {
  const box = lsGet(OUTBOX_KEY, []);
  return Array.isArray(box) ? box : [];
}

function removeFromOutbox(opId) {
  // Relecture à chaque fois : plusieurs onglets peuvent partager la file.
  const box = readOutbox().filter((op) => op.opId !== opId);
  lsSet(OUTBOX_KEY, box.length ? box : null);
}

const inFlight = new Set();

function sendOp(op) {
  if (inFlight.has(op.opId)) return Promise.resolve();
  inFlight.add(op.opId);
  const r = ref(db, op.path);
  const p =
    op.type === 'delete'
      ? remove(r)
      : op.type === 'update'
        ? update(r, op.value)
        : set(r, op.value);
  return p
    .then(() => removeFromOutbox(op.opId))
    .catch((err) => {
      // Refus définitif du serveur (règles, données invalides) : on abandonne.
      console.warn(`Firebase a refusé ${op.type} ${op.path} :`, err?.message);
      removeFromOutbox(op.opId);
    })
    .finally(() => inFlight.delete(op.opId));
}

function enqueue(op) {
  const full = { ...op, path: normPath(op.path), opId: generateKey() };
  lsSet(OUTBOX_KEY, [...readOutbox(), full]);
  return sendOp(full);
}

/** Rejoue les écritures restées en attente (page fermée avant l'envoi). */
export function flushOutbox() {
  readOutbox().forEach((op) => {
    sendOp(op);
  });
}

/* ------------------------------------------------------------------ */
/*  Lecture & abonnements                                              */
/* ------------------------------------------------------------------ */

export function subscribeNode(path, onData) {
  path = normPath(path);
  const cached = lsGet(CACHE_PREFIX + path);
  if (cached !== null) onData(cached); // affichage immédiat

  return onValue(
    ref(db, path),
    (snap) => {
      const value = snap.val();
      lsSet(CACHE_PREFIX + path, value);
      onData(value);
    },
    (err) => console.warn(`Lecture ${path} refusée :`, err?.message)
  );
}

export async function readNode(path) {
  path = normPath(path);
  try {
    const snap = await get(ref(db, path));
    return snap.val();
  } catch {
    return lsGet(CACHE_PREFIX + path);
  }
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

/** Incrément atomique côté serveur (équivalent de increment() du SDK). */
export const serverIncrement = (n = 1) => ({ '.sv': { increment: n } });

/* ------------------------------------------------------------------ */
/*  Migration des anciennes données restées uniquement en local        */
/* ------------------------------------------------------------------ */

function migrateLegacyLocalData() {
  OBSOLETE_KEYS.forEach((k) => lsSet(k, null));
  if (lsGet(MIGRATION_FLAG)) return;
  try {
    const box = readOutbox();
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
          if (id.startsWith('local_') && item && typeof item === 'object') {
            box.push({ type: 'set', path: `${path}/${generateKey()}`, value: item, opId: generateKey() });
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
          box.push({ type: 'set', path: `media/${generateKey()}`, value: record, opId: generateKey() });
        }
      });
    }
    localStorage.removeItem(LEGACY_MEDIA_KEY);
    lsSet(OUTBOX_KEY, box.length ? box : null);
  } catch {}
  lsSet(MIGRATION_FLAG, true);
}

/* ------------------------------------------------------------------ */
/*  Démarrage                                                          */
/* ------------------------------------------------------------------ */

if (typeof window !== 'undefined') {
  migrateLegacyLocalData();
  flushOutbox();
}
