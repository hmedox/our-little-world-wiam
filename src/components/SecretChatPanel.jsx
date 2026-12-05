import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquareHeart, Send, Lock, X, Sparkles, Trash2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { SITE_CONFIG } from '../data/config';
import { soundEngine } from '../utils/soundEngine';
import { subscribeNode, pushNode, deleteNode } from '../utils/realtimeSync';

export default function SecretChatPanel({ externalOpen = false, onCloseExternal }) {
  const [open, setOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState(false);

  const [author, setAuthor] = useState('Wiam 🇫🇷');
  const [text, setText] = useState('');
  const [messages, setMessages] = useState([]);
  const bottomRef = useRef(null);

  const isOpen = open || externalOpen;

  const closeAll = () => {
    setOpen(false);
    onCloseExternal?.();
  };

  useEffect(() => {
    const unsub = subscribeNode('secretChat', (data) => {
      if (!data) return;
      const list = Object.entries(data)
        .map(([id, m]) => ({ ...m, id }))
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      setMessages(list);
    }, 3000);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (isOpen && unlocked) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, unlocked]);

  const handleUnlock = (e) => {
    e.preventDefault();
    const cleaned = pin.trim().toUpperCase();
    if (cleaned === '0811' || cleaned === SITE_CONFIG.secretCode.toUpperCase()) {
      soundEngine.playSuccess();
      setUnlocked(true);
      setPinError(false);
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
    } else {
      soundEngine.playError();
      setPinError(true);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    soundEngine.playPop();

    const content = text.trim();
    const msgObj = {
      author,
      text: content,
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      createdAt: Date.now(),
    };
    const tempId = `temp_${Date.now()}`;

    setMessages((prev) => [...prev, { ...msgObj, id: tempId }]);
    setText('');

    try {
      const res = await pushNode('secretChat', msgObj);
      if (res?.name) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, id: res.name } : m))
        );
      }
    } catch (err) {
      console.error('Erreur envoi message secret:', err);
    }
  };

  const handleDeleteMsg = (id) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
    deleteNode(`secretChat/${id}`);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          soundEngine.playPop();
          setOpen(true);
        }}
        className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-blush-500 to-pink-500 hover:brightness-110 text-white text-xs font-bold shadow-2xl shadow-blush-500/40 transition transform hover:scale-105"
      >
        <MessageSquareHeart className="w-4 h-4" />
        <span>Jardin Secret</span>
        {messages.length > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-white/25 text-[10px]">
            {messages.length}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeAll}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.92, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.92, y: 20, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-[#1a0712]/95 border border-blush-400/30 text-white shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
            >
              <div className="px-6 py-4 bg-white/5 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blush-300" />
                  <span className="font-handwriting text-2xl font-bold text-blush-200">
                    Jardin Secret • Casa ↔ Lyon
                  </span>
                </div>
                <button
                  onClick={closeAll}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {!unlocked ? (
                <form onSubmit={handleUnlock} className="p-8 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-blush-500/20 border border-blush-400/40 flex items-center justify-center mx-auto text-blush-300">
                    <Lock className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-lg">Espace privé Ahmed & Wiam</h3>
                  <p className="text-xs text-white/70">
                    Entre notre code secret (0811 ou 08112026) pour lire et écrire nos mots en direct.
                  </p>
                  <input
                    type="password"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="Code secret..."
                    className="w-full px-4 py-2.5 rounded-full bg-white/10 border border-white/20 text-center text-sm text-white focus:outline-none focus:border-blush-400"
                  />
                  {pinError && (
                    <p className="text-xs text-rose-400 font-semibold">Code incorrect ✨</p>
                  )}
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full bg-gradient-to-r from-blush-500 to-pink-500 text-white text-sm font-bold shadow-lg"
                  >
                    Entrer 💖
                  </button>
                </form>
              ) : (
                <>
                  <div className="px-4 py-2.5 bg-black/30 border-b border-white/10 flex items-center justify-between text-xs">
                    <span className="text-white/65">J'écris en tant que :</span>
                    <div className="flex gap-1.5">
                      {['Wiam 🇫🇷', 'Ahmed 🇲🇦'].map((who) => (
                        <button
                          key={who}
                          type="button"
                          onClick={() => setAuthor(who)}
                          className={`px-3 py-1 rounded-full font-bold transition ${
                            author === who
                              ? 'bg-blush-500 text-white'
                              : 'bg-white/10 text-white/65 hover:text-white'
                          }`}
                        >
                          {who}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[240px]">
                    {messages.length === 0 ? (
                      <p className="text-center text-xs text-white/50 py-10">
                        Aucun message pour l'instant… écris le tout premier mot doux ✨
                      </p>
                    ) : (
                      messages.map((m) => {
                        const isAhmed = m.author?.includes('Ahmed');
                        return (
                          <div
                            key={m.id}
                            className={`flex flex-col ${isAhmed ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm space-y-1 relative group ${
                                isAhmed
                                  ? 'bg-blush-500/35 border border-blush-400/40 text-white'
                                  : 'bg-white/10 border border-white/15 text-blush-100'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3 text-[10px] font-bold opacity-75">
                                <span>{m.author}</span>
                                <span>{m.time}</span>
                              </div>
                              <p className="leading-relaxed">{m.text}</p>
                              <button
                                onClick={() => handleDeleteMsg(m.id)}
                                className="opacity-0 group-hover:opacity-100 absolute -top-2 -right-2 p-1 rounded-full bg-black/80 text-white/60 hover:text-rose-400 transition"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={bottomRef} />
                  </div>

                  <form
                    onSubmit={handleSend}
                    className="p-3 bg-white/5 border-t border-white/10 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder={`Écrire un mot doux (${author})...`}
                      className="flex-1 px-4 py-2.5 rounded-full bg-white/10 border border-white/15 text-xs text-white placeholder-white/45 focus:outline-none focus:border-blush-400"
                    />
                    <button
                      type="submit"
                      disabled={!text.trim()}
                      className="p-2.5 rounded-full bg-blush-500 hover:bg-blush-600 disabled:opacity-40 text-white transition"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}