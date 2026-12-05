const FIREBASE_DB_URL = 'https://our-little-world-wiam-default-rtdb.europe-west1.firebasedatabase.app';

export async function readNode(path) {
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/${path}.json?t=${Date.now()}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function writeNode(path, value) {
  const res = await fetch(`${FIREBASE_DB_URL}/${path}.json`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  });
  if (!res.ok) throw new Error(`Firebase PUT ${path} failed`);
  return await res.json();
}

export async function pushNode(path, value) {
  const res = await fetch(`${FIREBASE_DB_URL}/${path}.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  });
  if (!res.ok) throw new Error(`Firebase POST ${path} failed`);
  return await res.json();
}

export async function deleteNode(path) {
  await fetch(`${FIREBASE_DB_URL}/${path}.json`, {
    method: 'DELETE',
  });
}

export function subscribeNode(path, onData, pollMs = 4000) {
  let eventSource = null;

  const refresh = async () => {
    const data = await readNode(path);
    onData(data);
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
