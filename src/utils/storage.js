const STORAGE_KEY = 'our_little_world_wiam_v1';

export const getProgress = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {
      catchHeartsBest: 0,
      memoryBestMoves: null,
      quizCompleted: false,
      secretUnlocked: false,
      petCount: 0
    };
  } catch {
    return { catchHeartsBest: 0, memoryBestMoves: null, quizCompleted: false, secretUnlocked: false, petCount: 0 };
  }
};

export const saveProgress = (updates) => {
  const current = getProgress();
  const next = { ...current, ...updates };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (e) {
    console.error("Storage error:", e);
  }
  return next;
};
