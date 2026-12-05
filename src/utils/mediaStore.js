const CLOUDINARY_CLOUD_NAME = 'yzymqzps';
const CLOUDINARY_UPLOAD_PRESET = "Wiam's secret world";
const FIREBASE_DB_URL = 'https://our-little-world-wiam-default-rtdb.europe-west1.firebasedatabase.app';
const LOCAL_MEDIA_KEY = 'wiam_custom_media_fallback_v1';

function getLocalMedia() {
  try {
    const raw = localStorage.getItem(LOCAL_MEDIA_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalMedia(items) {
  try {
    localStorage.setItem(LOCAL_MEDIA_KEY, JSON.stringify(items.slice(0, 20)));
  } catch {}
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function getAllCustomMedia() {
  const localItems = getLocalMedia();
  try {
    const res = await fetchWithTimeout(`${FIREBASE_DB_URL}/media.json`, {}, 6000);
    if (!res.ok) return localItems;
    const data = await res.json();
    if (!data) return localItems;

    const remoteItems = Object.entries(data).map(([firebaseKey, item]) => ({
      ...item,
      id: firebaseKey,
    }));

    const mergedMap = new Map();
    [...localItems, ...remoteItems].forEach((item) => mergedMap.set(item.id, item));
    return Array.from(mergedMap.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch {
    return localItems;
  }
}

export function subscribeToCustomMedia(onUpdate) {
  let eventSource = null;

  const refresh = async () => {
    const items = await getAllCustomMedia();
    onUpdate(items);
  };

  refresh();

  try {
    eventSource = new EventSource(`${FIREBASE_DB_URL}/media.json`);
    const handleStream = () => refresh();
    eventSource.addEventListener('put', handleStream);
    eventSource.addEventListener('patch', handleStream);
  } catch {}

  const pollInterval = setInterval(refresh, 8000);

  return () => {
    if (eventSource) eventSource.close();
    clearInterval(pollInterval);
  };
}

export async function addCustomMedia({ file, title, note }) {
  const isVideo = file.type.startsWith('video/');
  let mediaUrl = '';

  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    const cloudRes = await fetchWithTimeout(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`,
      { method: 'POST', body: formData },
      18000
    );

    if (!cloudRes.ok) {
      const errText = await cloudRes.text();
      throw new Error(`Cloudinary (${cloudRes.status}): ${errText}`);
    }

    const cloudData = await cloudRes.json();
    mediaUrl = cloudData.secure_url;
  } catch (cloudErr) {
    console.warn('Fallback local activé pour le média :', cloudErr.message);
    if (!isVideo && file.size <= 4 * 1024 * 1024) {
      mediaUrl = await fileToDataUrl(file);
    } else {
      mediaUrl = URL.createObjectURL(file);
    }
  }

  const record = {
    type: isVideo ? 'video' : 'image',
    url: mediaUrl,
    title: title?.trim() || (isVideo ? 'Notre moment en vidéo 🎬' : 'Nouveau souvenir ✨'),
    note: note?.trim() || 'Ajouté par Wiam 💖',
    date: new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    createdAt: Date.now(),
  };

  try {
    if (mediaUrl.startsWith('http')) {
      const fbRes = await fetchWithTimeout(
        `${FIREBASE_DB_URL}/media.json`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(record),
        },
        6000
      );
      if (fbRes.ok) {
        const fbData = await fbRes.json();
        const saved = { ...record, id: fbData.name };
        saveLocalMedia([saved, ...getLocalMedia()]);
        return saved;
      }
    }
  } catch {}

  const localRecord = { ...record, id: `local_${Date.now()}` };
  if (!mediaUrl.startsWith('blob:')) {
    saveLocalMedia([localRecord, ...getLocalMedia()]);
  }
  return localRecord;
}

export async function deleteCustomMedia(id) {
  saveLocalMedia(getLocalMedia().filter((item) => item.id !== id));
  try {
    await fetchWithTimeout(`${FIREBASE_DB_URL}/media/${id}.json`, { method: 'DELETE' }, 5000);
  } catch {}
}