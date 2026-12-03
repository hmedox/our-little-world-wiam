import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ShieldQuestion } from 'lucide-react';
import confetti from 'canvas-confetti';
import { SITE_CONFIG } from '../data/config';
import { soundEngine } from '../utils/soundEngine';

const DODGE_STEPS = [
  {
    subtitle: "Un lien inconnu t'a menée ici. Tu es sûre de vouloir voir ce qu'il y a derrière ?",
    btnLabel: "Oui, ouvrir",
  },
  {
    subtitle: "Raté. Trop lente 👀",
    btnLabel: "Par ici →",
  },
  {
    subtitle: "ANAYA AWAH… tu pensais vraiment que ce serait aussi simple ?",
    btnLabel: "Attrape-moi",
  },
  {
    subtitle: "MAYMKANCH ! Une future psy devrait anticiper mes mouvements 🧠",
    btnLabel: "Encore raté",
  },
  {
    subtitle: "Presque… un dernier effort et je te laisse passer.",
    btnLabel: "Juste là !",
  },
];

export default function GiftIntro({ onFinish }) {
  const [dodgeCount, setDodgeCount] = useState(0);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const maxDodges = DODGE_STEPS.length;
  const isCaught = dodgeCount >= maxDodges;

  const triggerDodge = () => {
    if (isCaught) return;
    soundEngine.playPop();

    const nextCount = dodgeCount + 1;
    setDodgeCount(nextCount);

    if (nextCount >= maxDodges) {
      soundEngine.playSuccess();
      confetti({
        particleCount: 70,
        spread: 65,
        origin: { y: 0.55 },
        colors: ['#f43f67', '#fda4b6', '#ffffff'],
      });
      return;
    }

    const rangeX = Math.min(220, window.innerWidth * 0.3);
    const rangeY = Math.min(150, window.innerHeight * 0.22);

    let nextX = (Math.random() * 2 - 1) * rangeX;
    let nextY = (Math.random() * 2 - 1) * rangeY;

    if (Math.hypot(nextX - pos.x, nextY - pos.y) < 90) {
      nextX = -pos.x || rangeX * 0.7;
      nextY = -pos.y || -rangeY * 0.6;
    }

    setPos({ x: nextX, y: nextY });
  };

  const currentStep = DODGE_STEPS[Math.min(dodgeCount, maxDodges - 1)];

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.6, ease: 'easeInOut' } }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 bg-[#0b0509] text-white select-none overflow-hidden"
    >
      <div className="pointer-events-none absolute w-[420px] h-[420px] rounded-full bg-blush-500/10 blur-[120px]" />

      <div className="relative z-10 max-w-md w-full text-center space-y-8">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.05] border border-white/10 text-[11px] font-mono uppercase tracking-widest text-white/60">
          <ShieldQuestion className="w-3.5 h-3.5 text-blush-400" />
          <span>{isCaught ? 'Accès autorisé ✨' : `Vérification • ${dodgeCount}/${maxDodges}`}</span>
        </div>

        <div className="space-y-3 min-h-[110px] flex flex-col justify-center">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {isCaught
              ? `Bon d’accord ${SITE_CONFIG.recipientName}, tu m’as eu.`
              : `Salut ${SITE_CONFIG.recipientName}.`}
          </h1>

          <AnimatePresence mode="wait">
            <motion.p
              key={isCaught ? 'caught' : dodgeCount}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="text-sm sm:text-base text-white/75 leading-relaxed"
            >
              {isCaught
                ? "Tu n'étais pas censée savoir ce que je préparais… mais maintenant que tu es là, entre."
                : currentStep.subtitle}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="relative h-32 flex items-center justify-center">
          {!isCaught ? (
            <motion.button
              type="button"
              animate={{ x: pos.x, y: pos.y }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              onMouseEnter={triggerDodge}
              onClick={triggerDodge}
              className="px-6 py-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/25 text-white text-sm font-semibold shadow-lg backdrop-blur-md cursor-pointer"
            >
              {currentStep.btnLabel}
            </motion.button>
          ) : (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              onClick={() => {
                soundEngine.playSuccess();
                onFinish();
              }}
              className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-gradient-to-r from-blush-500 to-pink-500 hover:brightness-110 text-white text-sm sm:text-base font-bold shadow-[0_0_35px_rgba(244,63,103,0.45)] transition transform hover:scale-105"
            >
              <span>Voir ce que j’ai fait pour toi</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
