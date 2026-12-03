import React, { useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import CatchHeartsGame from './games/CatchHeartsGame';
import MemoryGame from './games/MemoryGame';
import QuizGame from './games/QuizGame';
import { soundEngine } from '../utils/soundEngine';

const TABS = [
  { id: 'hearts', label: '💖 Attrape-Cœurs' },
  { id: 'memory', label: '🧸 Memory Kawaii' },
  { id: 'quiz', label: '✨ Quiz Complicité' },
];

export default function GamesHub() {
  const [activeTab, setActiveTab] = useState('hearts');

  return (
    <section id="games" className="py-14 px-4 max-w-3xl mx-auto">
      <div className="bg-black/35 backdrop-blur-md rounded-[2.5rem] p-6 sm:p-8 border border-white/20 shadow-2xl">
        <div className="text-center mb-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blush-300 mb-1">
            <Gamepad2 className="w-4 h-4" /> Espace Détente
          </span>
          <h2 className="font-handwriting text-4xl sm:text-5xl font-bold text-white drop-shadow">
            Petits jeux pour Wiam
          </h2>
        </div>

        <div className="flex flex-wrap justify-center gap-2 mb-6">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                soundEngine.playPop();
                setActiveTab(tab.id);
              }}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition ${
                activeTab === tab.id
                  ? 'bg-blush-500 text-white shadow'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 sm:p-6">
          {activeTab === 'hearts' && <CatchHeartsGame />}
          {activeTab === 'memory' && <MemoryGame />}
          {activeTab === 'quiz' && <QuizGame />}
        </div>
      </div>
    </section>
  );
}
