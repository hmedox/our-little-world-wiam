import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Music,
  Disc3,
  Plus,
  ExternalLink,
  Link2,
  Heart,
  Check,
  Copy,
  Sparkles,
  Play,
  Trash2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { soundEngine } from '../utils/soundEngine';

const PLAYLIST_STORAGE_KEY = 'wiam_ahmed_spotify_tracks_v1';
const EMBED_STORAGE_KEY = 'wiam_ahmed_spotify_embed_v1';

// Morceaux par défaut inspirés des artistes de Wiam & Ahmed (Nekfeu, Damso, Laylow, Luidji, R&B)
const DEFAULT_TRACKS = [
  {
    id: 'sp-1',
    title: 'Écrire',
    artist: 'Nekfeu',
    addedBy: 'Ahmed 🇲🇦',
    dedication: 'Pour toutes les pages qu’on écrit entre le Maroc et la France',
    spotifyUri: 'track/33yAEqzKXexYM3WlOYtTfQ',
    spotifyUrl: 'https://open.spotify.com/search/Nekfeu%20Ecrire',
  },
  {
    id: 'sp-2',
    title: 'Θ. Macarena',
    artist: 'Damso',
    addedBy: 'Wiam 🇫🇷',
    dedication: 'Classique incontournable de nos soirées',
    spotifyUri: 'track/455AfCsHelper',
    spotifyUrl: 'https://open.spotify.com/search/Damso%20Macarena',
  },
  {
    id: 'sp-3',
    title: 'MEGATRON',
    artist: 'Laylow',
    addedBy: 'Ahmed 🇲🇦',
    dedication: 'Vibe digitale & nocturne rien que pour toi',
    spotifyUri: 'track/1BxfuPKGuaTgP7aM0Bbdwr',
    spotifyUrl: 'https://open.spotify.com/search/Laylow%20Megatron',
  },
  {
    id: 'sp-4',
    title: 'Gisèle - Part 4',
    artist: 'Luidji',
    addedBy: 'Wiam 🇫🇷',
    dedication: 'Douceur R&B pour penser à nous deux',
    spotifyUri: 'track/3cHyrEgdyYRjgJKSOiOtcS',
    spotifyUrl: 'https://open.spotify.com/search/Luidji%20Gisele',
  },
  {
    id: 'sp-5',
    title: 'Best Part (feat. H.E.R.)',
    artist: 'Daniel Caesar',
    addedBy: 'Nous deux 💖',
    dedication: 'Parce que tu es le meilleur chapitre de ma vie (08/11/2026)',
    spotifyUri: 'track/1RMJOxR6GRPsBHL8qeC2ux',
    spotifyUrl: 'https://open.spotify.com/track/1RMJOxR6GRPsBHL8qeC2ux',
  },
];

// Convertit n'importe quel lien Spotify (playlist, track, album) en URL d'intégration Embed
function parseSpotifyEmbedUrl(input) {
  if (!input) return null;
  const trimmed = input.trim();
  const match = trimmed.match(/spotify\.com\/(?:intl-[a-z]+\/)?(playlist|track|album|artist)\/([a-zA-Z0-9]+)/);
  if (match) {
    return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator&theme=0`;
  }
  const uriMatch = trimmed.match(/spotify:(playlist|track|album|artist):([a-zA-Z0-9]+)/);
  if (uriMatch) {
    return `https://open.spotify.com/embed/${uriMatch[1]}/${uriMatch[2]}?utm_source=generator&theme=0`;
  }
  return null;
}

export default function PlaylistSection() {
  const [tracks, setTracks] = useState(() => {
    try {
      const saved = localStorage.getItem(PLAYLIST_STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_TRACKS;
    } catch {
      return DEFAULT_TRACKS;
    }
  });

  const [embedUrl, setEmbedUrl] = useState(() => {
    try {
      return (
        localStorage.getItem(EMBED_STORAGE_KEY) ||
        'https://open.spotify.com/embed/track/1RMJOxR6GRPsBHL8qeC2ux?utm_source=generator&theme=0'
      );
    } catch {
      return 'https://open.spotify.com/embed/track/1RMJOxR6GRPsBHL8qeC2ux?utm_source=generator&theme=0';
    }
  });

  const [activeTrackId, setActiveTrackId] = useState('sp-5');
  const [spotifyLinkInput, setSpotifyLinkInput] = useState('');
  const [linkFeedback, setLinkFeedback] = useState('');

  // Formulaire d'ajout de son depuis le site
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newArtist, setNewArtist] = useState('');
  const [newAddedBy, setNewAddedBy] = useState('Wiam 🇫🇷');
  const [newDedication, setNewDedication] = useState('');
  const [newTrackUrl, setNewTrackUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const saveTracks = (updated) => {
    setTracks(updated);
    try {
      localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  };

  const handleApplySpotifyLink = (e) => {
    e.preventDefault();
    const parsed = parseSpotifyEmbedUrl(spotifyLinkInput);
    if (!parsed) {
      soundEngine.playError();
      setLinkFeedback('Colle un lien Spotify valide (ex: https://open.spotify.com/playlist/...)');
      return;
    }
    soundEngine.playSuccess();
    setEmbedUrl(parsed);
    setActiveTrackId(null);
    try {
      localStorage.setItem(EMBED_STORAGE_KEY, parsed);
    } catch {}
    setSpotifyLinkInput('');
    setLinkFeedback('Playlist / morceau Spotify synchronisé sur le site ✨');
    confetti({ particleCount: 55, spread: 65, origin: { y: 0.7 } });
    setTimeout(() => setLinkFeedback(''), 4000);
  };

  const handleSelectTrack = (track) => {
    soundEngine.playPop();
    setActiveTrackId(track.id);
    const parsed = parseSpotifyEmbedUrl(track.spotifyUrl);
    if (parsed) {
      setEmbedUrl(parsed);
    }
  };

  const handleAddTrack = (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newArtist.trim()) return;
    soundEngine.playSuccess();

    const searchFallback = `https://open.spotify.com/search/${encodeURIComponent(
      `${newTitle.trim()} ${newArtist.trim()}`
    )}`;

    const created = {
      id: `custom_${Date.now()}`,
      title: newTitle.trim(),
      artist: newArtist.trim(),
      addedBy: newAddedBy,
      dedication: newDedication.trim() || 'Ajouté à notre playlist Wiam & Ahmed 💖',
      spotifyUrl: newTrackUrl.trim() || searchFallback,
    };

    const updated = [created, ...tracks];
    saveTracks(updated);

    const parsed = parseSpotifyEmbedUrl(created.spotifyUrl);
    if (parsed) {
      setEmbedUrl(parsed);
      setActiveTrackId(created.id);
    }

    confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
    setNewTitle('');
    setNewArtist('');
    setNewDedication('');
    setNewTrackUrl('');
    setShowAddForm(false);
  };

  const handleRemoveTrack = (id) => {
    soundEngine.playPop();
    saveTracks(tracks.filter((t) => t.id !== id));
  };

  const handleCopyPlaylistForSpotify = () => {
    soundEngine.playSuccess();
    const textList = [
      '💖 Playlist Collaborative : Wiam 🇫🇷 & Ahmed 🇲🇦 (08/11/2026)',
      ...tracks.map((t, i) => `${i + 1}. ${t.title} — ${t.artist} (${t.addedBy})`),
    ].join('\n');

    navigator.clipboard?.writeText(textList);
    setCopied(true);
    confetti({ particleCount: 45, spread: 55, origin: { y: 0.7 } });
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <section id="playlist" className="py-14 px-4 max-w-5xl mx-auto">
      <div className="bg-black/40 backdrop-blur-md rounded-[2.5rem] p-6 sm:p-10 border border-white/15 shadow-2xl space-y-8 text-white">
        {/* En-tête */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300 mb-1">
              <Music className="w-4 h-4" /> Spotify Sync • Wiam 🇫🇷 & Ahmed 🇲🇦
            </span>
            <h2 className="font-handwriting text-4xl sm:text-5xl font-bold text-white drop-shadow">
              Notre playlist
            </h2>
            <p className="text-xs sm:text-sm text-white/80 mt-1">
              Écoute directement ici, ajoute tes sons ou connecte votre lien de playlist Spotify 💚
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => {
                soundEngine.playPop();
                setShowAddForm(!showAddForm);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-gradient-to-r from-blush-500 to-pink-500 hover:brightness-110 text-white text-xs font-bold shadow-lg transition"
            >
              <Plus className="w-4 h-4" />
              <span>Ajouter un son</span>
            </button>

            <a
              href="https://open.spotify.com/collection/playlists"
              target="_blank"
              rel="noreferrer"
              onClick={handleCopyPlaylistForSpotify}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black text-xs font-extrabold shadow-lg transition"
            >
              {copied ? <Check className="w-4 h-4" /> : <Disc3 className="w-4 h-4" />}
              <span>{copied ? 'Titres copiés ! Ouvre Spotify' : 'Créer sur Spotify'}</span>
            </a>
          </div>
        </div>

        {/* Lecteur Spotify Embed intégré */}
        <div className="rounded-3xl overflow-hidden bg-black/50 border border-emerald-400/25 p-3 sm:p-4 space-y-3">
          <iframe
            title="Lecteur Spotify Wiam et Ahmed"
            src={embedUrl}
            width="100%"
            height="152"
            frameBorder="0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="rounded-2xl"
          />

          {/* Barre pour coller le lien d'une playlist Spotify existante */}
          <form onSubmit={handleApplySpotifyLink} className="flex flex-col sm:flex-row gap-2 pt-1">
            <div className="relative flex-1">
              <Link2 className="w-4 h-4 text-emerald-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={spotifyLinkInput}
                onChange={(e) => setSpotifyLinkInput(e.target.value)}
                placeholder="Colle ici le lien de votre playlist ou morceau Spotify (https://open.spotify.com/...)"
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white/10 border border-white/15 text-xs text-white placeholder-white/45 focus:outline-none focus:border-emerald-400"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/40 text-emerald-200 text-xs font-bold transition shrink-0"
            >
              Charger dans le lecteur
            </button>
          </form>

          {linkFeedback && (
            <p className="text-xs text-emerald-300 font-semibold px-2">{linkFeedback}</p>
          )}
        </div>

        {/* Formulaire d'ajout de morceau par Wiam ou Ahmed */}
        <AnimatePresence>
          {showAddForm && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleAddTrack}
              className="overflow-hidden rounded-3xl bg-white/10 border border-blush-300/30 p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-blush-200 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> Ajouter un titre à notre sélection
                </h3>
                <div className="flex gap-1.5">
                  {['Wiam 🇫🇷', 'Ahmed 🇲🇦'].map((who) => (
                    <button
                      key={who}
                      type="button"
                      onClick={() => setNewAddedBy(who)}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                        newAddedBy === who ? 'bg-blush-500 text-white' : 'bg-black/30 text-white/70'
                      }`}
                    >
                      {who}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Titre de la chanson *"
                  className="px-4 py-2.5 rounded-2xl bg-black/35 border border-white/15 text-xs sm:text-sm text-white placeholder-white/45 focus:outline-none focus:border-blush-400"
                />
                <input
                  type="text"
                  required
                  value={newArtist}
                  onChange={(e) => setNewArtist(e.target.value)}
                  placeholder="Artiste (ex: Nekfeu, Damso...) *"
                  className="px-4 py-2.5 rounded-2xl bg-black/35 border border-white/15 text-xs sm:text-sm text-white placeholder-white/45 focus:outline-none focus:border-blush-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newDedication}
                  onChange={(e) => setNewDedication(e.target.value)}
                  placeholder="Petite dédicace (ex: Pour nos appels du soir 💕)"
                  className="px-4 py-2.5 rounded-2xl bg-black/35 border border-white/15 text-xs sm:text-sm text-white placeholder-white/45 focus:outline-none focus:border-blush-400"
                />
                <input
                  type="text"
                  value={newTrackUrl}
                  onChange={(e) => setNewTrackUrl(e.target.value)}
                  placeholder="Lien Spotify du morceau (optionnel)"
                  className="px-4 py-2.5 rounded-2xl bg-black/35 border border-white/15 text-xs sm:text-sm text-white placeholder-white/45 focus:outline-none focus:border-blush-400"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-white/70 hover:text-white"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-full bg-blush-500 hover:bg-blush-600 text-white text-xs font-bold shadow"
                >
                  Ajouter le titre
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Liste des morceaux de la playlist */}
        <div className="space-y-2.5">
          {tracks.map((track) => {
            const isSelected = activeTrackId === track.id;
            return (
              <div
                key={track.id}
                onClick={() => handleSelectTrack(track)}
                className={`cursor-pointer p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-emerald-500/20 border-emerald-400/50 shadow-lg'
                    : 'bg-black/30 border-white/10 hover:bg-black/45'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition ${
                      isSelected ? 'bg-[#1DB954] text-black' : 'bg-white/10 text-emerald-300'
                    }`}
                  >
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-sm sm:text-base text-white">{track.title}</h3>
                      <span className="text-xs text-white/70">— {track.artist}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-blush-200">
                        {track.addedBy}
                      </span>
                    </div>
                    <p className="text-xs text-white/75 mt-0.5">{track.dedication}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center" onClick={(e) => e.stopPropagation()}>
                  <a
                    href={track.spotifyUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => soundEngine.playPop()}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1DB954]/20 hover:bg-[#1DB954]/35 text-emerald-200 text-xs font-bold border border-emerald-400/30 transition"
                  >
                    <span>Spotify</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  {track.id.startsWith('custom_') && (
                    <button
                      onClick={() => handleRemoveTrack(track.id)}
                      className="p-1.5 rounded-full text-white/40 hover:text-rose-300 transition"
                      title="Retirer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Astuce collaborative */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] text-white/65">
          <span className="flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-blush-400 fill-blush-400" />
            Astuce : sur Spotify, créez une playlist puis cliquez sur « Inviter des collaborateurs » et collez le lien ci-dessus !
          </span>
          <button
            onClick={handleCopyPlaylistForSpotify}
            className="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200 font-bold"
          >
            <Copy className="w-3 h-3" />
            <span>{copied ? 'Copié !' : 'Copier la liste des titres'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}



