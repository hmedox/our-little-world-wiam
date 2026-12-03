import React, { useEffect, useState } from 'react';
import { motion, useSpring, AnimatePresence } from 'framer-motion';

export default function CuteCursor({ enabled = true }) {
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [clicking, setClicking] = useState(false);
  const [bursts, setBursts] = useState([]);
  const [isTouch, setIsTouch] = useState(false);

  const springConfig = { damping: 26, stiffness: 360, mass: 0.45 };
  const ringX = useSpring(-100, springConfig);
  const ringY = useSpring(-100, springConfig);

  const dotX = useSpring(-100, { damping: 40, stiffness: 700, mass: 0.2 });
  const dotY = useSpring(-100, { damping: 40, stiffness: 700, mass: 0.2 });

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) {
      setIsTouch(true);
      return;
    }
    if (!enabled) return;

    const handleMove = (e) => {
      if (!visible) setVisible(true);
      dotX.set(e.clientX);
      dotY.set(e.clientY);
      ringX.set(e.clientX);
      ringY.set(e.clientY);

      const target = e.target;
      const isInteractive =
        target?.closest?.('button, a, input, textarea, select, [role="button"], .cursor-pointer');
      setHovering(Boolean(isInteractive));
    };

    const handleDown = (e) => {
      setClicking(true);
      const id = Date.now() + Math.random();
      setBursts((prev) => [...prev.slice(-6), { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 750);
    };

    const handleUp = () => setClicking(false);
    const handleLeave = () => setVisible(false);

    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mousedown', handleDown);
    window.addEventListener('mouseup', handleUp);
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('mouseup', handleUp);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [enabled, visible, dotX, dotY, ringX, ringY]);

  if (isTouch || !enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      <motion.div
        style={{
          x: ringX,
          y: ringY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          opacity: visible ? 1 : 0,
          scale: clicking ? 0.8 : hovering ? 1.55 : 1,
        }}
        transition={{ duration: 0.18 }}
        className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-colors ${
          hovering
            ? 'border-amber-300 bg-blush-500/20 shadow-[0_0_20px_rgba(244,63,103,0.45)]'
            : 'border-blush-300/75 bg-blush-400/10'
        }`}
      >
        {hovering && (
          <span className="text-[11px] animate-bounce select-none">💖</span>
        )}
      </motion.div>

      <motion.div
        style={{
          x: dotX,
          y: dotY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          opacity: visible ? (hovering ? 0 : 1) : 0,
          scale: clicking ? 1.35 : 1,
        }}
        className="text-sm drop-shadow-[0_0_8px_rgba(244,63,103,0.85)] select-none"
      >
        💗
      </motion.div>

      <AnimatePresence>
        {bursts.map((b) => (
          <div key={b.id} style={{ left: b.x, top: b.y }} className="fixed">
            {[
              { dx: -22, dy: -26, emoji: '💖' },
              { dx: 24, dy: -22, emoji: '✨' },
              { dx: -16, dy: 20, emoji: '🌸' },
              { dx: 20, dy: 22, emoji: '💕' },
            ].map((p, idx) => (
              <motion.span
                key={idx}
                initial={{ opacity: 1, x: 0, y: 0, scale: 0.6 }}
                animate={{ opacity: 0, x: p.dx, y: p.dy, scale: 1.15 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                className="absolute text-xs select-none"
              >
                {p.emoji}
              </motion.span>
            ))}
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}
