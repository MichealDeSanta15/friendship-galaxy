class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private droneGain: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private lfoOsc: OscillatorNode | null = null;

  setEnabled(value: boolean) {
    this.enabled = value;
    if (value) {
      this.ensureCtx();
      this.startDrone();
    } else {
      this.stopDrone();
    }
  }

  private ensureCtx() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private startDrone() {
    const ctx = this.ensureCtx();
    if (!ctx || this.droneGain) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 2.4;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 1.8);

    // Subtle breathing LFO modulating filter cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 130;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const freqs = [55, 82.41, 110, 164.81];
    const oscs: OscillatorNode[] = [];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 6;
      const g = ctx.createGain();
      g.gain.value = 1 / freqs.length;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      oscs.push(osc);
    });

    filter.connect(master);
    master.connect(ctx.destination);
    this.droneGain = master;
    this.droneOscs = oscs;
    this.lfoOsc = lfo;
  }

  private stopDrone() {
    if (!this.ctx || !this.droneGain) return;
    const now = this.ctx.currentTime;
    const gain = this.droneGain;
    const oscs = this.droneOscs;
    const lfo = this.lfoOsc;
    this.droneGain = null;
    this.droneOscs = [];
    this.lfoOsc = null;
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      setTimeout(() => {
        oscs.forEach((o) => { try { o.stop(); o.disconnect(); } catch {} });
        try { lfo?.stop(); lfo?.disconnect(); } catch {}
        try { gain.disconnect(); } catch {}
      }, 420);
    } catch {
      // ignore cleanup errors
    }
  }

  playTone(freq: number, duration = 0.08, type: OscillatorType = 'sine', volume = 0.035, pitchMult = 1.16) {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * pitchMult), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  hover(closeness = 3) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880];
    const freq = scale[Math.min(4, Math.max(0, Math.round(closeness) - 1))];
    this.playTone(freq, 0.075, 'sine', 0.018, 1.04);
  }

  click() {
    this.playTone(420, 0.08, 'triangle', 0.028, 1.15);
  }

  pulse() {
    this.playTone(310, 0.14, 'sine', 0.025, 1.35);
  }

  warp() {
    this.playTone(180, 0.35, 'sine', 0.045, 2.1);
    setTimeout(() => this.playTone(360, 0.32, 'triangle', 0.03, 1.5), 55);
    setTimeout(() => this.playTone(720, 0.28, 'sine', 0.022, 1.15), 120);
  }

  chime() {
    this.playTone(523.25, 0.2, 'sine', 0.032, 1.02);
    setTimeout(() => this.playTone(659.25, 0.22, 'sine', 0.028, 1.02), 70);
    setTimeout(() => this.playTone(783.99, 0.3, 'sine', 0.024, 1.02), 140);
  }
}

export const synth = new ProceduralAudio();
