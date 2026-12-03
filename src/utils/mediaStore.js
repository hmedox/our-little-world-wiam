const DB_NAME = 'our_little_world_wiam_media';
const STORE_NAME = 'custom_memories';
const DB_VERSION = 1;

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllCustomMedia() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const items = (req.result || []).sort((a, b) => b.createdAt - a.createdAt);
      resolve(
        items.map((item) => ({
          ...item,
          url: URL.createObjectURL(item.blob),
        }))
      );
    };
    req.onerror = () => reject(req.error);
  });
}

export async function addCustomMedia({ file, title, note }) {
  const db = await openDB();
  const isVideo = file.type.startsWith('video/');
  const record = {
    id: `wiam_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type: isVideo ? 'video' : 'image',
    title: title?.trim() || (isVideo ? 'Notre moment en vidéo 🎬' : 'Nouveau souvenir ✨'),
    note: note?.trim() || 'Ajouté par Wiam 💖',
    date: new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }),
    blob: file,
    createdAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.add(record);
    req.onsuccess = () =>
      resolve({
        ...record,
        url: URL.createObjectURL(record.blob),
      });
    req.onerror = () => reject(req.error);
  });
}

export async function deleteCustomMedia(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
