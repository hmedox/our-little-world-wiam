import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera,
  Heart,
  RotateCw,
  X,
  Sparkles,
  Layers,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  Plane,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { SITE_CONFIG } from '../data/config';
import { soundEngine } from '../utils/soundEngine';
import { subscribeNode, writeNode } from '../utils/realtimeSync';

/* ------------------------------------------------------------------ */
/*  1. Arrière-plan Canvas : Constellation interactive France ↔ Maroc  */
/* ------------------------------------------------------------------ */
function ConstellationBackground({ memories, activeIndex, onSelectStar }) {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: -1000, y: -1000, active: false });
  const starsRef = useRef([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const resize = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Positionne les 10 étoiles-souvenirs le long d'une courbe poétique France -> Maroc
      starsRef.current = memories.map((m, i) => {
        const t = memories.length > 1 ? i / (memories.length - 1) : 0.5;
        return {
          index: i,
          label: m.title,
          baseX: rect.width * (0.1 + t * 0.8),
          baseY: rect.height * (0.22 + Math.sin(t * Math.PI * 1.6) * 0.22 + (i % 2 === 0 ? -0.05 : 0.07)),
          phase: i * 0.9,
        };
      });
    };

    resize();
    window.addEventListener('resize', resize);

    // Particules ambiantes flottantes
    const dust = Array.from({ length: 55 }, () => ({
      x: Math.random() * 1400,
      y: Math.random() * 1200,
      r: 0.8 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.15 - Math.random() * 0.25,
      alpha: 0.25 + Math.random() * 0.55,
    }));

    let tick = 0;
    const render = () => {
      tick += 0.016;
      const w = canvas.width / Math.min(window.devicePixelRatio || 1, 2);
      const h = canvas.height / Math.min(window.devicePixelRatio || 1, 2);

      ctx.clearRect(0, 0, w, h);

      // Halos d'aurore mouvants (France rose-lavande <-> Maroc ambre-corail)
      const g1 = ctx.createRadialGradient(
        w * (0.22 + Math.sin(tick * 0.4) * 0.06),
        h * 0.25,
        20,
        w * 0.22,
        h * 0.25,
        w * 0.45
      );
      g1.addColorStop(0, 'rgba(244, 63, 103, 0.22)');
      g1.addColorStop(1, 'rgba(244, 63, 103, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const g2 = ctx.createRadialGradient(
        w * (0.78 + Math.cos(tick * 0.35) * 0.06),
        h * 0.72,
        20,
        w * 0.78,
        h * 0.72,
        w * 0.48
      );
      g2.addColorStop(0, 'rgba(192, 132, 252, 0.18)');
      g2.addColorStop(1, 'rgba(192, 132, 252, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      // Halo interactif sous le curseur
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      if (mouseRef.current.active) {
        const cursorGlow = ctx.createRadialGradient(mx, my, 4, mx, my, 170);
        cursorGlow.addColorStop(0, 'rgba(253, 164, 182, 0.24)');
        cursorGlow.addColorStop(1, 'rgba(253, 164, 182, 0)');
        ctx.fillStyle = cursorGlow;
        ctx.fillRect(0, 0, w, h);
      }

      // Poussière d'étoiles réactive à la souris
      dust.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < 0) p.y = h;
        if (p.x < 0) p.x = w;
        if (p.x > w) p.x = 0;

        if (mouseRef.current.active) {
          const dx = mx - p.x;
          const dy = my - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 140 && dist > 1) {
            p.x += (dx / dist) * 0.55;
            p.y += (dy / dist) * 0.55;
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 228, 233, ${p.alpha})`;
        ctx.fill();
      });

      // Calcul des positions flottantes des 10 étoiles-souvenirs
      const pts = starsRef.current.map((s) => {
        let x = s.baseX + Math.sin(tick + s.phase) * 8;
        let y = s.baseY + Math.cos(tick * 0.9 + s.phase) * 8;
        if (mouseRef.current.active) {
          const dx = mx - x;
          const dy = my - y;
          const dist = Math.hypot(dx, dy);
          if (dist < 180) {
            x += dx * 0.08;
            y += dy * 0.08;
          }
        }
        return { ...s, x, y };
      });

      // Fil d'or reliant les 10 souvenirs
      if (pts.length > 1) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          const xc = (pts[i - 1].x + pts[i].x) / 2;
          const yc = (pts[i - 1].y + pts[i].y) / 2;
          ctx.quadraticCurveTo(pts[i - 1].x, pts[i - 1].y, xc, yc);
        }
        ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
        ctx.strokeStyle = 'rgba(253, 164, 182, 0.32)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Dessin de chaque étoile + filaments vers le curseur
      pts.forEach((pt) => {
        const isCurrent = pt.index === activeIndex;
        const distCursor = mouseRef.current.active ? Math.hypot(mx - pt.x, my - pt.y) : 999;

        if (distCursor < 210) {
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y);
          ctx.lineTo(mx, my);
          ctx.strokeStyle = `rgba(255, 205, 214, ${(1 - distCursor / 210) * 0.5})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        const radius = isCurrent ? 6.5 : distCursor < 40 ? 5.5 : 3.8;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius * 2.6, 0, Math.PI * 2);
        ctx.fillStyle = isCurrent ? 'rgba(244, 63, 103, 0.35)' : 'rgba(253, 164, 182, 0.16)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = isCurrent ? '#fff5f7' : '#fda4b6';
        ctx.fill();
      });

      animId = requestAnimationFrame(render);
    };

    render();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [memories, activeIndex]);

  const handlePointerMove = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    mouseRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
  };

  const handleClick = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const hit = starsRef.current.find((s) => Math.hypot(s.baseX - cx, s.baseY - cy) < 28);
    if (hit) {
      soundEngine.playPop();
      onSelectStar(hit.index);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onMouseMove={handlePointerMove}
      onMouseLeave={() => (mouseRef.current.active = false)}
      onClick={handleClick}
      className="absolute inset-0 w-full h-full cursor-crosshair"
    />
  );
}

/* ------------------------------------------------------------------ */
/*  2. Carte Polaroid avec inclinaison 3D (Tilt) & reflet holographique*/
/* ------------------------------------------------------------------ */
function InteractivePolaroid({ item, index, isLiked, onToggleLike, onZoom, isHighlighted }) {
  const [imgError, setImgError] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 });
  const cardRef = useRef(null);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: (0.5 - py) * 14,
      rotateY: (px - 0.5) * 14,
      glareX: px * 100,
      glareY: py * 100,
    });
  };

  const resetTilt = () => setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 });

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: (index % 3) * 0.08 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
        transformStyle: 'preserve-3d',
      }}
      className={`relative rounded-3xl p-4 bg-black/45 backdrop-blur-md text-white border transition-shadow duration-300 flex flex-col justify-between ${
        isHighlighted
          ? 'border-blush-400 ring-4 ring-blush-400/40 shadow-2xl shadow-blush-500/30'
          : 'border-white/30 shadow-xl hover:shadow-2xl hover:shadow-blush-500/20'
      }`}
    >
      {/* Reflet doux suivant le curseur */}
      <div
        className="pointer-events-none absolute inset-0 rounded-3xl opacity-40 transition-opacity"
        style={{
          background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.75), transparent 60%)`,
        }}
      />

      {!flipped ? (
        <div>
          <div
            onClick={() => !imgError && onZoom(index)}
            className={`relative h-64 rounded-2xl overflow-hidden bg-gradient-to-br from-blush-100 via-lavender to-blush-50 flex items-center justify-center mb-4 ${
              !imgError ? 'cursor-zoom-in group' : ''
            }`}
          >
            {!imgError ? (
              <img
                src={item.image}
                alt={item.title}
                onError={() => setImgError(true)}
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
            ) : (
              <div className="text-center p-4">
                <span className="text-5xl block mb-2">{item.emoji}</span>
                <span className="text-xs font-semibold text-blush-600 block">Photo #{item.id}</span>
              </div>
            )}

            <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-rose-950/75 backdrop-blur-md text-xs font-bold text-blush-100 shadow">
              {item.date}
            </span>

            <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-white/85 backdrop-blur-sm text-[11px] font-bold text-rose-950 opacity-0 group-hover:opacity-100 transition">
              Agrandir ✨
            </span>
          </div>

          <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
            <span>{item.emoji}</span>
            <span>{item.title}</span>
          </h3>
          <p className="text-xs sm:text-sm text-white/80 leading-relaxed">{item.description}</p>
        </div>
      ) : (
        <div className="h-64 rounded-2xl bg-gradient-to-br from-black/50 to-blush-950/50 border border-dashed border-blush-300 p-6 flex flex-col items-center justify-center text-center mb-4">
          <span className="text-3xl mb-3">💌</span>
          <p className="font-handwriting text-2xl text-white leading-snug">« {item.backNote} »</p>
        </div>
      )}

      <div className="pt-3 mt-3 border-t border-white/15 flex items-center justify-between relative z-10">
        <button
          onClick={() => {
            soundEngine.playPop();
            setFlipped(!flipped);
          }}
          className="inline-flex items-center gap-1 text-xs font-bold text-blush-200 hover:text-white transition"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>{flipped ? 'Voir la photo' : 'Mot au verso'}</span>
        </button>

        <button
          onClick={() => onToggleLike(item.id)}
          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold transition ${
            isLiked ? 'bg-blush-500 text-white shadow-sm' : 'bg-blush-50 text-blush-600 hover:bg-blush-100'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-white' : ''}`} />
          <span>{isLiked ? 'Coup de cœur' : 'J’adore'}</span>
        </button>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  3. Composant principal de la section #memories                     */
/* ------------------------------------------------------------------ */
export default function MemoryGallery() {
  const memories = SITE_CONFIG.memories;
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'coverflow'
  const [onlyLiked, setOnlyLiked] = useState(false);
  const [likedIds, setLikedIds] = useState([1, 2]);

  useEffect(() => {
    const unsub = subscribeNode('likedMemories', (val) => {
      if (Array.isArray(val)) setLikedIds(val);
    });
    return () => unsub();
  }, []);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const toggleLike = (id) => {
    soundEngine.playPop();
    setLikedIds((prev) => {
      const exists = prev.includes(id);
      if (!exists) {
        confetti({ particleCount: 25, spread: 45, origin: { y: 0.7 } });
        const next = [...prev, id];
        writeNode('likedMemories', next);
        return next;
      }
      const next = prev.filter((item) => item !== id);
      writeNode('likedMemories', next);
      return next;
    });
  };

  const displayedMemories = onlyLiked
    ? memories.filter((m) => likedIds.includes(m.id))
    : memories;

  return (
    <section
      id="memories"
      className="relative my-12 py-20 px-4 overflow-hidden rounded-[2.5rem] max-w-6xl mx-auto bg-black/35 backdrop-blur-md shadow-2xl border border-blush-400/25"
    >
      {/* Arrière-plan interactif Constellation France <-> Maroc */}
      <ConstellationBackground
        memories={memories}
        activeIndex={activeIndex}
        onSelectStar={(idx) => {
          setActiveIndex(idx);
          setViewMode('coverflow');
        }}
      />

      <div className="relative z-10 pointer-events-none">
        {/* En-tête lumineux */}
        <div className="text-center mb-8 space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-blush-300/30 text-blush-200 text-xs font-bold uppercase tracking-wider">
            <Plane className="w-3.5 h-3.5 text-blush-300" />
            <span>Constellation Casablanca 🇲🇦 ↔ Lyon 🇫🇷</span>
            <Sparkles className="w-3.5 h-3.5 text-blush-300" />
          </div>

          <h2 className="font-handwriting text-4xl sm:text-6xl font-bold text-white drop-shadow">
            Notre galerie de souvenirs
          </h2>
          <p className="text-xs sm:text-sm text-blush-100/80 max-w-xl mx-auto">
            Survole les étoiles du ciel ou incline chaque Polaroid en 3D pour explorer nos 10 chapitres ✨
          </p>

          {/* Barre de contrôle interactive */}
          <div className="pointer-events-auto pt-3 flex flex-wrap items-center justify-center gap-2.5">
            <button
              onClick={() => {
                soundEngine.playPop();
                setViewMode('grid');
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition ${
                viewMode === 'grid'
                  ? 'bg-blush-500 text-white shadow-lg shadow-blush-500/40'
                  : 'bg-white/10 text-blush-100 hover:bg-white/20 backdrop-blur-md'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Mur 3D</span>
            </button>

            <button
              onClick={() => {
                soundEngine.playPop();
                setViewMode('coverflow');
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition ${
                viewMode === 'coverflow'
                  ? 'bg-blush-500 text-white shadow-lg shadow-blush-500/40'
                  : 'bg-white/10 text-blush-100 hover:bg-white/20 backdrop-blur-md'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Coverflow Spatial</span>
            </button>

            <button
              onClick={() => {
                soundEngine.playPop();
                setOnlyLiked(!onlyLiked);
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition ${
                onlyLiked
                  ? 'bg-pink-500 text-white shadow-lg'
                  : 'bg-white/10 text-blush-100 hover:bg-white/20 backdrop-blur-md'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${onlyLiked ? 'fill-white' : ''}`} />
              <span>Coups de cœur ({likedIds.length})</span>
            </button>
          </div>
        </div>

        {/* VUE 1 : Grille Polaroid 3D interactive */}
        {viewMode === 'grid' && (
          <div className="pointer-events-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedMemories.map((item) => {
              const realIdx = memories.findIndex((m) => m.id === item.id);
              return (
                <div key={item.id} onMouseEnter={() => setActiveIndex(realIdx)}>
                  <InteractivePolaroid
                    item={item}
                    index={realIdx}
                    isLiked={likedIds.includes(item.id)}
                    onToggleLike={toggleLike}
                    onZoom={(idx) => setLightboxIndex(idx)}
                    isHighlighted={activeIndex === realIdx}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* VUE 2 : Carrousel 3D Coverflow Spatial */}
        {viewMode === 'coverflow' && (
          <div className="pointer-events-auto py-6">
            <div className="relative h-[430px] flex items-center justify-center">
              {memories.map((item, idx) => {
                const offset = idx - activeIndex;
                if (Math.abs(offset) > 2) return null;
                const isCenter = offset === 0;
                return (
                  <motion.div
                    key={item.id}
                    onClick={() => {
                      soundEngine.playPop();
                      if (isCenter) setLightboxIndex(idx);
                      else setActiveIndex(idx);
                    }}
                    animate={{
                      x: offset * 210,
                      scale: isCenter ? 1 : 0.78,
                      rotateY: offset * -24,
                      zIndex: 20 - Math.abs(offset),
                      opacity: Math.abs(offset) === 2 ? 0.45 : 1,
                    }}
                    transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                    className="absolute w-72 sm:w-80 bg-white rounded-3xl p-4 shadow-2xl border border-blush-200 cursor-pointer"
                  >
                    <div className="h-60 rounded-2xl overflow-hidden bg-blush-50 mb-3 relative">
                      <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-rose-950/80 text-white text-[11px] font-bold">
                        {item.date}
                      </span>
                    </div>
                    <h3 className="font-bold text-rose-950 text-sm flex items-center gap-1.5">
                      <span>{item.emoji}</span>
                      <span>{item.title}</span>
                    </h3>
                    <p className="text-xs text-rose-800/80 line-clamp-2 mt-1">{item.backNote}</p>
                  </motion.div>
                );
              })}

              <button
                onClick={() => {
                  soundEngine.playPop();
                  setActiveIndex((prev) => (prev - 1 + memories.length) % memories.length);
                }}
                className="absolute left-2 sm:left-6 z-30 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-rose-950 shadow-lg flex items-center justify-center"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => {
                  soundEngine.playPop();
                  setActiveIndex((prev) => (prev + 1) % memories.length);
                }}
                className="absolute right-2 sm:right-6 z-30 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-rose-950 shadow-lg flex items-center justify-center"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Lightbox Cinéma plein écran */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl p-4 sm:p-6 max-w-xl w-full space-y-4 relative shadow-2xl"
            >
              <button
                onClick={() => setLightboxIndex(null)}
                className="absolute top-6 right-6 z-10 w-9 h-9 rounded-full bg-white/90 text-rose-950 flex items-center justify-center shadow"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="relative rounded-2xl overflow-hidden bg-rose-950/5">
                <img
                  src={memories[lightboxIndex].image}
                  alt={memories[lightboxIndex].title}
                  className="w-full max-h-[65vh] object-contain mx-auto"
                />
                <button
                  onClick={() =>
                    setLightboxIndex((prev) => (prev - 1 + memories.length) % memories.length)
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 text-rose-950 flex items-center justify-center shadow"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setLightboxIndex((prev) => (prev + 1) % memories.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 text-rose-950 flex items-center justify-center shadow"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              <div className="text-center space-y-1">
                <span className="text-xs font-bold text-blush-500">
                  {memories[lightboxIndex].date} • {lightboxIndex + 1} / {memories.length}
                </span>
                <h3 className="text-lg font-bold text-rose-950">{memories[lightboxIndex].title}</h3>
                <p className="font-handwriting text-2xl text-blush-600">
                  « {memories[lightboxIndex].backNote} »
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}



