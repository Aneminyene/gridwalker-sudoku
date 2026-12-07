// Subtle synthesized Web Audio API sound effects (zero external assets)

class SoundEffects {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.06, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.playTone(520, 0.045, 'triangle', 0.04);
  }

  place() {
    this.playTone(440, 0.07, 'sine', 0.055);
  }

  note() {
    this.playTone(680, 0.035, 'sine', 0.025);
  }

  error() {
    this.playTone(170, 0.16, 'sawtooth', 0.05);
    this.playTone(135, 0.18, 'sawtooth', 0.04, 0.06);
  }

  unitComplete() {
    this.playTone(523.25, 0.12, 'triangle', 0.06, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.06, 0.06);
    this.playTone(783.99, 0.18, 'triangle', 0.07, 0.12);
  }

  cardPlay() {
    this.playTone(587.33, 0.09, 'sine', 0.06, 0);
    this.playTone(880, 0.14, 'sine', 0.05, 0.05);
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.22, 'triangle', 0.07, i * 0.09);
    });
  }
}

export const sfx = new SoundEffects();
