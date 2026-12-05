const FIREBASE_DB_URL = 'https://our-little-world-wiam-default-rtdb.europe-west1.firebasedatabase.app';
const LOCAL_CACHE_PREFIX = 'wiam_rtdb_cache_';

function getLocalCache(path) {
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_PREFIX + path);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setLocalCache(path, data) {
  try {
    localStorage.setItem(LOCAL_CACHE_PREFIX + path, JSON.stringify(data));
  } catch {}
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function readNode(path) {
  try {
    const res = await fetchWithTimeout(`${FIREBASE_DB_URL}/${path}.json?t=${Date.now()}`);
    if (!res.ok) return getLocalCache(path);
    const data = await res.json();
    if (data !== null) setLocalCache(path, data);
    return data ?? getLocalCache(path);
  } catch {
    return getLocalCache(path);
  }
}

export async function writeNode(path, value) {
  setLocalCache(path, value);
  try {
    const res = await fetchWithTimeout(`${FIREBASE_DB_URL}/${path}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value),
    });
    if (!res.ok) throw new Error(`Firebase PUT ${path} failed (${res.status})`);
    return await res.json();
  } catch (err) {
    console.warn('Sauvegarde locale uniquement (Firebase indisponible) :', err.message);
    return value;
  }
}

export async function pushNode(path, value) {
  const localKey = `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const current = getLocalCache(path) || {};
  setLocalCache(path, { ...current, [localKey]: value });

  try {
    const res = await fetchWithTimeout(`${FIREBASE_DB_URL}/${path}.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value),
    });
    if (!res.ok) throw new Error(`Firebase POST ${path} failed (${res.status})`);
    const data = await res.json();
    const updated = { ...getLocalCache(path) };
    delete updated[localKey];
    updated[data.name] = value;
    setLocalCache(path, updated);
    return data;
  } catch (err) {
    console.warn('Ajout conservé localement (Firebase indisponible) :', err.message);
    return { name: localKey };
  }
}

export async function deleteNode(path) {
  const parts = path.split('/');
  if (parts.length === 2) {
    const [root, key] = parts;
    const current = getLocalCache(root);
    if (current && typeof current === 'object') {
      delete current[key];
      setLocalCache(root, current);
    }
  }
  try {
    await fetchWithTimeout(`${FIREBASE_DB_URL}/${path}.json`, {
      method: 'DELETE',
    });
  } catch {}
}

export function subscribeNode(path, onData, pollMs = 4000) {
  let eventSource = null;

  const refresh = async () => {
    const data = await readNode(path);
    if (data !== undefined) onData(data);
  };

  refresh();

  try {
    eventSource = new EventSource(`${FIREBASE_DB_URL}/${path}.json`);
    const handleEvent = () => refresh();
    eventSource.addEventListener('put', handleEvent);
    eventSource.addEventListener('patch', handleEvent);
  } catch {}

  const interval = setInterval(refresh, pollMs);

  return () => {
    if (eventSource) eventSource.close();
    clearInterval(interval);
  };
}