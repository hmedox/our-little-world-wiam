import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { SITE_CONFIG } from '../data/config';
import { soundEngine } from '../utils/soundEngine';

export default function HeroIntro() {
  const daysOfficial = useMemo(() => {
    const start = new Date(SITE_CONFIG.officialDate);
    const now = new Date();
    return Math.max(0, Math.floor((now - start) / (1000 * 60 * 60 * 24)));
  }, []);

  return (
    <section className="relative pt-20 pb-12 px-4 max-w-3xl mx-auto text-center">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="space-y-5"
      >
        <p className="text-xs font-mono uppercase tracking-[0.25em] text-blush-300/90">
          Casablanca 🇲🇦 ↔ Lyon 🇫🇷 • {daysOfficial} jours depuis le 08.11.2026
        </p>

        <h1 className="font-handwriting text-5xl sm:text-7xl font-bold text-white leading-tight drop-shadow">
          {SITE_CONFIG.hero.headline}
        </h1>

        <p className="text-sm sm:text-base text-white/75 max-w-xl mx-auto leading-relaxed">
          {SITE_CONFIG.hero.subheadline}
        </p>

        <div className="pt-3">
          <a
            href="#live-memories"
            onClick={() => soundEngine.playPop()}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white text-xs sm:text-sm font-semibold transition"
          >
            <span>Explorer</span>
            <ArrowDown className="w-4 h-4 text-blush-300" />
          </a>
        </div>
      </motion.div>
    </section>
  );
}
