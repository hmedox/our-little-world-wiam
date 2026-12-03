import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquareHeart,
  Lock,
  Unlock,
  Send,
  X,
  Heart,
  Sparkles,
  Share2,
  Trash2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { soundEngine } from '../utils/soundEngine';

const STORAGE_KEY = 'wiam_ahmed_secret_notes_v1';

const INITIAL_NOTES = [
  {
    id: 'welcome-1',
    author: 'Ahmed',
    flag: '🇲🇦',
    mood: '💖',
    text: "Bienvenue dans notre petit jardin secret, ma Lova. Ici, on peut s'écrire des petits mots rien qu'à nous deux, loin du bruit du monde ✨",
    time: '08/11 • 22:14',
    liked: true,
  },
  {
    id: 'welcome-2',
    author: 'Ahmed',
    flag: '🇲🇦',
    mood: '✈️',
    text: "Même avec 1 800 km entre Casablanca et Lyon, chaque pensée pour toi arrive instantanément. LAHAFDK ma future psy préférée 🎓❤️",
    time: 'Aujourd’hui',
    liked: true,
  },
];

const MOOD_EMOJIS = ['💖', '🥺', '😂', '✈️', '🌹', '🔥'];

export default function SecretChatPanel({ externalOpen, onCloseExternal }) {
  const [isOpen, setIsOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState(false);

  const [author, setAuthor] = useState('Wiam');
  const [mood, setMood] = useState('💖');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : INITIAL_NOTES;
    } catch {
      return INITIAL_NOTES;
    }
  });

  const endRef = useRef(null);

  useEffect(() => {
    if (externalOpen) {
      setIsOpen(true);
      onCloseExternal?.();
    }
  }, [externalOpen, onCloseExternal]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {}
    if (isOpen && unlocked) {
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  }, [messages, isOpen, unlocked]);

  const handleUnlock = (e) => {
    e.preventDefault();
    const clean = pin.trim();
    if (clean === '0811' || clean === '08112026') {
      soundEngine.playSuccess();
      setUnlocked(true);
      setPinError(false);
      confetti({ particleCount: 50, spread: 60, origin: { x: 0.2, y: 0.7 } });
    } else {
      soundEngine.playError();
      setPinError(true);
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    soundEngine.playPop();

    const now = new Date();
    const timeStr = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    const newMsg = {
      id: `note_${Date.now()}`,
      author,
      flag: author === 'Wiam' ? '🇫🇷' : '🇲🇦',
      mood,
      text: draft.trim(),
      time: `Aujourd’hui • ${timeStr}`,
      liked: false,
    };

    setMessages((prev) => [...prev, newMsg]);
    setDraft('');
  };

  const toggleHeart = (id) => {
    soundEngine.playPop();
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, liked: !m.liked } : m))
    );
  };

  const deleteNote = (id) => {
    soundEngine.playPop();
    setMessages((prev) => prev.filter((m) => m.id !== id));
  };

  const lastMessage = messages[messages.length - 1];
  const whatsappShareUrl = lastMessage
    ? `https://wa.me/?text=${encodeURIComponent(
        `💌 Petit mot secret de ${lastMessage.author} ${lastMessage.flag} sur notre site :\n« ${lastMessage.text} » ${lastMessage.mood}`
      )}`
    : '#';

  return (
    <>
      {/* Bouton flottant discret en bas à gauche */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => {
          soundEngine.playPop();
          setIsOpen(true);
        }}
        className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#240a16]/90 hover:bg-[#330e1f] backdrop-blur-xl border border-blush-400/40 text-white shadow-2xl shadow-blush-500/20 transition"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blush-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blush-500" />
        </span>
        <MessageSquareHeart className="w-4 h-4 text-blush-300" />
        <span className="text-xs font-bold tracking-wide">Petits Mots Secrets</span>
        <span className="px-1.5 py-0.5 rounded-full bg-blush-500/30 text-[10px] font-extrabold text-blush-200">
          {messages.length}
        </span>
      </motion.button>

      {/* Tiroir latéral de Discussion Secrète */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex justify-start"
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 260, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md h-full bg-gradient-to-b from-[#1d0812]/95 via-[#260b18]/95 to-[#150714]/95 backdrop-blur-2xl border-r border-white/15 text-white flex flex-col shadow-2xl"
            >
              {/* En-tête du panel */}
              <div className="p-5 border-b border-white/15 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-blush-500/25 border border-blush-400/40 flex items-center justify-center text-blush-300">
                    {unlocked ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="font-handwriting text-2xl font-bold text-blush-200 leading-none">
                      Notre Canal Secret 💌
                    </h3>
                    <p className="text-[11px] text-white/65 mt-1">
                      Casablanca 🇲🇦 ↔ Lyon 🇫🇷 • Réservé à Wiam & Ahmed
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {!unlocked ? (
                /* Écran de code secret */
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-5">
                  <div className="w-16 h-16 rounded-full bg-blush-500/20 border border-blush-400/40 flex items-center justify-center text-blush-300">
                    <Lock className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="font-handwriting text-3xl font-bold text-white">
                      Espace Privé 🔒
                    </h4>
                    <p className="text-xs text-white/75 max-w-xs">
                      Entre notre code secret pour lire et déposer des petits mots doux.
                    </p>
                  </div>

                  <form onSubmit={handleUnlock} className="w-full max-w-xs space-y-3">
                    <input
                      type="password"
                      maxLength={8}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="Code (ex: 0811)"
                      className="w-full text-center tracking-[0.4em] font-mono text-lg font-bold px-4 py-3 rounded-2xl bg-white/10 border border-white/20 focus:border-blush-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="w-full py-3 rounded-full bg-gradient-to-r from-blush-500 to-pink-500 text-white font-bold text-sm shadow-lg"
                    >
                      Ouvrir le canal ✨
                    </button>
                  </form>

                  {pinError && (
                    <p className="text-xs text-rose-300 font-semibold">
                      Code incorrect — indice : jour & mois de novembre (0811) 💕
                    </p>
                  )}
                </div>
              ) : (
                <>
                  {/* Liste des petits mots */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                    {messages.map((msg) => {
                      const isWiam = msg.author === 'Wiam';
                      return (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          onDoubleClick={() => toggleHeart(msg.id)}
                          className={`flex flex-col ${isWiam ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[86%] rounded-3xl p-4 border shadow-md relative group ${
                              isWiam
                                ? 'bg-gradient-to-br from-blush-500/35 to-pink-600/30 border-blush-400/40 rounded-br-md'
                                : 'bg-white/10 border-white/15 rounded-bl-md'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3 mb-1">
                              <span className="text-[11px] font-extrabold text-blush-200">
                                {msg.flag} {msg.author} {msg.mood}
                              </span>
                              <span className="text-[10px] text-white/50">{msg.time}</span>
                            </div>

                            <p className="text-xs sm:text-sm text-white/95 leading-relaxed">
                              {msg.text}
                            </p>

                            <div className="mt-2 flex items-center justify-end gap-2">
                              <button
                                onClick={() => toggleHeart(msg.id)}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] transition ${
                                  msg.liked
                                    ? 'bg-blush-500/40 text-blush-200'
                                    : 'bg-white/5 text-white/40 hover:text-white'
                                }`}
                              >
                                <Heart className={`w-3 h-3 ${msg.liked ? 'fill-blush-400 text-blush-400' : ''}`} />
                              </button>
                              {!msg.id.startsWith('welcome-') && (
                                <button
                                  onClick={() => deleteNote(msg.id)}
                                  className="opacity-0 group-hover:opacity-100 text-white/40 hover:text-rose-300 transition"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                    <div ref={endRef} />
                  </div>

                  {/* Barre d'écriture d'un nouveau petit mot */}
                  <div className="p-4 border-t border-white/15 bg-black/35 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      {/* Choix expéditeur */}
                      <div className="flex items-center gap-1 bg-white/10 p-1 rounded-full">
                        {['Wiam', 'Ahmed'].map((person) => (
                          <button
                            key={person}
                            type="button"
                            onClick={() => {
                              soundEngine.playPop();
                              setAuthor(person);
                            }}
                            className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
                              author === person
                                ? 'bg-blush-500 text-white shadow'
                                : 'text-white/70 hover:text-white'
                            }`}
                          >
                            {person === 'Wiam' ? '🇫🇷 Wiam' : '🇲🇦 Ahmed'}
                          </button>
                        ))}
                      </div>

                      {/* Sélecteur d'humeur */}
                      <div className="flex items-center gap-1">
                        {MOOD_EMOJIS.map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => setMood(em)}
                            className={`w-7 h-7 rounded-full text-sm flex items-center justify-center transition ${
                              mood === em ? 'bg-white/25 scale-110' : 'opacity-60 hover:opacity-100'
                            }`}
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    </div>

                    <form onSubmit={handleSend} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder={`Écris un petit mot en tant que ${author}...`}
                        className="flex-1 px-4 py-2.5 rounded-full bg-white/10 border border-white/20 text-xs sm:text-sm text-white placeholder-white/45 focus:outline-none focus:border-blush-400"
                      />
                      <button
                        type="submit"
                        disabled={!draft.trim()}
                        className="p-3 rounded-full bg-gradient-to-r from-blush-500 to-pink-500 disabled:opacity-40 text-white shadow-lg transition"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>

                    {/* Partage instantané du dernier mot sur WhatsApp */}
                    <div className="flex items-center justify-between text-[11px] text-white/60 pt-1">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-blush-300" /> Double-clique un message pour le liker
                      </span>
                      <a
                        href={whatsappShareUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200 font-bold"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>Envoyer sur WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

