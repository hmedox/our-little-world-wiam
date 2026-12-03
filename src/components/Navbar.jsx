import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart,
  Volume2,
  VolumeX,
  Sparkles,
  Activity,
  MessageSquareHeart,
  MousePointerClick,
  Film,
  Compass,
  CalendarHeart,
  Music,
  Gamepad2,
  Mail,
  Home,
  Menu,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../data/config';
import { soundEngine } from '../utils/soundEngine';

const NAV_ITEMS = [
  { href: '#', label: 'Accueil', icon: Home, accent: 'text-blush-300' },
  { href: '#live-memories', label: 'Vidéos 16:9', icon: Film, accent: 'text-pink-300' },
  { href: '#memories', label: 'Constellation', icon: Compass, accent: 'text-purple-300' },
  { href: '#couple-hq', label: 'QG Couple', icon: CalendarHeart, accent: 'text-amber-300' },
  { href: '#playlist', label: 'Spotify', icon: Music, accent: 'text-emerald-300' },
  { href: '#games', label: 'Mini-Jeux', icon: Gamepad2, accent: 'text-sky-300' },
  { href: '#letter', label: 'Lettre', icon: Mail, accent: 'text-rose-300' },
];

export default function Navbar({
  bgMode,
  onToggleBgMode,
  onOpenSecretChat,
  cuteCursor,
  onToggleCuteCursor,
}) {
  const [hovered, setHovered] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [muted, setMuted] = useState(false);

  const toggleMute = () => {
    soundEngine.muted = !muted;
    setMuted(!muted);
    if (muted) soundEngine.playPop();
  };

  return (
    <>
      <motion.aside
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        animate={{ width: hovered ? 228 : 62 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="hidden lg:flex fixed left-3 top-1/2 -translate-y-1/2 z-40 flex-col justify-between py-4 px-2.5 rounded-[2rem] bg-[#160710]/80 hover:bg-[#1a0813]/92 backdrop-blur-2xl border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.65)] text-white overflow-hidden select-none"
      >
        <a
          href="#"
          onClick={() => soundEngine.playPop()}
          className="flex items-center gap-3 px-2 py-2 rounded-2xl hover:bg-white/10 transition"
        >
          <div className="w-7 h-7 rounded-full bg-blush-500/25 border border-blush-400/40 flex items-center justify-center shrink-0">
            <Heart className="w-4 h-4 fill-blush-500 text-blush-500 animate-pulse" />
          </div>
          <motion.span
            animate={{ opacity: hovered ? 1 : 0 }}
            transition={{ duration: 0.15 }}
            className="font-handwriting text-2xl font-bold text-blush-200 whitespace-nowrap"
          >
            {SITE_CONFIG.siteTitle}
          </motion.span>
        </a>

        <nav className="my-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => soundEngine.playPop()}
                className="flex items-center gap-3.5 px-2.5 py-2.5 rounded-2xl text-white/80 hover:text-white hover:bg-white/10 transition group"
              >
                <Icon className={`w-4 h-4 shrink-0 ${item.accent} group-hover:scale-110 transition-transform`} />
                <motion.span
                  animate={{ opacity: hovered ? 1 : 0 }}
                  transition={{ duration: 0.15 }}
                  className="text-xs font-bold tracking-wide whitespace-nowrap"
                >
                  {item.label}
                </motion.span>
              </a>
            );
          })}
        </nav>

        <div className="pt-3 border-t border-white/10 space-y-1.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playPop();
              onOpenSecretChat?.();
            }}
            className="w-full flex items-center gap-3.5 px-2.5 py-2 rounded-2xl bg-blush-500/20 hover:bg-blush-500/35 text-blush-200 transition"
          >
            <MessageSquareHeart className="w-4 h-4 shrink-0 text-blush-300" />
            <motion.span
              animate={{ opacity: hovered ? 1 : 0 }}
              transition={{ duration: 0.15 }}
              className="text-xs font-bold whitespace-nowrap"
            >
              Jardin Secret 💌
            </motion.span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playPop();
              onToggleCuteCursor?.();
            }}
            className={`w-full flex items-center gap-3.5 px-2.5 py-2 rounded-2xl transition ${
              cuteCursor ? 'text-pink-200 hover:bg-white/10' : 'text-white/45 hover:bg-white/10'
            }`}
          >
            <MousePointerClick className="w-4 h-4 shrink-0" />
            <motion.span
              animate={{ opacity: hovered ? 1 : 0 }}
              transition={{ duration: 0.15 }}
              className="text-xs font-semibold whitespace-nowrap"
            >
              {cuteCursor ? 'Curseur 💗 Actif' : 'Curseur Standard'}
            </motion.span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playPop();
              onToggleBgMode();
            }}
            className="w-full flex items-center gap-3.5 px-2.5 py-2 rounded-2xl text-white/75 hover:text-white hover:bg-white/10 transition"
          >
            <Activity className="w-4 h-4 shrink-0 text-blush-300" />
            <motion.span
              animate={{ opacity: hovered ? 1 : 0 }}
              transition={{ duration: 0.15 }}
              className="text-xs font-semibold whitespace-nowrap"
            >
              {bgMode === 'digital' ? 'Onde Digitale' : 'Velours Calme'}
            </motion.span>
          </button>

          <button
            type="button"
            onClick={toggleMute}
            className="w-full flex items-center gap-3.5 px-2.5 py-2 rounded-2xl text-white/75 hover:text-white hover:bg-white/10 transition"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 shrink-0 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 shrink-0 text-emerald-300" />
            )}
            <motion.span
              animate={{ opacity: hovered ? 1 : 0 }}
              transition={{ duration: 0.15 }}
              className="text-xs font-semibold whitespace-nowrap"
            >
              {muted ? 'Son coupé' : 'Effets sonores'}
            </motion.span>
          </button>
        </div>
      </motion.aside>

      {/* Mobile */}
      <div className="lg:hidden fixed top-4 right-4 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleMute}
          className="p-2.5 rounded-full bg-[#160710]/85 backdrop-blur-xl border border-white/15 text-white shadow-lg"
        >
          {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-blush-300" />}
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playPop();
            setMobileOpen(!mobileOpen);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#160710]/85 backdrop-blur-xl border border-white/15 text-white text-xs font-bold shadow-lg"
        >
          {mobileOpen ? <X className="w-4 h-4 text-blush-300" /> : <Menu className="w-4 h-4 text-blush-300" />}
          <span>Menu</span>
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            className="lg:hidden fixed inset-0 z-40 bg-black/70 backdrop-blur-sm flex justify-end"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 280, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-64 h-full bg-[#180711]/95 backdrop-blur-2xl border-l border-white/15 p-6 text-white flex flex-col justify-between"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <span className="font-handwriting text-2xl font-bold text-blush-200 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-blush-400" /> {SITE_CONFIG.siteTitle}
                  </span>
                  <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-full bg-white/10">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <nav className="space-y-1.5">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.href}
                        href={item.href}
                        onClick={() => {
                          soundEngine.playPop();
                          setMobileOpen(false);
                        }}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-white/10 text-sm font-semibold text-white/90"
                      >
                        <Icon className={`w-4 h-4 ${item.accent}`} />
                        <span>{item.label}</span>
                      </a>
                    );
                  })}
                </nav>
              </div>

              <div className="space-y-2 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPop();
                    setMobileOpen(false);
                    onOpenSecretChat?.();
                  }}
                  className="w-full py-2.5 px-4 rounded-full bg-blush-500 text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <MessageSquareHeart className="w-4 h-4" />
                  <span>Ouvrir le Jardin Secret</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
