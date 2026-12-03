import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getProgress, saveProgress } from '../utils/storage';
import { soundEngine } from '../utils/soundEngine';

const MESSAGES = [
  "Diagnostic de Mochi-Psy 👓 : Wiam est officiellement amoureuse depuis le 8 novembre 2026 !",
  "ANAYA AWAH ! Encore un câlin envoyé depuis le Maroc vers la France 💕",
  "Analyse psychologique à 21 ans : 100% Princesse, 100% Lova ✨",
  "MAYMKANCH d'être aussi rayonnante aujourd'hui 🌸",
  "LAHAFDK Wiam ! Ahmed pense à toi entre deux cours 🇲🇦❤️🇫🇷"
];

export default function KawaiiMascot() {
  const [petCount, setPetCount] = useState(() => getProgress().petCount || 0);
  const [bubble, setBubble] = useState(MESSAGES[0]);
  const [showBubble, setShowBubble] = useState(true);

  const handlePet = () => {
    soundEngine.playPop();
    const nextCount = petCount + 1;
    setPetCount(nextCount);
    saveProgress({ petCount: nextCount });
    setBubble(MESSAGES[nextCount % MESSAGES.length]);
    setShowBubble(true);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2">
      <AnimatePresence>
        {showBubble && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85 }}
            onClick={() => setShowBubble(false)}
            className="cursor-pointer max-w-[240px] bg-white border-2 border-blush-200 rounded-2xl rounded-br-sm px-3.5 py-2.5 shadow-lg text-xs font-semibold text-rose-900"
          >
            <p>{bubble}</p>
            <span className="block mt-1 text-[10px] text-blush-500">
              Mochi-Psy • Câlins : {petCount} 💖
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9, rotate: -6 }}
        onClick={handlePet}
        className="w-14 h-14 rounded-full bg-gradient-to-br from-blush-100 to-lavender border-2 border-blush-400 shadow-xl flex items-center justify-center text-2xl animate-float relative"
        title="Caresser Mochi-Psy"
      >
        <span>🐰</span>
        <span className="absolute -top-1 -left-1 text-xs">👓</span>
      </motion.button>
    </div>
  );
}
