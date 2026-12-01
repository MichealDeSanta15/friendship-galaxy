class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private masterOut: AudioNode | null = null;
  private enabled = false;
  private droneGain: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private lfoOsc: OscillatorNode | null = null;

  isEnabled() {
    return this.enabled;
  }

  setEnabled(value: boolean) {
    this.enabled = value;
    if (value) {
      void this.startDrone();
    } else {
      this.stopDrone();
    }
  }

  private async ensureReady(): Promise<{ ctx: AudioContext; out: AudioNode } | null> {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      const out = this.ctx.createGain();
      out.gain.value = 0.85;
      comp.connect(out);
      out.connect(this.ctx.destination);
      this.masterOut = comp;
    }
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        return null;
      }
    }
    if (!this.masterOut) return null;
    return { ctx: this.ctx, out: this.masterOut };
  }

  private async startDrone() {
    const ready = await this.ensureReady();
    if (!ready || !this.enabled || this.droneGain) return;
    const { ctx, out } = ready;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 880;
    filter.Q.value = 1.6;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 1.2);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.16;
    lfoGain.gain.value = 280;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    // Warm audible A-add9 ambient space pad (A2, E3, A3, B3, C#4, E4)
    const freqs = [110, 164.81, 220, 246.94, 277.18, 329.63];
    const oscs: OscillatorNode[] = [];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 2.5) * 5;
      const g = ctx.createGain();
      g.gain.value = (idx < 2 ? 0.24 : 0.14);
      osc.connect(g);
      g.connect(filter);
      osc.start();
      oscs.push(osc);
    });

    filter.connect(master);
    master.connect(out);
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
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      setTimeout(() => {
        oscs.forEach((o) => { try { o.stop(); o.disconnect(); } catch {} });
        try { lfo?.stop(); lfo?.disconnect(); } catch {}
        try { gain.disconnect(); } catch {}
      }, 360);
    } catch {
      // ignore cleanup errors
    }
  }

  async playTone(freq: number, duration = 0.1, type: OscillatorType = 'sine', volume = 0.12, pitchMult = 1.16) {
    if (!this.enabled) return;
    const ready = await this.ensureReady();
    if (!ready || !this.enabled) return;
    const { ctx, out } = ready;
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
    gain.connect(out);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  hover(closeness = 3) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880];
    const freq = scale[Math.min(4, Math.max(0, Math.round(closeness) - 1))];
    void this.playTone(freq, 0.09, 'sine', 0.085, 1.04);
  }

  click() {
    void this.playTone(440, 0.085, 'triangle', 0.11, 1.18);
  }

  pulse() {
    void this.playTone(329.63, 0.16, 'sine', 0.1, 1.32);
  }

  warp() {
    void this.playTone(196, 0.38, 'sine', 0.16, 2.0);
    setTimeout(() => void this.playTone(392, 0.34, 'triangle', 0.11, 1.5), 55);
    setTimeout(() => void this.playTone(783.99, 0.3, 'sine', 0.085, 1.15), 120);
  }

  chime() {
    void this.playTone(523.25, 0.22, 'sine', 0.12, 1.02);
    setTimeout(() => void this.playTone(659.25, 0.24, 'sine', 0.1, 1.02), 70);
    setTimeout(() => void this.playTone(783.99, 0.32, 'sine', 0.09, 1.02), 140);
  }
}

export const synth = new ProceduralAudio();
