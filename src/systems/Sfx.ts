/** Tiny procedural sound effects (Web Audio), so the game needs no audio files. */
class SfxImpl {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private loops = new Map<string, { stop: () => void }>();
  muted = false;

  /** Must be called from a user gesture (the title screen button). */
  unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(this.ctx.destination);
    }
    void this.ctx.resume();
  }

  private noiseBuffer(seconds: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  /** Leaves rustling somewhere nearby. pan -1..1 */
  rustle(pan = 0, vol = 0.35): void {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const buf = this.noiseBuffer(0.9);
    if (!buf) return;
    const src = c.createBufferSource();
    src.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2200 + Math.random() * 1800;
    bp.Q.value = 0.8;
    const g = c.createGain();
    const t = c.currentTime;
    g.gain.setValueAtTime(0, t);
    // A few crunchy bursts
    for (let i = 0; i < 4; i++) {
      const s = t + i * 0.16 + Math.random() * 0.06;
      g.gain.linearRampToValueAtTime(vol * (0.5 + Math.random() * 0.5), s + 0.03);
      g.gain.linearRampToValueAtTime(0.02, s + 0.13);
    }
    g.gain.linearRampToValueAtTime(0, t + 0.85);
    const p = c.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    src.connect(bp).connect(g).connect(p).connect(this.master);
    src.start(t);
    src.stop(t + 0.9);
  }

  /** A distant coyote howl. */
  howl(pan = 0, vol = 0.12): void {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sine';
    const base = 520 + Math.random() * 120;
    o.frequency.setValueAtTime(base * 0.7, t);
    o.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.5);
    o.frequency.setValueAtTime(base * 1.35, t + 1.0);
    o.frequency.exponentialRampToValueAtTime(base * 0.8, t + 1.8);
    const vib = c.createOscillator();
    vib.frequency.value = 5.5;
    const vg = c.createGain();
    vg.gain.value = 9;
    vib.connect(vg).connect(o.frequency);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.35);
    g.gain.setValueAtTime(vol, t + 1.2);
    g.gain.linearRampToValueAtTime(0, t + 1.9);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    const p = c.createStereoPanner();
    p.pan.value = pan;
    o.connect(g).connect(lp).connect(p).connect(this.master);
    o.start(t);
    vib.start(t);
    o.stop(t + 2);
    vib.stop(t + 2);
  }

  /** Bright little chime for success. */
  chime(): void {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const t = c.currentTime;
    [660, 880, 1320].forEach((f, i) => {
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      const g = c.createGain();
      const s = t + i * 0.09;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.18, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.6);
      o.connect(g).connect(this.master!);
      o.start(s);
      o.stop(s + 0.65);
    });
  }

  /** Soft tick when connecting a star. */
  twinkle(pitch = 1): void {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = 1200 * pitch;
    const g = c.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.4);
  }

  bark(): void {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const t = c.currentTime;
    for (let i = 0; i < 2; i++) {
      const s = t + i * 0.16;
      const o = c.createOscillator();
      o.type = 'square';
      o.frequency.setValueAtTime(700, s);
      o.frequency.exponentialRampToValueAtTime(300, s + 0.08);
      const g = c.createGain();
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.06, s + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.1);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      o.connect(lp).connect(g).connect(this.master);
      o.start(s);
      o.stop(s + 0.12);
    }
  }

  /** Looping ambience: 'night' (crickets + wind), 'day' (birds), 'creek' (water). */
  loop(name: 'night' | 'day' | 'creek', vol = 0.5): void {
    const c = this.ctx;
    if (!c || !this.master || this.loops.has(name)) return;
    const out = c.createGain();
    out.gain.setValueAtTime(0, c.currentTime);
    out.gain.linearRampToValueAtTime(vol, c.currentTime + 1.5);
    out.connect(this.master);
    const nodes: AudioScheduledSourceNode[] = [];
    let timer = 0;

    if (name === 'night' || name === 'creek') {
      const src = c.createBufferSource();
      src.buffer = this.noiseBuffer(3);
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = name === 'creek' ? 'bandpass' : 'lowpass';
      f.frequency.value = name === 'creek' ? 900 : 380;
      f.Q.value = name === 'creek' ? 0.6 : 0.5;
      const g = c.createGain();
      g.gain.value = name === 'creek' ? 0.5 : 0.18;
      src.connect(f).connect(g).connect(out);
      src.start();
      nodes.push(src);
    }
    if (name === 'night') {
      const chirp = () => {
        if (this.muted) return;
        const t = c.currentTime;
        const o = c.createOscillator();
        o.frequency.value = 4200 + Math.random() * 300;
        const g = c.createGain();
        g.gain.value = 0;
        for (let i = 0; i < 3; i++) {
          g.gain.setValueAtTime(0.025, t + i * 0.07);
          g.gain.setValueAtTime(0, t + i * 0.07 + 0.035);
        }
        const p = c.createStereoPanner();
        p.pan.value = Math.random() * 2 - 1;
        o.connect(g).connect(p).connect(out);
        o.start(t);
        o.stop(t + 0.25);
      };
      timer = window.setInterval(chirp, 700);
    }
    if (name === 'day') {
      const bird = () => {
        if (this.muted || Math.random() < 0.4) return;
        const t = c.currentTime;
        const o = c.createOscillator();
        o.type = 'sine';
        const f = 2400 + Math.random() * 1400;
        const g = c.createGain();
        g.gain.value = 0;
        const n = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) {
          const s = t + i * 0.13;
          o.frequency.setValueAtTime(f, s);
          o.frequency.exponentialRampToValueAtTime(f * 1.4, s + 0.08);
          g.gain.setValueAtTime(0.03, s);
          g.gain.linearRampToValueAtTime(0, s + 0.09);
        }
        const p = c.createStereoPanner();
        p.pan.value = Math.random() * 2 - 1;
        o.connect(g).connect(p).connect(out);
        o.start(t);
        o.stop(t + n * 0.13 + 0.1);
      };
      timer = window.setInterval(bird, 1800);
    }
    this.loops.set(name, {
      stop: () => {
        clearInterval(timer);
        const t = c.currentTime;
        out.gain.cancelScheduledValues(t);
        out.gain.setValueAtTime(out.gain.value, t);
        out.gain.linearRampToValueAtTime(0, t + 0.8);
        setTimeout(() => {
          nodes.forEach((n) => n.stop());
          out.disconnect();
        }, 900);
      },
    });
  }

  stopLoop(name: string): void {
    this.loops.get(name)?.stop();
    this.loops.delete(name);
  }

  stopAll(): void {
    [...this.loops.keys()].forEach((k) => this.stopLoop(k));
  }
}

export const Sfx = new SfxImpl();
