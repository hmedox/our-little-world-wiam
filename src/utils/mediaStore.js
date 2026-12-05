const CLOUDINARY_CLOUD_NAME = 'yzymqzps';
const CLOUDINARY_UPLOAD_PRESET = "Wiam's secret world";
const FIREBASE_DB_URL = 'https://our-little-world-wiam-default-rtdb.europe-west1.firebasedatabase.app';

export async function getAllCustomMedia() {
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/media.json`);
    if (!res.ok) throw new Error('Erreur lecture Firebase');
    const data = await res.json();
    if (!data) return [];

    return Object.entries(data)
      .map(([firebaseKey, item]) => ({
        ...item,
        id: firebaseKey,
      }))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch (err) {
    console.error('Erreur chargement médias temps réel:', err);
    return [];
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
    const handleStream = () => {
      refresh();
    };
    eventSource.addEventListener('put', handleStream);
    eventSource.addEventListener('patch', handleStream);
    eventSource.onerror = () => {
      // Fallback silencieux si la connexion SSE est interrompue
    };
  } catch {
    // Fallback sur le polling ci-dessous
  }

  const pollInterval = setInterval(refresh, 8000);

  return () => {
    if (eventSource) eventSource.close();
    clearInterval(pollInterval);
  };
}

export async function addCustomMedia({ file, title, note }) {
  const isVideo = file.type.startsWith('video/');

  // 1. Upload du fichier sur Cloudinary
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

  const cloudRes = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!cloudRes.ok) {
    const errText = await cloudRes.text();
    throw new Error(`Erreur upload Cloudinary : ${errText}`);
  }

  const cloudData = await cloudRes.json();

  // 2. Enregistrement des métadonnées dans Firebase Realtime Database
  const record = {
    type: isVideo ? 'video' : 'image',
    url: cloudData.secure_url,
    title: title?.trim() || (isVideo ? 'Notre moment en vidéo 🎬' : 'Nouveau souvenir ✨'),
    note: note?.trim() || 'Ajouté par Wiam 💖',
    date: new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    createdAt: Date.now(),
  };

  const fbRes = await fetch(`${FIREBASE_DB_URL}/media.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record),
  });

  if (!fbRes.ok) {
    throw new Error('Erreur sauvegarde Firebase');
  }

  const fbData = await fbRes.json();

  return {
    ...record,
    id: fbData.name,
  };
}

export async function deleteCustomMedia(id) {
  await fetch(`${FIREBASE_DB_URL}/media/${id}.json`, {
    method: 'DELETE',
  });
}
