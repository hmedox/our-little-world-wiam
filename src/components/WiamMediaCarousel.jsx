import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Film,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Trash2,
  Sparkles,
  X,
  Upload,
  RotateCw,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { SITE_CONFIG } from '../data/config';
import { SITE_VIDEOS } from '../data/videos';
import {
  subscribeToCustomMedia,
  addCustomMedia,
  deleteCustomMedia,
} from '../utils/mediaStore';
import { soundEngine } from '../utils/soundEngine';

const ROTATION_STORAGE_KEY = 'wiam_video_rotations_v1';
const ROTATION_STEPS = [0, -90, 90, 180];

export default function WiamMediaCarousel() {
  const [customItems, setCustomItems] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [autoScroll, setAutoScroll] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [rotations, setRotations] = useState(() => {
    try {
      const saved = localStorage.getItem(ROTATION_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const fileInputRef = useRef(null);
  const frameRef = useRef(null);
  const [frameSize, setFrameSize] = useState({ width: 960, height: 540 });

  useEffect(() => {
    const updateSize = () => {
      if (frameRef.current) {
        const rect = frameRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setFrameSize({ width: rect.width, height: rect.height });
        }
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const builtInVideos = SITE_VIDEOS.map((v) => ({
    id: v.id,
    type: 'video',
    url: v.url,
    title: v.title,
    note: v.note,
    date: 'Vidéo 🎬',
    isCustom: false,
  }));

  const slides = [
    ...customItems,
    ...builtInVideos,
    ...SITE_CONFIG.memories.map((m) => ({
      id: `base_${m.id}`,
      type: 'image',
      url: m.image,
      title: m.title,
      note: m.description,
      date: m.date,
      isCustom: false,
    })),
  ];

  // Écoute temps réel des ajouts de Wiam et Ahmed
  useEffect(() => {
    const unsubscribe = subscribeToCustomMedia((items) => {
      setCustomItems(items.map((i) => ({ ...i, isCustom: true })));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!autoScroll || slides.length <= 1 || showModal) return;
    const isVid = slides[currentIndex]?.type === 'video';
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, isVid ? 12000 : 4500);
    return () => clearInterval(timer);
  }, [autoScroll, slides.length, currentIndex, showModal]);

  const activeSlide = slides[currentIndex] || slides[0];
  const currentAngle = activeSlide ? rotations[activeSlide.id] || 0 : 0;
  const isSideways = Math.abs(currentAngle) === 90;

  const handleRotate = () => {
    if (!activeSlide) return;
    soundEngine.playPop();
    const nextIdx = (ROTATION_STEPS.indexOf(currentAngle) + 1) % ROTATION_STEPS.length;
    const nextAngle = ROTATION_STEPS[nextIdx];
    const updated = { ...rotations, [activeSlide.id]: nextAngle };
    setRotations(updated);
    try {
      localStorage.setItem(ROTATION_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadError('');
    setSelectedFiles(files);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (selectedFiles.length === 0) return;
    setSaving(true);
    setUploadError('');
    try {
      const addedList = [];
      for (const file of selectedFiles) {
        const saved = await addCustomMedia({ file, title, note });
        addedList.push({ ...saved, isCustom: true });
      }
      setCustomItems((prev) => [...addedList, ...prev]);
      setCurrentIndex(0);
      soundEngine.playSuccess();
      confetti({ particleCount: 80, spread: 75, origin: { y: 0.7 } });

      setSelectedFiles([]);
      setTitle('');
      setNote('');
      setShowModal(false);
    } catch (err) {
      console.error('Erreur sauvegarde média:', err);
      setUploadError("L'envoi a échoué. Vérifie ta connexion et réessaie ✨");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    soundEngine.playPop();
    await deleteCustomMedia(id);
    setCustomItems((prev) => prev.filter((item) => item.id !== id));
    setCurrentIndex(0);
  };

  const rotatedStyle = isSideways
    ? {
        width: `${frameSize.height}px`,
        height: `${frameSize.width}px`,
        transform: `rotate(${currentAngle}deg)`,
      }
    : {
        width: '100%',
        height: '100%',
        transform: `rotate(${currentAngle}deg)`,
      };

  return (
    <section id="live-memories" className="py-14 px-4 max-w-5xl mx-auto">
      <div className="bg-black/35 backdrop-blur-md rounded-3xl p-6 sm:p-10 border border-white/15 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blush-300 mb-1">
              <Sparkles className="w-4 h-4" /> Le Mur Vivant ({builtInVideos.length + customItems.filter((i) => i.type === 'video').length} vidéo(s))
            </span>
            <h2 className="font-handwriting text-4xl font-bold text-white drop-shadow">
              Nos photos & vidéos en direct
            </h2>
            <p className="text-xs sm:text-sm text-white/80 mt-1">
              Synchronisé en temps réel entre Lyon 🇫🇷 et Casablanca 🇲🇦 💕
            </p>
          </div>

          <button
            onClick={() => {
              soundEngine.playPop();
              setUploadError('');
              setShowModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-blush-500 to-pink-500 hover:from-blush-600 hover:to-pink-600 text-white text-sm font-bold shadow-md transition transform hover:-translate-y-0.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter photos / vidéos</span>
          </button>
        </div>

        {activeSlide && (
          <div className="relative rounded-3xl overflow-hidden bg-black/60 border border-white/15 shadow-inner">
            <div
              ref={frameRef}
              className="relative aspect-video w-full max-h-[540px] flex items-center justify-center overflow-hidden bg-black"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSlide.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="relative w-full h-full flex items-center justify-center overflow-hidden"
                >
                  {activeSlide.type === 'video' ? (
                    <video
                      key={activeSlide.url}
                      src={activeSlide.url}
                      controls
                      autoPlay
                      muted
                      loop
                      playsInline
                      style={rotatedStyle}
                      className="shrink-0 object-contain transition-transform duration-300"
                    />
                  ) : (
                    <>
                      <img
                        src={activeSlide.url}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-40 pointer-events-none"
                      />
                      <img
                        src={activeSlide.url}
                        alt={activeSlide.title}
                        style={rotatedStyle}
                        className="relative z-10 shrink-0 object-contain transition-transform duration-300"
                      />
                    </>
                  )}
                </motion.div>
              </AnimatePresence>

              <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-black/70 backdrop-blur-md text-xs font-bold text-blush-200 border border-white/15 flex items-center gap-1">
                  {activeSlide.type === 'video' ? <Film className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
                  <span>{activeSlide.date}</span>
                </span>
                {activeSlide.isCustom && (
                  <span className="px-3 py-1 rounded-full bg-blush-500 text-white text-xs font-bold shadow-sm">
                    Partagé en direct ✨
                  </span>
                )}
              </div>

              <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
                <button
                  onClick={handleRotate}
                  title="Faire pivoter de 90°"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blush-500/85 hover:bg-blush-500 backdrop-blur-md text-xs font-bold text-white border border-white/25 shadow-lg transition"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>
                    {currentAngle === 0 ? 'Pivoter 90°' : `Pivoté (${currentAngle}°)`}
                  </span>
                </button>

                {activeSlide.isCustom && (
                  <button
                    onClick={() => handleDelete(activeSlide.id)}
                    title="Supprimer ce souvenir"
                    className="p-2 rounded-full bg-black/70 hover:bg-red-500/80 text-white transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                onClick={() => {
                  soundEngine.playPop();
                  setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
                }}
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/20 flex items-center justify-center transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => {
                  soundEngine.playPop();
                  setCurrentIndex((prev) => (prev + 1) % slides.length);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/20 flex items-center justify-center transition"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:px-6 bg-black/60 backdrop-blur-md border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-white text-base">{activeSlide.title}</h3>
                <p className="text-xs sm:text-sm text-white/80">{activeSlide.note}</p>
              </div>

              <div className="flex items-center gap-3 self-end sm:self-center">
                <span className="text-xs font-bold text-blush-300">
                  {currentIndex + 1} / {slides.length}
                </span>
                <button
                  onClick={() => {
                    soundEngine.playPop();
                    setAutoScroll(!autoScroll);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20 transition"
                >
                  {autoScroll ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{autoScroll ? 'Pause' : 'Lecture'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-2.5 overflow-x-auto pb-2">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => {
                soundEngine.playPop();
                setCurrentIndex(idx);
              }}
              className={`relative w-20 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition ${
                idx === currentIndex ? 'border-blush-400 scale-105 shadow-lg' : 'border-white/20 opacity-65 hover:opacity-100'
              }`}
            >
              {s.type === 'video' ? (
                <div className="w-full h-full bg-blush-600/80 text-white flex flex-col items-center justify-center text-[10px] font-bold">
                  <Film className="w-4 h-4" />
                  <span>Vidéo</span>
                </div>
              ) : (
                <img src={s.url} alt="" className="w-full h-full object-cover" />
              )}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !saving && setShowModal(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#1b0812]/95 text-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-white/20 shadow-2xl space-y-5 relative"
            >
              <button
                onClick={() => !saving && setShowModal(false)}
                className="absolute top-5 right-5 p-2 rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <h3 className="font-handwriting text-3xl font-bold text-blush-200">
                  Ajouter des souvenirs ✨
                </h3>
                <p className="text-xs text-white/75">
                  Visible instantanément sur les deux écrans (Lyon & Casa) !
                </p>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="cursor-pointer border-2 border-dashed border-blush-400/60 hover:border-blush-400 rounded-2xl p-7 text-center bg-white/5 transition space-y-2"
                >
                  <Upload className="w-8 h-8 text-blush-300 mx-auto" />
                  <p className="text-sm font-bold text-white">
                    {selectedFiles.length > 0
                      ? `${selectedFiles.length} fichier(s) sélectionné(s) ✨`
                      : 'Clique ici pour choisir photos ou vidéos'}
                  </p>
                  <p className="text-xs text-white/60">JPG, PNG, MP4, MOV, WEBM...</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-blush-200 mb-1">Titre du moment</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Petit coucou de Lyon 🇫🇷"
                    className="w-full px-4 py-2.5 rounded-2xl bg-white/10 border border-white/20 text-white placeholder-white/40 text-sm focus:outline-none focus:border-blush-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-blush-200 mb-1">Un petit mot (optionnel)</label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ex: Pour mon Ahmed ❤️"
                    className="w-full px-4 py-2.5 rounded-2xl bg-white/10 border border-white/20 text-white placeholder-white/40 text-sm focus:outline-none focus:border-blush-400"
                  />
                </div>

                {uploadError && (
                  <p className="text-xs font-semibold text-rose-400">{uploadError}</p>
                )}

                <button
                  type="submit"
                  disabled={selectedFiles.length === 0 || saving}
                  className="w-full py-3 rounded-full bg-gradient-to-r from-blush-500 to-pink-500 disabled:opacity-50 text-white font-bold text-sm shadow-lg transition"
                >
                  {saving ? 'Envoi en cours sur le cloud...' : 'Publier en direct 💖'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
