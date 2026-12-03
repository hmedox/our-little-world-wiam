import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarHeart,
  Dices,
  CheckSquare,
  Square,
  Plus,
  Sparkles,
  Send,
  Edit3,
  Trash2,
  Plane,
  Heart,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { soundEngine } from '../utils/soundEngine';

const REUNION_KEY = 'wiam_ahmed_reunion_date_v1';
const BUCKET_KEY = 'wiam_ahmed_bucket_list_v1';

const DATE_IDEAS = {
  distance: [
    "🎬 Soirée Ciné synchronisée : on lance le même film à la seconde près en appel !",
    "🍕 Commande Surprise : chacun commande le dîner de l'autre (UberEats à Lyon / Glovo à Casa) !",
    "👨‍🍳 Défi Cuisine en FaceTime : on prépare la même recette chacun dans sa cuisine.",
    "🎧 Battle Spotify : chacun fait découvrir 3 sons que l'autre ne connaît pas encore.",
    "🧠 Séance Psycho inversée : Wiam pose 5 questions profondes à Ahmed sans qu'il puisse esquiver.",
    "📸 Défi Photo du jour : s'envoyer la photo la plus drôle ou spontanée de sa journée.",
  ],
  together: [
    "🌅 Coucher de soleil sur la Corniche de Casablanca avec un bon café.",
    "🌃 Balade nocturne main dans la main sur les quais du Rhône à Lyon.",
    "🍽️ Dîner surprise où celui qui invite choisit tout le menu à l'aveugle.",
    "📷 Shooting Polaroid improvisé dans les plus beaux spots de la ville.",
    "🚗 Road-trip improvisé avec notre playlist Nekfeu / Damso / Laylow à fond.",
    "🥐 Petit-déjeuner royal au lit et journée 100% déconnectée des téléphones.",
  ],
};

const DEFAULT_BUCKET = [
  { id: 'b-1', text: "Se retrouver et fêter ça comme il se doit (Casablanca 🇲🇦 ↔ Lyon 🇫🇷)", done: true },
  { id: 'b-2', text: "Célébrer le diplôme de psychologie de Wiam 🎓✨", done: false },
  { id: 'b-3', text: "Faire un road-trip ensemble le long de la côte marocaine 🌊", done: false },
  { id: 'b-4', text: "Passer un week-end romantique à Lyon (Fourvière & Vieux Lyon) 🇫🇷", done: false },
  { id: 'b-5', text: "Regarder un lever de soleil ensemble sans regarder l'heure 🌅", done: false },
];

export default function CoupleCorner() {
  // 1. Compte à rebours retrouvailles
  const [targetDate, setTargetDate] = useState(() => {
    try {
      return localStorage.getItem(REUNION_KEY) || '2026-12-26T18:00';
    } catch {
      return '2026-12-26T18:00';
    }
  });
  const [editingDate, setEditingDate] = useState(false);
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const calc = () => {
      const diff = Math.max(0, new Date(targetDate).getTime() - Date.now());
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  const handleDateChange = (val) => {
    setTargetDate(val);
    try {
      localStorage.setItem(REUNION_KEY, val);
    } catch {}
  };

  // 2. Roulette Date Night
  const [dateMode, setDateMode] = useState('distance'); // 'distance' | 'together'
  const [currentIdea, setCurrentIdea] = useState(DATE_IDEAS.distance[0]);
  const [spinning, setSpinning] = useState(false);

  const spinDateIdea = () => {
    if (spinning) return;
    soundEngine.playPop();
    setSpinning(true);
    const pool = DATE_IDEAS[dateMode];
    let ticks = 0;
    const interval = setInterval(() => {
      setCurrentIdea(pool[Math.floor(Math.random() * pool.length)]);
      ticks++;
      if (ticks >= 10) {
        clearInterval(interval);
        setSpinning(false);
        soundEngine.playSuccess();
        confetti({ particleCount: 40, spread: 60, origin: { y: 0.7 } });
      }
    }, 75);
  };

  // 3. Bucket List à deux
  const [bucket, setBucket] = useState(() => {
    try {
      const saved = localStorage.getItem(BUCKET_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_BUCKET;
    } catch {
      return DEFAULT_BUCKET;
    }
  });
  const [newGoal, setNewGoal] = useState('');

  const saveBucket = (next) => {
    setBucket(next);
    try {
      localStorage.setItem(BUCKET_KEY, JSON.stringify(next));
    } catch {}
  };

  const toggleGoal = (id) => {
    soundEngine.playPop();
    const updated = bucket.map((item) => {
      if (item.id === id) {
        const nextDone = !item.done;
        if (nextDone) {
          confetti({ particleCount: 55, spread: 70, origin: { y: 0.75 } });
        }
        return { ...item, done: nextDone };
      }
      return item;
    });
    saveBucket(updated);
  };

  const addGoal = (e) => {
    e.preventDefault();
    if (!newGoal.trim()) return;
    soundEngine.playSuccess();
    saveBucket([...bucket, { id: `b_${Date.now()}`, text: newGoal.trim(), done: false }]);
    setNewGoal('');
  };

  const removeGoal = (id) => {
    soundEngine.playPop();
    saveBucket(bucket.filter((item) => item.id !== id));
  };

  const completedCount = bucket.filter((b) => b.done).length;
  const whatsappIdeaUrl = `https://wa.me/?text=${encodeURIComponent(
    `🎲 La roulette de notre site a choisi notre prochain programme Casablanca ↔ Lyon :\n${currentIdea}`
  )}`;

  return (
    <section id="couple-hq" className="py-14 px-4 max-w-5xl mx-auto space-y-8">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blush-300 mb-1">
          <Heart className="w-4 h-4 fill-blush-400 text-blush-400" /> Nos projets
        </span>
        <h2 className="font-handwriting text-4xl sm:text-5xl font-bold text-white drop-shadow">
          Entre Casablanca et Lyon
        </h2>
      </div>

      {/* Bloc 1 : Compte à rebours des prochaines retrouvailles */}
      <div className="bg-black/40 backdrop-blur-md border border-white/15 rounded-[2.25rem] p-6 sm:p-8 shadow-2xl text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blush-500/25 border border-blush-400/40 flex items-center justify-center text-blush-300">
              <CalendarHeart className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-white flex items-center gap-2">
                <span>Prochaines retrouvailles</span>
                <Plane className="w-4 h-4 text-blush-300" />
              </h3>
              <p className="text-xs text-white/65">Casablanca 🇲🇦 ↔ Lyon 🇫🇷</p>
            </div>
          </div>

          <button
            onClick={() => {
              soundEngine.playPop();
              setEditingDate(!editingDate);
            }}
            className="self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-blush-200 transition"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{editingDate ? 'Valider la date' : 'Changer la date'}</span>
          </button>
        </div>

        <AnimatePresence>
          {editingDate && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-5 overflow-hidden"
            >
              <input
                type="datetime-local"
                value={targetDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="px-4 py-2.5 rounded-2xl bg-white/10 border border-blush-400/50 text-sm text-white focus:outline-none"
              />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-4 gap-2.5 sm:gap-4 text-center">
          {[
            { label: 'Jours', val: timeLeft.days },
            { label: 'Heures', val: timeLeft.hours },
            { label: 'Minutes', val: timeLeft.minutes },
            { label: 'Secondes', val: timeLeft.seconds },
          ].map((unit) => (
            <div
              key={unit.label}
              className="rounded-2xl bg-black/35 border border-white/10 py-4 px-2"
            >
              <span className="block font-mono text-2xl sm:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-white to-blush-200">
                {String(unit.val).padStart(2, '0')}
              </span>
              <span className="text-[11px] uppercase tracking-wider text-white/60 font-semibold">
                {unit.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Grille 2 colonnes : Roulette Date Night + Bucket List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bloc 2 : Roulette Date Night */}
        <div className="bg-black/40 backdrop-blur-md border border-white/15 rounded-[2.25rem] p-6 sm:p-8 shadow-2xl text-white flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                <Dices className="w-4 h-4" /> Roulette Soirée
              </span>

              <div className="flex bg-black/40 p-1 rounded-full border border-white/10">
                <button
                  onClick={() => {
                    soundEngine.playPop();
                    setDateMode('distance');
                    setCurrentIdea(DATE_IDEAS.distance[0]);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
                    dateMode === 'distance' ? 'bg-blush-500 text-white' : 'text-white/65 hover:text-white'
                  }`}
                >
                  À distance
                </button>
                <button
                  onClick={() => {
                    soundEngine.playPop();
                    setDateMode('together');
                    setCurrentIdea(DATE_IDEAS.together[0]);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
                    dateMode === 'together' ? 'bg-amber-500 text-rose-950' : 'text-white/65 hover:text-white'
                  }`}
                >
                  Ensemble
                </button>
              </div>
            </div>

            <h3 className="font-handwriting text-3xl font-bold text-white">
              Idée pour ce soir
            </h3>

            <div className="min-h-[115px] rounded-2xl bg-gradient-to-br from-blush-500/20 to-purple-500/20 border border-blush-300/30 p-5 flex items-center justify-center text-center">
              <p className="text-sm sm:text-base font-semibold text-white leading-relaxed">
                {currentIdea}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={spinDateIdea}
              disabled={spinning}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-blush-500 to-pink-500 hover:brightness-110 text-white text-xs sm:text-sm font-bold shadow-lg transition"
            >
              <Sparkles className="w-4 h-4" />
              <span>{spinning ? 'Tirage...' : 'Tirer une idée'}</span>
            </button>

            <a
              href={whatsappIdeaUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-full bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/40 text-emerald-200 text-xs font-bold transition"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Proposer</span>
            </a>
          </div>
        </div>

        {/* Bloc 3 : Bucket List à deux */}
        <div className="bg-black/40 backdrop-blur-md border border-white/15 rounded-[2.25rem] p-6 sm:p-8 shadow-2xl text-white flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blush-300">
                <CheckSquare className="w-4 h-4" /> Notre Bucket List
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-xs font-bold text-amber-200">
                {completedCount} / {bucket.length} réalisés ✨
              </span>
            </div>

            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {bucket.map((item) => (
                <div
                  key={item.id}
                  onClick={() => toggleGoal(item.id)}
                  className={`cursor-pointer p-3 rounded-2xl border transition flex items-center justify-between gap-2.5 group ${
                    item.done
                      ? 'bg-emerald-500/15 border-emerald-400/30 text-white/70'
                      : 'bg-black/30 border-white/10 hover:bg-black/45 text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {item.done ? (
                      <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-blush-300 shrink-0" />
                    )}
                    <span className={`text-xs sm:text-sm font-medium ${item.done ? 'line-through' : ''}`}>
                      {item.text}
                    </span>
                  </div>

                  {item.id.startsWith('b_') && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeGoal(item.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-white/40 hover:text-rose-300 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={addGoal} className="flex items-center gap-2 pt-2 border-t border-white/10">
            <input
              type="text"
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              placeholder="Ajouter un rêve ou une sortie à deux..."
              className="flex-1 px-4 py-2.5 rounded-full bg-white/10 border border-white/15 text-xs text-white placeholder-white/45 focus:outline-none focus:border-blush-400"
            />
            <button
              type="submit"
              disabled={!newGoal.trim()}
              className="p-2.5 rounded-full bg-blush-500 hover:bg-blush-600 disabled:opacity-40 text-white transition"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}


