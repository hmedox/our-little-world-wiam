import React, { useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import confetti from 'canvas-confetti';
import { SITE_CONFIG } from '../../data/config';
import { saveProgress } from '../../utils/storage';
import { soundEngine } from '../../utils/soundEngine';

export default function QuizGame() {
  const questions = SITE_CONFIG.quizQuestions;
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState(null);
  const [finished, setFinished] = useState(false);

  const handleAnswer = (idx) => {
    if (selected !== null) return;
    setSelected(idx);
    const isCorrect = idx === questions[step].correctIndex;
    if (isCorrect) {
      soundEngine.playPop();
      setScore((s) => s + 1);
    } else {
      soundEngine.playError();
    }

    setTimeout(() => {
      if (step + 1 < questions.length) {
        setStep((s) => s + 1);
        setSelected(null);
      } else {
        setFinished(true);
        soundEngine.playSuccess();
        saveProgress({ quizCompleted: true });
        confetti({ particleCount: 75, spread: 70 });
      }
    }, 750);
  };

  const restart = () => {
    soundEngine.playPop();
    setStep(0);
    setScore(0);
    setSelected(null);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="text-center py-8 space-y-4">
        <CheckCircle2 className="w-12 h-12 text-blush-500 mx-auto" />
        <h3 className="text-2xl font-bold text-rose-950">
          Score : {score} / {questions.length} 💖
        </h3>
        <p className="text-sm text-rose-800/80">
          {score === questions.length
            ? 'Sans-faute absolu ! Tu connais tout par cœur ✨'
            : 'Pas mal du tout ! Tu veux retenter le 100% ?'}
        </p>
        <button
          onClick={restart}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blush-500 text-white text-sm font-bold hover:bg-blush-600 transition"
        >
          <RotateCcw className="w-4 h-4" /> Recommencer le quiz
        </button>
      </div>
    );
  }

  const current = questions[step];

  return (
    <div className="space-y-5">
      <div className="flex justify-between text-xs font-bold text-blush-600">
        <span>Question {step + 1} sur {questions.length}</span>
        <span>Points : {score}</span>
      </div>

      <h3 className="text-lg font-bold text-rose-950">{current.question}</h3>

      <div className="space-y-2.5">
        {current.options.map((opt, idx) => {
          let style = 'bg-cream border-blush-200 hover:border-blush-400 text-rose-900';
          if (selected !== null) {
            if (idx === current.correctIndex) style = 'bg-green-100 border-green-500 text-green-900';
            else if (idx === selected) style = 'bg-red-100 border-red-400 text-red-900';
          }
          return (
            <button
              key={idx}
              onClick={() => handleAnswer(idx)}
              className={`w-full text-left px-4 py-3 rounded-2xl border-2 text-sm font-semibold transition ${style}`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}
