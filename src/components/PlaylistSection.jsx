import React, { useState, useEffect } from 'react';
import { Music, ExternalLink, Plus, Sparkles, Trash2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { SITE_CONFIG } from '../data/config';
import { soundEngine } from '../utils/soundEngine';
import { subscribeNode, pushNode, deleteNode } from '../utils/realtimeSync';

export default function PlaylistSection() {
  const [sharedTracks, setSharedTracks] = useState([]);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [addedBy, setAddedBy] = useState('Wiam 🇫🇷');

  useEffect(() => {
    const unsub = subscribeNode('playlist', (data) => {
      if (!data) return;
      const list = Object.entries(data)
        .map(([id, item]) => ({ ...item, id, isCustom: true }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setSharedTracks(list);
    });
    return () => unsub();
  }, []);

  const handleAddTrack = async (e) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) return;
    soundEngine.playSuccess();

    const cleanTitle = title.trim();
    const cleanArtist = artist.trim();
    const q = encodeURIComponent(`${cleanArtist} ${cleanTitle}`);
    const newTrack = {
      title: cleanTitle,
      artist: cleanArtist,
      vibe: `Ajouté en direct par ${addedBy} ✨`,
      spotifyUrl: `https://open.spotify.com/search/${q}`,
      youtubeUrl: `https://www.youtube.com/results?search_query=${q}`,
      createdAt: Date.now(),
    };

    const tempId = `temp_${Date.now()}`;
    setSharedTracks((prev) => [{ ...newTrack, id: tempId, isCustom: true }, ...prev]);
    setTitle('');
    setArtist('');
    confetti({ particleCount: 40, spread: 60, origin: { y: 0.75 } });

    try {
      const res = await pushNode('playlist', newTrack);
      if (res?.name) {
        setSharedTracks((prev) =>
          prev.map((t) => (t.id === tempId ? { ...t, id: res.name } : t))
        );
      }
    } catch (err) {
      console.error('Erreur ajout playlist:', err);
    }
  };

  const handleRemoveTrack = (id) => {
    soundEngine.playPop();
    setSharedTracks((prev) => prev.filter((t) => t.id !== id));
    deleteNode(`playlist/${id}`);
  };

  const allTracks = [...sharedTracks, ...SITE_CONFIG.playlist];

  return (
    <section id="playlist" className="py-14 px-4 max-w-5xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
          <Music className="w-4 h-4" /> Casablanca 🇲🇦 ↔ Lyon 🇫🇷 • Temps Réel
        </span>
        <h2 className="font-handwriting text-4xl sm:text-5xl font-bold text-white drop-shadow">
          Notre Playlist Collaborative Spotify
        </h2>
        <p className="text-xs sm:text-sm text-white/75">
          Ajoute un morceau ici : il apparaît instantanément sur l’écran de l’autre 🎧
        </p>
      </div>

      <form
        onSubmit={handleAddTrack}
        className="bg-black/40 backdrop-blur-md border border-white/15 rounded-3xl p-5 flex flex-col md:flex-row items-center gap-3 shadow-xl"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titre du morceau..."
          className="w-full md:flex-1 px-4 py-2.5 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm text-white placeholder-white/45 focus:outline-none focus:border-emerald-400"
        />
        <input
          type="text"
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          placeholder="Artiste (ex: Nekfeu, Luidji, SZA...)"
          className="w-full md:flex-1 px-4 py-2.5 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm text-white placeholder-white/45 focus:outline-none focus:border-emerald-400"
        />
        <select
          value={addedBy}
          onChange={(e) => setAddedBy(e.target.value)}
          className="w-full md:w-auto px-4 py-2.5 rounded-full bg-[#240b18] border border-white/20 text-xs font-bold text-blush-200 focus:outline-none"
        >
          <option value="Wiam 🇫🇷">Par Wiam 🇫🇷</option>
          <option value="Ahmed 🇲🇦">Par Ahmed 🇲🇦</option>
        </select>
        <button
          type="submit"
          disabled={!title.trim() || !artist.trim()}
          className="w-full md:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-rose-950 text-xs sm:text-sm font-extrabold transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter à notre playlist 💖</span>
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {allTracks.map((track) => (
          <div
            key={track.id}
            className="bg-black/35 backdrop-blur-md border border-white/15 rounded-3xl p-5 flex items-center justify-between gap-4 text-white hover:border-emerald-400/40 transition"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white">{track.title}</h3>
                {track.isCustom && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                    <Sparkles className="w-2.5 h-2.5" /> Live
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-blush-200">{track.artist}</p>
              <p className="text-[11px] text-white/60">{track.vibe}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={track.spotifyUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-200 text-xs font-bold transition"
              >
                <span>Spotify</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={track.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 text-xs font-bold transition"
              >
                <span>YT</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              {track.isCustom && (
                <button
                  onClick={() => handleRemoveTrack(track.id)}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-rose-500/40 text-white/60 hover:text-white transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}