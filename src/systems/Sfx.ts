/** Tiny procedural sound effects (Web Audio), so the game needs no audio files. */
class SfxImpl {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private loops = new Map<string, { stop: () => void }>();
  muted = false;
  private musicTimer = 0;
  private musicGain: GainNode | null = null;

  /** Must be called from a user gesture (the title screen button). */
  unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.7;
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

  /** A soft footstep on dirt. */
  step(vol = 0.05): void {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer(0.08);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 700 + Math.random() * 300;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
  }

  /** One lub-dub of a heartbeat. */
  heartbeat(vol = 0.18): void {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const t = c.currentTime;
    [0, 0.22].forEach((d, i) => {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(i ? 52 : 60, t + d);
      o.frequency.exponentialRampToValueAtTime(32, t + d + 0.12);
      const g = c.createGain();
      g.gain.setValueAtTime(0, t + d);
      g.gain.linearRampToValueAtTime(vol * (i ? 0.7 : 1), t + d + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.16);
      o.connect(g).connect(this.master!);
      o.start(t + d);
      o.stop(t + d + 0.2);
    });
  }

  /** A cartoon yell (the first time into the trees). */
  scream(): void {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(380, t);
    o.frequency.linearRampToValueAtTime(720, t + 0.25);
    o.frequency.linearRampToValueAtTime(640, t + 1.1);
    const vib = c.createOscillator();
    vib.frequency.value = 9;
    const vg = c.createGain();
    vg.gain.value = 25;
    vib.connect(vg).connect(o.frequency);
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1200;
    f.Q.value = 1.2;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.05);
    g.gain.setValueAtTime(0.12, t + 0.9);
    g.gain.linearRampToValueAtTime(0, t + 1.2);
    o.connect(f).connect(g).connect(this.master);
    o.start(t);
    vib.start(t);
    o.stop(t + 1.25);
    vib.stop(t + 1.25);
  }

  /** Thunder: a crack then a long rumble. */
  thunder(): void {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer(3);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(2400, t);
    f.frequency.exponentialRampToValueAtTime(120, t + 2.5);
    const g = c.createGain();
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 2.8);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 3);
  }

  /** A paper-target hit. */
  pop(): void {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer(0.12);
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 900;
    const g = c.createGain();
    g.gain.setValueAtTime(0.4, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
  }

  /** Two knocks on a door. */
  knock(): void {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const t = c.currentTime;
    for (let i = 0; i < 3; i++) {
      const s = t + i * 0.18;
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(180, s);
      o.frequency.exponentialRampToValueAtTime(70, s + 0.08);
      const g = c.createGain();
      g.gain.setValueAtTime(0.35, s);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.12);
      o.connect(g).connect(this.master);
      o.start(s);
      o.stop(s + 0.14);
    }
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

  /** A rattlesnake's rattle: fast clicks of filtered noise. */
  rattle(vol = 0.3): void {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const buf = this.noiseBuffer(1.4);
    if (!buf) return;
    const src = c.createBufferSource();
    src.buffer = buf;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3500;
    const g = c.createGain();
    const t = c.currentTime;
    g.gain.setValueAtTime(0, t);
    for (let i = 0; i < 40; i++) {
      const s = t + i * 0.032;
      g.gain.setValueAtTime(vol, s);
      g.gain.linearRampToValueAtTime(0.01, s + 0.022);
    }
    g.gain.linearRampToValueAtTime(0, t + 1.35);
    src.connect(hp).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 1.4);
  }

  /** A long hiss. */
  hiss(vol = 0.18): void {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const buf = this.noiseBuffer(1.1);
    if (!buf) return;
    const src = c.createBufferSource();
    src.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 5200;
    bp.Q.value = 1.2;
    const g = c.createGain();
    const t = c.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.15);
    g.gain.linearRampToValueAtTime(0, t + 1.05);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 1.1);
  }

  /** Heavy rain (a loop called 'rain'; stop it with stopLoop('rain') or stopAll()). */
  rain(vol = 0.35): void {
    const c = this.ctx;
    if (!c || !this.master || this.loops.has('rain')) return;
    const out = c.createGain();
    out.gain.setValueAtTime(0, c.currentTime);
    out.gain.linearRampToValueAtTime(vol, c.currentTime + 1.2);
    out.connect(this.master);
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer(3);
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 2600;
    src.connect(f).connect(out);
    src.start();
    this.loops.set('rain', {
      stop: () => {
        const t = c.currentTime;
        out.gain.cancelScheduledValues(t);
        out.gain.setValueAtTime(out.gain.value, t);
        out.gain.linearRampToValueAtTime(0, t + 0.8);
        setTimeout(() => {
          src.stop();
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
    this.stopMusic();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.7, this.ctx.currentTime, 0.05);
  }

  /** One music-box note. */
  private note(freq: number, at: number, vol: number, out: AudioNode, dur = 1.6): void {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq;
    const o2 = c.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = freq * 3;
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
    const g2 = c.createGain();
    g2.gain.value = 0.18;
    o.connect(g);
    o2.connect(g2).connect(g);
    g.connect(out);
    o.start(at);
    o2.start(at);
    o.stop(at + dur + 0.05);
    o2.stop(at + dur + 0.05);
  }

  /**
   * Gentle original music-box tune. 'day' for the yard, 'night' for slow soft chords.
   */
  music(kind: 'day' | 'night' | 'end'): void {
    if (kind === 'end') kind = 'day';
    const c = this.ctx;
    if (!c || !this.master) return;
    this.stopMusic();
    const out = c.createGain();
    out.gain.value = kind === 'night' ? 0.5 : 0.55;
    out.connect(this.master);
    this.musicGain = out;
    const hz = (semi: number) => 261.63 * Math.pow(2, semi / 12);
    // C major pentatonic melody over I - vi - IV - V
    const chords = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]];
    const melody = [
      [12, 16, 19, 16, 14, 12, 9, 12],
      [9, 12, 16, 14, 12, 9, 7, 9],
      [5, 9, 12, 14, 12, 9, 7, 5],
      [7, 11, 14, 12, 11, 7, 4, 7],
    ];
    const beat = kind === 'night' ? 0.9 : 0.42;
    let bar = 0;
    let next = c.currentTime + 0.1;
    const schedule = () => {
      if (!this.ctx) return;
      while (next < this.ctx.currentTime + 1.5) {
        const ch = chords[bar % 4];
        if (kind === 'night') {
          ch.forEach((s, i) => this.note(hz(s - 12), next + i * 0.04, 0.035, out, 3.2));
          this.note(hz(melody[bar % 4][0]), next + beat * 2, 0.025, out, 2.5);
          next += beat * 4;
        } else {
          this.note(hz(ch[0] - 12), next, 0.05, out, 1.8);
          melody[bar % 4].forEach((s, i) => {
            if (kind === 'day' && bar % 8 >= 4 && i % 2 === 1) return; // breathe every other phrase
            this.note(hz(s), next + i * beat, 0.04, out, 1.4);
          });
          next += beat * 8;
        }
        bar++;
      }
    };
    schedule();
    this.musicTimer = window.setInterval(schedule, 400);
  }

  stopMusic(): void {
    clearInterval(this.musicTimer);
    if (this.musicGain && this.ctx) {
      const g = this.musicGain;
      g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3);
      setTimeout(() => g.disconnect(), 1500);
    }
    this.musicGain = null;
  }
}

export const Sfx = new SfxImpl();
