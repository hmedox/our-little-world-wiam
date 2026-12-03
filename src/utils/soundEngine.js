class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicInterval = null;
    this.isPlayingMusic = false;
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(freq, type = 'sine', duration = 0.25, volume = 0.06) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playPop() {
    this.playTone(580, 'sine', 0.1, 0.06);
    setTimeout(() => this.playTone(760, 'sine', 0.12, 0.05), 50);
  }

  playSuccess() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 'triangle', 0.3, 0.07), i * 85);
    });
  }

  playError() {
    this.playTone(220, 'sawtooth', 0.2, 0.04);
  }

  startMusicBox(notes = [329.63, 392.00, 493.88, 587.33]) {
    this.stopMusicBox();
    this.init();
    this.isPlayingMusic = true;
    let step = 0;
    const playStep = () => {
      if (!this.isPlayingMusic || this.muted) return;
      const freq = notes[step % notes.length];
      this.playTone(freq, 'sine', 0.9, 0.045);
      step++;
    };
    playStep();
    this.musicInterval = setInterval(playStep, 650);
  }

  stopMusicBox() {
    this.isPlayingMusic = false;
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const soundEngine = new SoundEngine();
