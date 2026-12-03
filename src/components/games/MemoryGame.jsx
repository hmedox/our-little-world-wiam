import React, { useState, useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import confetti from 'canvas-confetti';
import { getProgress, saveProgress } from '../../utils/storage';
import { soundEngine } from '../../utils/soundEngine';

const ITEMS = [
  { id: 'p1', img: '/assets/photos/photo-01.jpg', fallback: '✈️' },
  { id: 'p2', img: '/assets/photos/photo-02.jpg', fallback: '💍' },
  { id: 'p3', img: '/assets/photos/photo-03.jpg', fallback: '🌸' },
  { id: 'p4', img: '/assets/photos/photo-04.jpg', fallback: '🧠' },
  { id: 'p5', img: '/assets/photos/photo-05.jpg', fallback: '🇲🇦' },
  { id: 'p6', img: '/assets/photos/photo-06.jpg', fallback: '��' },
];

const createDeck = () =>
  [...ITEMS, ...ITEMS]
    .sort(() => Math.random() - 0.5)
    .map((item, index) => ({ uid: index, ...item }));

export default function MemoryGame() {
  const [cards, setCards] = useState(createDeck);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [brokenImgs, setBrokenImgs] = useState({});
  const [moves, setMoves] = useState(0);
  const [bestMoves, setBestMoves] = useState(() => getProgress().memoryBestMoves);

  useEffect(() => {
    if (flipped.length === 2) {
      const [first, second] = flipped;
      setMoves((m) => m + 1);
      if (cards[first].id === cards[second].id) {
        soundEngine.playPop();
        setMatched((prev) => [...prev, cards[first].id]);
        setFlipped([]);
      } else {
        const t = setTimeout(() => setFlipped([]), 700);
        return () => clearTimeout(t);
      }
    }
  }, [flipped, cards]);

  useEffect(() => {
    if (matched.length === ITEMS.length && moves > 0) {
      soundEngine.playSuccess();
      confetti({ particleCount: 75, spread: 70 });
      if (!bestMoves || moves < bestMoves) {
        setBestMoves(moves);
        saveProgress({ memoryBestMoves: moves });
      }
    }
  }, [matched, moves, bestMoves]);

  const handleFlip = (idx) => {
    if (flipped.length === 2 || flipped.includes(idx) || matched.includes(cards[idx].id)) return;
    soundEngine.playPop();
    setFlipped((prev) => [...prev, idx]);
  };

  const resetGame = () => {
    soundEngine.playPop();
    setCards(createDeck());
    setFlipped([]);
    setMatched([]);
    setMoves(0);
  };

  const won = matched.length === ITEMS.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm font-bold text-rose-900 bg-blush-50 px-4 py-2.5 rounded-2xl">
        <span>Coups : <strong className="text-blush-600">{moves}</strong></span>
        <span>Record : <strong className="text-blush-600">{bestMoves ? `${bestMoves} coups` : '—'}</strong></span>
        <button
          onClick={resetGame}
          className="inline-flex items-center gap-1 text-xs bg-white px-3 py-1 rounded-full border border-blush-200 hover:bg-blush-100"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {won && (
        <div className="p-3 rounded-2xl bg-green-50 border border-green-200 text-center text-sm font-bold text-green-700">
          Gagné en {moves} coups ! Quelle mémoire de psychologue Wiam ✨
        </div>
      )}

      <div className="grid grid-cols-4 gap-3 max-w-sm mx-auto">
        {cards.map((card, idx) => {
          const isOpen = flipped.includes(idx) || matched.includes(card.id);
          return (
            <button
              key={card.uid}
              onClick={() => handleFlip(idx)}
              className={`h-20 rounded-2xl overflow-hidden text-2xl font-bold transition transform flex items-center justify-center ${
                isOpen
                  ? 'bg-white border-2 border-blush-400 shadow-sm'
                  : 'bg-gradient-to-br from-blush-400 to-pink-500 text-white shadow hover:scale-105'
              }`}
            >
              {isOpen ? (
                !brokenImgs[card.id] ? (
                  <img
                    src={card.img}
                    alt=""
                    onError={() => setBrokenImgs((prev) => ({ ...prev, [card.id]: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{card.fallback}</span>
                )
              ) : (
                '?'
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
