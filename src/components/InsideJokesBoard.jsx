import React from 'react';
import { motion } from 'framer-motion';
import { MessageCircleHeart } from 'lucide-react';
import { SITE_CONFIG } from '../data/config';
import { soundEngine } from '../utils/soundEngine';

export default function InsideJokesBoard() {
  return (
    <section id="jokes" className="py-14 px-4 max-w-5xl mx-auto">
      <div className="bg-black/35 backdrop-blur-md border border-white/20 rounded-[2.5rem] p-6 sm:p-10 shadow-2xl">
        <div className="text-center mb-8">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blush-300 mb-2">
            <MessageCircleHeart className="w-4 h-4" /> Complicité
          </span>
          <h2 className="font-handwriting text-4xl sm:text-5xl font-bold text-white drop-shadow">
            Nos petits délires privés
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {SITE_CONFIG.insideJokes.map((joke, i) => (
            <motion.div
              key={joke.id}
              whileHover={{ scale: 1.02, rotate: i % 2 === 0 ? -0.6 : 0.6 }}
              onClick={() => soundEngine.playPop()}
              className="cursor-pointer bg-black/35 backdrop-blur-md border border-dashed border-blush-300/50 rounded-3xl p-6 shadow-lg hover:bg-black/45 transition"
            >
              <span className="inline-block px-3 py-1 rounded-full bg-blush-500/30 border border-blush-300/40 text-blush-200 text-xs font-bold mb-3">
                #{joke.tag}
              </span>
              <p className="text-white/95 font-semibold leading-relaxed">{joke.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
