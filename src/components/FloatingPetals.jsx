import React from 'react';
import { motion } from 'framer-motion';

const ITEMS = [
  { id: 1, left: '6%', size: 14, duration: 16, delay: 0, symbol: '💗' },
  { id: 2, left: '18%', size: 11, duration: 20, delay: 3, symbol: '✨' },
  { id: 3, left: '32%', size: 15, duration: 18, delay: 6, symbol: '🌸' },
  { id: 4, left: '48%', size: 12, duration: 22, delay: 2, symbol: '💕' },
  { id: 5, left: '64%', size: 14, duration: 17, delay: 5, symbol: '✨' },
  { id: 6, left: '79%', size: 15, duration: 19, delay: 1, symbol: '💖' },
  { id: 7, left: '91%', size: 12, duration: 21, delay: 4, symbol: '🌸' },
];

export default function FloatingPetals() {
  return (
    <div className="fixed inset-0 z-[1] pointer-events-none overflow-hidden select-none">
      {ITEMS.map((item) => (
        <motion.span
          key={item.id}
          initial={{ y: '105vh', opacity: 0 }}
          animate={{
            y: '-10vh',
            opacity: [0, 0.45, 0.45, 0],
            x: [0, 18, -14, 0],
          }}
          transition={{
            duration: item.duration,
            delay: item.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
          style={{ left: item.left, fontSize: `${item.size}px` }}
          className="absolute"
        >
          {item.symbol}
        </motion.span>
      ))}
    </div>
  );
}
