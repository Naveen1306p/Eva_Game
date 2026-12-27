// Procedural Web Audio API SFX & ambient synthwave loop
export class AudioManager {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.musicTimer = null;
    this.step = 0;
    this.lastEatTime = 0;
    this.lastBoostTime = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.sfxGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain.connect(this.ctx.destination);
    this.musicGain.connect(this.ctx.destination);
    this.applyVolumes();
    return this.ctx;
  }

  applySettings(settings) {
    this.settings = settings;
    this.applyVolumes();
    if (!settings.musicEnabled) {
      this.stopMusic();
    } else if (this.ctx && !this.musicTimer) {
      this.startMusic();
    }
  }

  applyVolumes() {
    if (!this.ctx) return;
    this.sfxGain.gain.value = this.settings.sfxEnabled ? this.settings.sfxVolume : 0;
    this.musicGain.gain.value = this.settings.musicEnabled ? this.settings.musicVolume * 0.25 : 0;
  }

  tone(freq, endFreq, dur, type = 'sine', peak = 0.2, delay = 0, target = null) {
    const ctx = this.ensure();
    if (!ctx || !this.settings.sfxEnabled) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + Math.min(0.014, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(target || this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  click() {
    this.tone(540, 820, 0.06, 'triangle', 0.14);
  }

  eat(isRare = false) {
    const now = performance.now();
    if (!isRare && now - this.lastEatTime < 55) return;
    this.lastEatTime = now;
    if (isRare) {
      this.tone(660, 1320, 0.16, 'triangle', 0.2);
      this.tone(990, 1650, 0.18, 'sine', 0.16, 0.05);
    } else {
      const f = 460 + Math.random() * 240;
      this.tone(f, f * 1.4, 0.075, 'sine', 0.11);
    }
  }

  boost() {
    const now = performance.now();
    if (now - this.lastBoostTime < 140) return;
    this.lastBoostTime = now;
    this.tone(180, 320, 0.12, 'sawtooth', 0.045);
  }

  eliminate() {
    this.tone(520, 110, 0.28, 'sawtooth', 0.18);
    this.tone(330, 880, 0.24, 'triangle', 0.18, 0.06);
  }

  levelUp() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, f * 1.02, 0.26, 'triangle', 0.2, i * 0.085);
    });
  }

  gameOver() {
    [392, 349.23, 293.66, 220].forEach((f, i) => {
      this.tone(f, f * 0.96, 0.34, 'triangle', 0.18, i * 0.13);
    });
  }

  startMusic() {
    if (!this.settings.musicEnabled || this.musicTimer) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const bass = [110, 110, 130.81, 130.81, 98, 98, 123.47, 123.47];
    const lead = [440, 523.25, 659.25, 587.33, 523.25, 392, 440, 493.88];

    this.musicTimer = setInterval(() => {
      if (!this.settings.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const bf = bass[this.step % bass.length];
      const bo = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      bo.type = 'sawtooth';
      bo.frequency.setValueAtTime(bf, t);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(0.14, t + 0.02);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      bo.connect(filter);
      filter.connect(bg);
      bg.connect(this.musicGain);
      bo.start(t);
      bo.stop(t + 0.28);

      if (this.step % 2 === 0) {
        const lf = lead[(this.step >> 1) % lead.length];
        const lo = this.ctx.createOscillator();
        const lg = this.ctx.createGain();
        lo.type = 'triangle';
        lo.frequency.setValueAtTime(lf, t);
        lg.gain.setValueAtTime(0.0001, t);
        lg.gain.linearRampToValueAtTime(0.065, t + 0.02);
        lg.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
        lo.connect(lg);
        lg.connect(this.musicGain);
        lo.start(t);
        lo.stop(t + 0.38);
      }

      this.step++;
    }, 280);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
