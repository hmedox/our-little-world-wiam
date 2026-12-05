import { subscribeNode, pushNode, deleteNode } from './realtimeSync';

const CLOUDINARY_CLOUD_NAME = 'yzymqzps';
const CLOUDINARY_UPLOAD_PRESET = "Wiam's secret world";

async function uploadToCloudinary(file) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

  // Les vidéos peuvent être longues à envoyer : on laisse jusqu'à 3 minutes.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 180000);
  try {
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`,
      { method: 'POST', body: formData, signal: controller.signal }
    );
    if (!res.ok) {
      throw new Error(`Cloudinary (${res.status}): ${await res.text()}`);
    }
    const data = await res.json();
    return data.secure_url;
  } finally {
    clearTimeout(timer);
  }
}

function toList(data) {
  if (!data || typeof data !== 'object') return [];
  return Object.entries(data)
    .filter(([, item]) => item && typeof item === 'object' && item.url)
    .map(([id, item]) => ({ ...item, id }))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export function subscribeToCustomMedia(onUpdate) {
  return subscribeNode('media', (data) => onUpdate(toList(data)), 8000);
}

/**
 * Envoie le fichier sur Cloudinary puis enregistre le souvenir dans Firebase.
 * Si l'envoi Cloudinary échoue, on lève une erreur (au lieu d'un faux succès
 * visible uniquement sur cet appareil).
 */
export async function addCustomMedia({ file, title, note }) {
  const isVideo = file.type.startsWith('video/');
  const url = await uploadToCloudinary(file);

  const record = {
    type: isVideo ? 'video' : 'image',
    url,
    title: title?.trim() || (isVideo ? 'Notre moment en vidéo 🎬' : 'Nouveau souvenir ✨'),
    note: note?.trim() || 'Ajouté par Wiam 💖',
    date: new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    createdAt: Date.now(),
  };

  const { name } = await pushNode('media', record);
  return { ...record, id: name };
}

export async function deleteCustomMedia(id) {
  await deleteNode(`media/${id}`);
}
