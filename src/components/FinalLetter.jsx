import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Sparkles, RotateCcw } from 'lucide-react';
import confetti from 'canvas-confetti';
import { SITE_CONFIG } from '../data/config';
import { soundEngine } from '../utils/soundEngine';

export default function FinalLetter() {
  const [opened, setOpened] = useState(false);

  const handleOpen = () => {
    soundEngine.playSuccess();
    setOpened(true);
    confetti({
      particleCount: 95,
      spread: 85,
      origin: { y: 0.68 },
      colors: ['#f43f67', '#fda4b6', '#fbbf24', '#ffffff'],
    });
  };

  return (
    <section id="letter" className="py-16 px-4 max-w-3xl mx-auto">
      {!opened ? (
        /* Enveloppe fermée avec sceau de cire A & W */
        <motion.div
          whileHover={{ scale: 1.02, y: -4 }}
          whileTap={{ scale: 0.99 }}
          onClick={handleOpen}
          className="cursor-pointer relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#2d0c1b]/80 via-[#3d1124]/80 to-[#1e0919]/80 backdrop-blur-xl border border-blush-300/35 shadow-2xl p-10 sm:p-14 text-center space-y-6"
        >
          {/* Rabat triangulaire stylisé en haut */}
          <div
            className="pointer-events-none absolute top-0 left-0 right-0 h-32 opacity-35"
            style={{
              background: 'linear-gradient(180deg, rgba(253,164,182,0.35) 0%, transparent 100%)',
              clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
            }}
          />

          {/* Sceau de cire */}
          <div className="relative mx-auto w-24 h-24 rounded-full bg-gradient-to-br from-rose-600 via-red-700 to-rose-950 border-4 border-amber-300/60 shadow-2xl flex flex-col items-center justify-center animate-pulse">
            <span className="font-handwriting text-2xl font-bold text-amber-200 tracking-wider">
              A & W
            </span>
            <Heart className="w-3.5 h-3.5 fill-amber-200 text-amber-200 mt-0.5" />
          </div>

          <div className="space-y-2 relative z-10">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-200/90">
              <Sparkles className="w-3.5 h-3.5" /> Scellée pour {SITE_CONFIG.recipientName}
            </span>
            <h2 className="font-handwriting text-4xl sm:text-5xl font-bold text-white drop-shadow">
              Pour Wiam
            </h2>
            <p className="text-xs sm:text-sm text-blush-200/85">
              Clique pour lire
            </p>
          </div>
        </motion.div>
      ) : (
        /* Lettre ouverte avec révélation progressive */
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          className="bg-black/50 backdrop-blur-xl rounded-[2.5rem] p-8 sm:p-12 border border-amber-200/30 shadow-2xl space-y-6 text-white relative"
        >
          <div className="flex items-center justify-between border-b border-white/15 pb-4">
            <span className="inline-flex items-center gap-2 text-amber-200 font-bold text-xs uppercase tracking-widest">
              <Sparkles className="w-4 h-4" /> Lettre officielle • 08/11/2026
            </span>
            <button
              onClick={() => {
                soundEngine.playPop();
                setOpened(false);
              }}
              className="inline-flex items-center gap-1 text-xs text-white/60 hover:text-white transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Refermer</span>
            </button>
          </div>

          <h3 className="font-handwriting text-4xl sm:text-5xl font-bold text-blush-200">
            {SITE_CONFIG.finalLetter.salutation}
          </h3>

          <div className="space-y-4 text-white/95 leading-relaxed text-base sm:text-lg">
            {SITE_CONFIG.finalLetter.paragraphs.map((p, idx) => (
              <motion.p
                key={idx}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 + idx * 0.35, duration: 0.5 }}
              >
                {p}
              </motion.p>
            ))}
          </div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2.1 }}
            className="font-handwriting text-3xl sm:text-4xl font-bold text-amber-200 pt-4 text-right"
          >
            {SITE_CONFIG.finalLetter.signature}
          </motion.p>
        </motion.div>
      )}
    </section>
  );
}


