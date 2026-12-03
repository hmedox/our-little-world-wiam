import React, { useState, useEffect } from 'react';
import { Heart, RotateCcw } from 'lucide-react';
import confetti from 'canvas-confetti';
import { getProgress, saveProgress } from '../../utils/storage';
import { soundEngine } from '../../utils/soundEngine';

export default function CatchHeartsGame() {
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [best, setBest] = useState(() => getProgress().catchHeartsBest || 0);
  const [targets, setTargets] = useState([]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setPlaying(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    const spawner = setInterval(() => {
      const id = Math.random();
      const emojis = ['💖', '🌸', '🍓', '✨', '💕'];
      setTargets((prev) => [
        ...prev.slice(-8),
        {
          id,
          x: 10 + Math.random() * 80,
          y: 12 + Math.random() * 72,
          emoji: emojis[Math.floor(Math.random() * emojis.length)],
        },
      ]);
    }, 550);

    return () => {
      clearInterval(timer);
      clearInterval(spawner);
    };
  }, [playing]);

  useEffect(() => {
    if (!playing && timeLeft === 0 && score > 0) {
      soundEngine.playSuccess();
      if (score > best) {
        setBest(score);
        saveProgress({ catchHeartsBest: score });
        confetti({ particleCount: 60, spread: 60 });
      }
    }
  }, [playing, timeLeft, score, best]);

  const startGame = () => {
    soundEngine.playPop();
    setScore(0);
    setTimeLeft(20);
    setTargets([]);
    setPlaying(true);
  };

  const catchTarget = (id) => {
    soundEngine.playPop();
    setScore((s) => s + 1);
    setTargets((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm font-bold text-rose-900 bg-blush-50 px-4 py-2.5 rounded-2xl">
        <span>Score : <strong className="text-blush-600">{score}</strong></span>
        <span>Temps : <strong className="text-blush-600">{timeLeft}s</strong></span>
        <span>Record : <strong className="text-blush-600">{best}</strong></span>
      </div>

      <div className="relative h-72 rounded-3xl bg-gradient-to-b from-blush-50 to-lavender/50 border-2 border-dashed border-blush-300 overflow-hidden flex items-center justify-center">
        {!playing ? (
          <div className="text-center space-y-3 p-4">
            <p className="font-bold text-rose-950 text-lg">
              {timeLeft === 0 ? `Bravo Wiam ! Score final : ${score} 💖` : 'Attrape un maximum de cœurs en 20s !'}
            </p>
            <button
              onClick={startGame}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-blush-500 hover:bg-blush-600 text-white font-bold shadow transition"
            >
              {timeLeft === 0 ? <RotateCcw className="w-4 h-4" /> : <Heart className="w-4 h-4 fill-white" />}
              <span>{timeLeft === 0 ? 'Rejouer' : 'Commencer'}</span>
            </button>
          </div>
        ) : (
          targets.map((t) => (
            <button
              key={t.id}
              onClick={() => catchTarget(t.id)}
              style={{ left: `${t.x}%`, top: `${t.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-3xl hover:scale-125 active:scale-90 transition transform select-none"
            >
              {t.emoji}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
