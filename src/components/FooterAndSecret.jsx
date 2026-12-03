import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock,
  Unlock,
  Sparkles,
  KeyRound,
  HelpCircle,
  Ticket,
  Send,
  CheckCircle2,
  ShieldAlert,
  Plane,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { SITE_CONFIG } from '../data/config';
import { getProgress, saveProgress } from '../utils/storage';
import { soundEngine } from '../utils/soundEngine';

const HINTS = [
  "Indice 1 : C'est une date gravée à jamais entre la France 🇫🇷 et le Maroc 🇲🇦.",
  "Indice 2 : Écris-la en 8 chiffres collés (format JJMMAAAA).",
  "Indice 3 : Le 8 novembre 2026... soit 08112026 ✨",
];

const WISH_OPTIONS = [
  "🍽️ Un dîner romantique aux chandelles",
  "✈️ Un week-end escapade surprise",
  "🛍️ Une virée shopping 100% offerte",
  "🌅 Une journée entière organisée selon mes envies",
];

export default function FooterAndSecret({ onReplayIntro }) {
  const [code, setCode] = useState('');
  const [unlocked, setUnlocked] = useState(() => getProgress().secretUnlocked || false);
  const [selectedWish, setSelectedWish] = useState(() => getProgress().chosenWish || WISH_OPTIONS[0]);
  const [customWish, setCustomWish] = useState('');
  const [hintStep, setHintStep] = useState(0);
  const [shake, setShake] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleUnlock = (e) => {
    e.preventDefault();
    const cleaned = code.replace(/\s+/g, '').toUpperCase();
    if (cleaned === SITE_CONFIG.secretCode.toUpperCase()) {
      soundEngine.playSuccess();
      setUnlocked(true);
      setErrorMsg('');
      saveProgress({ secretUnlocked: true });
      confetti({
        particleCount: 130,
        spread: 100,
        origin: { y: 0.75 },
        colors: ['#fbbf24', '#f43f67', '#fda4b6', '#ffffff'],
      });
    } else {
      soundEngine.playError();
      setShake(true);
      setErrorMsg('Combinaison refusée par le coffre… essaie encore, ma Lova 🔐');
      setTimeout(() => setShake(false), 500);
    }
  };

  const finalWishText = customWish.trim() || selectedWish;

  const handleSaveWish = (wish) => {
    soundEngine.playPop();
    setSelectedWish(wish);
    setCustomWish('');
    saveProgress({ chosenWish: wish });
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Coucou Ahmed 💖 J'ai ouvert le Coffre Secret sur notre site ! Voici mon vœu officiel : "${finalWishText}" 🎟️✨`
  )}`;

  return (
    <footer className="mt-16 py-14 px-4">
      <div className="max-w-2xl mx-auto space-y-8">
        <AnimatePresence mode="wait">
          {!unlocked ? (
            /* ÉTAT VERROUILLÉ : Coffre-fort interactif avec cadran et indices */
            <motion.div
              key="vault-locked"
              animate={shake ? { x: [-10, 10, -8, 8, -4, 4, 0] } : {}}
              transition={{ duration: 0.45 }}
              className="relative overflow-hidden rounded-[2.5rem] bg-black/45 backdrop-blur-xl border border-amber-300/35 p-8 sm:p-10 shadow-2xl text-center space-y-6 text-white"
            >
              {/* Halo doré subtil */}
              <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-amber-400/15 blur-3xl" />

              <div className="relative inline-flex flex-col items-center">
                <motion.div
                  whileHover={{ rotate: [0, -8, 8, 0] }}
                  className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-300 via-amber-500 to-rose-600 p-[2px] shadow-xl shadow-amber-500/20"
                >
                  <div className="w-full h-full rounded-full bg-[#1d0812] flex items-center justify-center">
                    <Lock className="w-9 h-9 text-amber-300" />
                  </div>
                </motion.div>
                <span className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-200 text-xs font-bold uppercase tracking-widest">
                  <KeyRound className="w-3.5 h-3.5" /> Coffre-Fort Privé
                </span>
              </div>

              <div className="space-y-2 max-w-md mx-auto">
                <h3 className="font-handwriting text-4xl font-bold text-white">
                  Le Trésor Secret de {SITE_CONFIG.recipientName}
                </h3>
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                  Un privilège spécial est enfermé ici. Entre la combinaison secrète à 8 chiffres pour forcer la serrure.
                </p>
              </div>

              {/* Formulaire de combinaison */}
              <form onSubmit={handleUnlock} className="max-w-sm mx-auto space-y-3">
                <input
                  type="text"
                  maxLength={12}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="• • • • • • • •"
                  className="w-full text-center tracking-[0.35em] font-mono text-lg font-bold px-5 py-3.5 rounded-2xl bg-black/50 border-2 border-amber-300/40 focus:border-amber-300 text-amber-100 placeholder-white/30 focus:outline-none transition"
                />
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-blush-500 hover:brightness-110 text-rose-950 font-extrabold text-sm shadow-lg shadow-amber-500/25 transition transform hover:-translate-y-0.5"
                >
                  Déverrouiller le coffre ✨
                </button>
              </form>

              {errorMsg && (
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300 bg-rose-500/20 px-4 py-2 rounded-full border border-rose-400/30">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </p>
              )}

              {/* Système d'indices progressifs */}
              <div className="pt-2 border-t border-white/10 space-y-2">
                {hintStep > 0 && (
                  <p className="text-xs text-amber-200/95 font-medium bg-amber-400/10 rounded-2xl px-4 py-2.5 border border-amber-300/20">
                    {HINTS[hintStep - 1]}
                  </p>
                )}
                {hintStep < HINTS.length && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playPop();
                      setHintStep((s) => s + 1);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-white/70 hover:text-amber-200 transition"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>
                      {hintStep === 0 ? "Besoin d'un indice ?" : `Indice suivant (${hintStep}/${HINTS.length})`}
                    </span>
                  </button>
                )}
              </div>
            </motion.div>
          ) : (
            /* ÉTAT DÉVERROUILLÉ : Billet d'Or VIP + Sélecteur de Vœu + Envoi WhatsApp */
            <motion.div
              key="vault-unlocked"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 180, damping: 18 }}
              className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#2a0c19]/90 via-[#3b1223]/90 to-[#1f0a1d]/90 backdrop-blur-xl border-2 border-amber-300/60 p-6 sm:p-10 shadow-2xl text-white space-y-6"
            >
              <div className="flex items-center justify-between border-b border-amber-300/25 pb-4">
                <span className="inline-flex items-center gap-2 text-amber-300 text-xs font-extrabold uppercase tracking-widest">
                  <Unlock className="w-4 h-4" /> Coffre Ouvert • Pass VIP
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-blush-200">
                  <Plane className="w-3.5 h-3.5" /> Casablanca 🇲🇦 ↔ Lyon 🇫🇷
                </span>
              </div>

              {/* Ticket d'Or */}
              <div className="rounded-3xl bg-gradient-to-r from-amber-200 via-amber-100 to-rose-100 text-rose-950 p-6 shadow-xl border border-amber-400 relative">
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-800">
                    <Ticket className="w-4 h-4" /> Golden Ticket #08112026
                  </span>
                  <Sparkles className="w-5 h-5 text-blush-600" />
                </div>
                <h3 className="font-handwriting text-3xl sm:text-4xl font-bold text-rose-950 mb-1">
                  Bon pour un Vœu Illimité 💖
                </h3>
                <p className="text-xs sm:text-sm text-rose-900/85 font-medium">
                  Valable à 100 % pour <strong>{SITE_CONFIG.recipientName}</strong>, payable immédiatement par <strong>{SITE_CONFIG.senderName}</strong> dès nos prochaines retrouvailles.
                </p>
              </div>

              {/* Choix interactif du vœu */}
              <div className="space-y-3 text-left">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-200">
                  1. Choisis ton vœu officiel :
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {WISH_OPTIONS.map((wish) => {
                    const active = !customWish && selectedWish === wish;
                    return (
                      <button
                        key={wish}
                        type="button"
                        onClick={() => handleSaveWish(wish)}
                        className={`text-left px-4 py-3 rounded-2xl border text-xs sm:text-sm font-semibold transition flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-amber-400/25 border-amber-300 text-white shadow'
                            : 'bg-black/30 border-white/15 text-white/80 hover:bg-black/45'
                        }`}
                      >
                        <span>{wish}</span>
                        {active && <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <input
                  type="text"
                  value={customWish}
                  onChange={(e) => {
                    setCustomWish(e.target.value);
                    saveProgress({ chosenWish: e.target.value });
                  }}
                  placeholder="Ou écris ton propre vœu sur-mesure ici..."
                  className="w-full px-4 py-2.5 rounded-2xl bg-black/35 border border-white/20 text-sm text-white placeholder-white/45 focus:outline-none focus:border-amber-300"
                />
              </div>

              {/* Bouton d'envoi direct à Ahmed sur WhatsApp */}
              <div className="pt-2 text-center">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => soundEngine.playSuccess()}
                  className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-3.5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 hover:brightness-110 text-rose-950 font-extrabold text-sm shadow-lg transition transform hover:-translate-y-0.5"
                >
                  <Send className="w-4 h-4" />
                  <span>Valider et envoyer mon vœu à Ahmed</span>
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Liens de pied de page */}
        <div className="text-center space-y-3 bg-black/30 backdrop-blur-md border border-white/15 rounded-3xl py-5 px-4">
          {onReplayIntro && (
            <button
              onClick={() => {
                soundEngine.playPop();
                onReplayIntro();
              }}
              className="text-xs font-bold text-blush-200 hover:text-white underline underline-offset-4"
            >
              🌷 Revoir la surprise d'ouverture
            </button>
          )}
          <p className="text-xs text-white/75 font-medium">
            Fait avec tout mon cœur par {SITE_CONFIG.senderName} pour {SITE_CONFIG.recipientName} ✨
          </p>
        </div>
      </div>
    </footer>
  );
}



