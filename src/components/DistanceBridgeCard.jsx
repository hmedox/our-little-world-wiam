import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plane, HeartHandshake, Sparkles, Clock } from 'lucide-react';
import confetti from 'canvas-confetti';
import { soundEngine } from '../utils/soundEngine';
import { subscribeNode, writeNode, serverIncrement } from '../utils/realtimeSync';

const SWEET_PULSES = [
  "Signal Lyon → Casablanca : « Tu me manques déjà, ma Lova 💖 »",
  "Pensée reçue à Casa : « Ahmed pense à toi entre deux cours 🇲🇦 »",
  "Onde Casablanca → Lyon : « Vivement nos prochaines retrouvailles ✈️ »",
  "Message du cœur : « LAHAFDK, ma princesse ✨ »",
  "Connexion instantanée : « 1 850 km entre Casa et Lyon, mais zéro distance dans le cœur 💓 »",
];

export default function DistanceBridgeCard() {
  const [now, setNow] = useState(() => new Date());
  const [pulseCount, setPulseCount] = useState(0);
  const [flyingHeart, setFlyingHeart] = useState(false);
  const [toast, setToast] = useState('');
  const lastSeenAtRef = useRef(0);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const unsub = subscribeNode('bridge', (data) => {
      if (!data) return;
      if (typeof data.count === 'number') setPulseCount(data.count);
      if (data.lastPulse && data.lastPulse.at && data.lastPulse.at !== lastSeenAtRef.current) {
        const isInitial = lastSeenAtRef.current === 0;
        lastSeenAtRef.current = data.lastPulse.at;
        setToast(data.lastPulse.text);
        if (!isInitial) {
          setFlyingHeart(true);
          setTimeout(() => setFlyingHeart(false), 1400);
        }
      }
    });
    return () => unsub();
  }, []);

  const formatZoneTime = (timeZone) => {
    try {
      return new Intl.DateTimeFormat('fr-FR', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(now);
    } catch {
      return '--:--';
    }
  };

  const casaTime = formatZoneTime('Africa/Casablanca');
  const lyonTime = formatZoneTime('Europe/Paris');

  const sendHeartPulse = async () => {
    soundEngine.playSuccess();
    const next = pulseCount + 1;
    const msg = SWEET_PULSES[next % SWEET_PULSES.length];
    const stamp = Date.now();
    lastSeenAtRef.current = stamp;
    setPulseCount(next);
    setFlyingHeart(true);
    setToast(msg);
    confetti({ particleCount: 30, spread: 50, origin: { y: 0.65 } });
    setTimeout(() => setFlyingHeart(false), 1400);

    // Incrément atomique côté serveur : les battements simultanés s'additionnent
    writeNode('bridge/count', serverIncrement(1));
    writeNode('bridge/lastPulse', { text: msg, at: stamp });
  };

  return (
    <section className="py-6 px-4 max-w-4xl mx-auto">
      <div className="bg-black/35 backdrop-blur-md border border-white/15 rounded-[2rem] p-6 sm:p-8 shadow-2xl text-white space-y-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blush-300">
            <HeartHandshake className="w-4 h-4" />
            <span>Ligne Directe • Casablanca ↔ Lyon</span>
          </div>
          <span className="text-xs font-semibold text-white/70">
            Battements partagés : <strong className="text-blush-300">{pulseCount} 💓</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4 bg-black/30 rounded-3xl p-5 border border-white/10">
          <div className="text-center md:text-left space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blush-200">
              <span>🇫🇷 Lyon • Wiam</span>
            </span>
            <div className="flex items-center justify-center md:justify-start gap-1.5 font-mono text-2xl font-bold text-white">
              <Clock className="w-4 h-4 text-blush-300" />
              <span>{lyonTime}</span>
            </div>
            <p className="text-[11px] text-white/65">Future Psychologue • 21 ans</p>
          </div>

          <div className="relative py-4 flex flex-col items-center justify-center">
            <div className="w-full h-[2px] bg-gradient-to-r from-blush-400/30 via-blush-300 to-amber-300/30 relative">
              <motion.div
                animate={{ x: ['-45%', '45%', '-45%'] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -top-3 left-1/2 -translate-x-1/2 text-blush-200 drop-shadow"
              >
                <Plane className="w-6 h-6 rotate-45" />
              </motion.div>

              <AnimatePresence>
                {flyingHeart && (
                  <motion.span
                    initial={{ left: '5%', opacity: 1, scale: 0.8 }}
                    animate={{ left: '95%', opacity: 0, scale: 1.5 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.2, ease: 'easeOut' }}
                    className="absolute -top-4 text-xl"
                  >
                    💖
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <span className="mt-3 text-[11px] font-bold tracking-widest uppercase text-blush-200/80">
              ~ 1 850 km • Casa ↔ Lyon
            </span>
          </div>

          <div className="text-center md:text-right space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200">
              <span>Casablanca • Ahmed 🇲🇦</span>
            </span>
            <div className="flex items-center justify-center md:justify-end gap-1.5 font-mono text-2xl font-bold text-white">
              <Clock className="w-4 h-4 text-amber-300" />
              <span>{casaTime}</span>
            </div>
            <p className="text-[11px] text-white/65">Officiel depuis le 08/11/2026</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            onClick={sendHeartPulse}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-blush-500 to-pink-500 hover:from-blush-600 hover:to-pink-600 text-white text-xs sm:text-sm font-bold shadow-lg shadow-blush-500/30 transition transform active:scale-95"
          >
            <Sparkles className="w-4 h-4" />
            <span>Envoyer un battement de cœur</span>
          </button>

          <AnimatePresence mode="wait">
            {toast && (
              <motion.p
                key={toast + pulseCount}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-xs font-semibold text-blush-200 bg-white/10 px-4 py-2 rounded-full border border-white/15"
              >
                {toast}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
