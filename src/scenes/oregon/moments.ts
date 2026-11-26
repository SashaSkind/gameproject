import Phaser from 'phaser';
import { InputManager } from '../../systems/InputManager';
import { Sfx } from '../../systems/Sfx';
import { Overlay } from '../../ui/Overlay';

/**
 * The little adventure at each Oregon stop: a small pixel picture (160x90, drawn every frame) and a few steps.
 * hold = hold E / Space (or press and hold the button), tap = press E n times, find = click the thing in the
 * picture, next = a beat. Every adventure can be skipped, and the TEMP QA skip finishes it.
 * The pictures and instructions are game-written; the stop captions come from content.ts.
 */

export interface MomentStep {
  act: 'hold' | 'tap' | 'find' | 'next';
  say: string;
  n?: number;
}
export interface MomentSpec {
  pic: string;
  steps: MomentStep[];
}

interface State {
  step: number;
  /** progress through the current step, 0..1 */
  p: number;
  /** ms since the current step started */
  ts: number;
  /** ms since the adventure opened */
  t: number;
  found: Array<{ x: number; y: number }>;
  flash: number;
  done: boolean;
}

const PW = 160;
const PH = 90;
const HOLD_MS = 1700;

type Painter = (c: CanvasRenderingContext2D, s: State, d: Drawer) => void;

/** Small drawing helpers shared by the painters. */
class Drawer {
  constructor(private scene: Phaser.Scene) {}
  rect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string): void {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  disc(c: CanvasRenderingContext2D, x: number, y: number, r: number, col: string): void {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  /** A character sprite (16x24) with its feet at (x, y). */
  who(c: CanvasRenderingContext2D, prefix: 'elsie' | 'him', x: number, y: number, s: State, moving = true, dir: 'side' | 'down' | 'up' = 'side', flip = false): void {
    const f = moving ? `${prefix}-${dir}-w${Math.floor(s.t / 140) % 4}` : `${prefix}-${dir}-0`;
    const key = this.scene.textures.exists(f) ? f : `${prefix}-down-0`;
    if (!this.scene.textures.exists(key)) return;
    const img = this.scene.textures.get(key).getSourceImage() as CanvasImageSource;
    c.save();
    c.translate(Math.round(x), Math.round(y - 24));
    if (flip) c.scale(-1, 1);
    c.drawImage(img, -8, 0, 16, 24);
    c.restore();
  }
  img(c: CanvasRenderingContext2D, key: string, x: number, y: number, w: number, h: number, angle = 0): void {
    if (!this.scene.textures.exists(key)) return;
    const img = this.scene.textures.get(key).getSourceImage() as CanvasImageSource;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.drawImage(img, -w / 2, -h / 2, w, h);
    c.restore();
  }
  sky(c: CanvasRenderingContext2D, top: string, bottom: string): void {
    const g = c.createLinearGradient(0, 0, 0, PH);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    c.fillStyle = g;
    c.fillRect(0, 0, PW, PH);
  }
  /** A falling-water curtain between x0 and x1. */
  water(c: CanvasRenderingContext2D, x0: number, x1: number, y0: number, y1: number, s: State, alpha = 0.85): void {
    c.globalAlpha = alpha;
    this.rect(c, x0, y0, x1 - x0, y1 - y0, '#cfe8f2');
    for (let x = x0; x < x1; x += 2) {
      const off = (s.t / 6 + x * 7) % 12;
      for (let y = y0 + off - 12; y < y1; y += 12) this.rect(c, x, Math.max(y0, y), 1, 5, '#ffffff');
    }
    c.globalAlpha = 1;
  }
  rain(c: CanvasRenderingContext2D, s: State, amount = 90): void {
    c.fillStyle = 'rgba(40,50,70,0.25)';
    c.fillRect(0, 0, PW, PH);
    c.fillStyle = '#b8c8e0';
    for (let i = 0; i < amount; i++) {
      const x = (i * 37 + s.t * 0.05) % PW;
      const y = (i * 53 + s.t * 0.3) % PH;
      c.fillRect(Math.round(x), Math.round(y), 1, 4);
    }
  }
}

const ease = (p: number) => Math.max(0, Math.min(1, p));

/** Where the things to find are, per picture and step (picture coordinates). */
const TARGETS: Record<string, (step: number) => Array<{ x: number; y: number; r: number }>> = {
  bridge: (step) => (step === 1 ? [{ x: 92, y: 60, r: 12 }] : []),
  camp: () => [{ x: 128, y: 74, r: 7 }],
  smith: (step) => (step === 3 ? [{ x: 112, y: 76, r: 10 }] : []),
  tidepool: () => [
    { x: 28, y: 66, r: 7 },
    { x: 84, y: 76, r: 7 },
    { x: 136, y: 62, r: 7 },
  ],
};

const PAINTERS: Record<string, Painter> = {
  // ---- Montenegro trip moments ----
  // ---- Florida trip moments ----
  murals: (c, s, d) => {
    d.sky(c, '#7ab8e8', '#cfe6f6');
    d.rect(c, 0, 62, PW, 28, '#9a9a96');
    const cols = ['#e05a8a', '#f2c84a', '#3ab8c8', '#8a5ad8', '#5aa66b', '#f08a3a'];
    for (let i = 0; i < 6; i++) {
      const x = i * 27;
      d.rect(c, x, 22, 26, 40, '#d8d2c4');
      const k = Math.min(1, Math.max(0, s.p * 6 - i));
      if (k > 0) {
        c.globalAlpha = k;
        d.rect(c, x + 2, 26, 22, 32, cols[i]);
        d.disc(c, x + 13, 40, 7, cols[(i + 2) % 6]);
        d.rect(c, x + 6, 50, 14, 4, cols[(i + 4) % 6]);
        c.globalAlpha = 1;
      }
    }
    d.who(c, 'elsie', 30 + s.p * 100, 80, s, s.p < 1);
  },
  concert: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#0a0a18');
    for (let i = 0; i < 6; i++) {
      c.fillStyle = `rgba(${[255, 120, 200][i % 3]}, ${[80, 140, 255][(i + 1) % 3]}, 255, ${0.12 + 0.1 * Math.sin(s.t / 200 + i)})`;
      c.beginPath();
      c.moveTo(80, 18);
      c.lineTo(10 + i * 28, 90);
      c.lineTo(24 + i * 28, 90);
      c.fill();
    }
    d.rect(c, 50, 14, 60, 8, '#2a2a3a');
    d.disc(c, 80, 30, 4, '#e8e8e8');
    for (let i = 0; i < 40; i++) d.disc(c, (i * 13) % PW, 70 + ((i * 7) % 18) - (s.p > 0 && i % 3 === 0 ? Math.abs(Math.sin(s.t / 150 + i)) * 3 : 0), 3, '#1a1a2a');
    if (s.p > 0) for (let i = 0; i < 12; i++) d.disc(c, (i * 29 + 7) % PW, 64 + (i % 4) * 5, 1, '#fff6a0');
  },
  // ---- Yosemite trip moments ----
  valley: (c, s, d) => {
    d.sky(c, '#8fc0e8', '#d8ecf8');
    c.fillStyle = '#b8b4a8';
    c.beginPath();
    c.moveTo(0, 70);
    c.lineTo(0, 14);
    c.lineTo(34, 18);
    c.lineTo(44, 70);
    c.fill();
    c.beginPath();
    c.moveTo(108, 70);
    c.lineTo(122, 34);
    c.quadraticCurveTo(134, 22, 146, 36);
    c.lineTo(146, 70);
    c.fill();
    d.rect(c, 0, 58, PW, 32, '#3f6a3a');
    for (let x = 0; x < PW; x += 9) d.disc(c, x + 4, 60, 6, '#2f5a32');
    c.globalAlpha = 1 - s.p * 0.9;
    d.rect(c, 0, 0, PW, PH, '#ffffff');
    c.globalAlpha = 1;
  },
  cliff: (c, s, d) => {
    d.sky(c, '#9fc8ec', '#e0eef8');
    d.rect(c, 0, 40, PW, 50, '#4a6a3a');
    d.rect(c, 60, 50, 100, 40, '#c8c4b8');
    d.rect(c, 96, 50, 4, 40, '#2a2a2a');
    for (let i = 0; i < 4; i++) d.rect(c, 70 + i * 20, 46, 2, 8, '#5a5a5a');
    d.rect(c, 70, 46, 62, 1, '#5a5a5a');
    d.who(c, 'elsie', 50 + s.p * 40, 76, s, s.p < 1);
  },
  raft: (c, s, d) => {
    d.sky(c, '#9fd0f0', '#d8eef8');
    d.rect(c, 0, 18, PW, 34, '#3f6a3a');
    for (let x = 0; x < PW; x += 14) d.disc(c, x + 7, 20 + (x % 3) * 3, 9, '#4f7a42');
    d.rect(c, 0, 52, PW, 38, '#2f8a8a');
    for (let i = 0; i < 14; i++) d.rect(c, (i * 31 + s.t / 12) % (PW + 20) - 10, 56 + (i % 4) * 8, 10, 1, '#cfeeee');
    const rx = s.step === 0 ? 20 + s.p * 100 : 120;
    d.rect(c, rx - 18, 60, 36, 10, '#e05a3a');
    d.rect(c, rx - 16, 61, 32, 2, '#f08a6a');
    d.disc(c, rx - 8, 58, 4, '#f2c84a');
    d.disc(c, rx + 6, 58, 4, '#e8e8e8');
    if (s.step >= 1) {
      const k = Math.min(1, s.ts / 700);
      d.disc(c, 96, 66 - Math.sin(k * Math.PI) * 14, 4, '#3b2a20');
      if (k >= 1) for (let i = 0; i < 6; i++) d.disc(c, 90 + i * 2.5, 64 - ((s.t / 60 + i * 7) % 8), 1, '#ffffff');
    }
  },
  zipline: (c, s, d) => {
    d.sky(c, '#f8b880', '#f6dcc0');
    d.rect(c, 0, 50, PW, 40, '#3f5a36');
    d.rect(c, 50, 54, 60, 36, '#2a3e26');
    // the bridge's white arches far down in the canyon
    d.rect(c, 20, 66, 120, 3, '#e8e4da');
    for (let i = 0; i < 4; i++) d.disc(c, 35 + i * 30, 76, 12, '#e8e4da'), d.disc(c, 35 + i * 30, 78, 10, '#2a3e26');
    c.strokeStyle = '#2b2118';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(4, 14);
    c.lineTo(156, 44);
    c.stroke();
    const x = 8 + s.p * 140;
    const y = 15 + (x - 4) * (30 / 152);
    d.rect(c, x - 1, y, 2, 6, '#2b2118');
    d.who(c, 'elsie', x, y + 30, s, false, 'down');
  },
  bluecave: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#1d2430');
    d.disc(c, 80, 96, 80, '#2a3444');
    d.disc(c, 80, 100, 66, '#0a2a5a');
    const glow = 0.6 + Math.sin(s.t / 300) * 0.1;
    c.globalAlpha = glow;
    d.rect(c, 20, 66, 120, 24, '#2f8ae8');
    d.rect(c, 30, 70, 100, 6, '#7fc8ff');
    c.globalAlpha = 1;
    const bx = 150 - s.p * 90;
    d.rect(c, bx - 16, 70, 32, 6, '#f4f2ec');
    d.rect(c, bx - 10, 66, 14, 4, '#e8e8e8');
    d.disc(c, bx - 4, 64, 3, '#5e3a26');
    d.disc(c, bx + 4, 64, 3, '#3b2a20');
  },
  cablecar: (c, s, d) => {
    const night = s.step >= 1;
    d.sky(c, night ? '#1a2040' : '#f6a070', night ? '#3a3a6a' : '#f8d8a0');
    d.rect(c, 0, 60, PW, 30, night ? '#1a2a40' : '#3a6a9a');
    c.fillStyle = night ? '#1d2a22' : '#4a6a3a';
    c.beginPath();
    c.moveTo(0, 60);
    c.lineTo(70, 18);
    c.lineTo(160, 10);
    c.lineTo(160, 60);
    c.fill();
    c.strokeStyle = '#2b2118';
    c.beginPath();
    c.moveTo(10, 66);
    c.lineTo(150, 14);
    c.stroke();
    const k = s.step === 0 ? s.p : 1;
    const x = 10 + k * 140;
    const y = 66 - k * 52;
    d.rect(c, x - 1, y, 2, 4, '#2b2118');
    d.rect(c, x - 6, y + 4, 12, 9, '#e05a3a');
    d.rect(c, x - 5, y + 6, 10, 3, '#bfe0f0');
    if (night) for (let i = 0; i < 26; i++) d.rect(c, (i * 37) % 150 + 4, 62 + ((i * 13) % 22), 1, 1, '#ffd88a');
  },
  bridge: (c, s, d) => {
    if (s.step === 0) {
      d.sky(c, '#8fc8ec', '#d8eef8');
      d.rect(c, 0, 52, PW, 38, '#3d7fa6');
      for (let i = 0; i < 10; i++) d.rect(c, (i * 23 + s.t / 40) % PW, 64 + (i % 3) * 7, 8, 1, '#8fcbe8');
      d.rect(c, 0, 40, PW, 6, '#9a9a92');
      for (let x = 10; x < PW; x += 30) d.rect(c, x, 46, 4, 20, '#7a7a72');
      d.img(c, 'truck', 10 + s.p * 140, 38, 26, 14, Math.PI / 2);
    } else {
      d.rect(c, 0, 0, PW, PH, '#2a2026');
      for (let i = 0; i < 9; i++) {
        const x = 10 + i * 17;
        d.rect(c, x, 0, 6, 10 + (i % 4) * 6, '#8a7060');
        d.rect(c, x + 2, PH - 14 - (i % 3) * 6, 4, 14 + (i % 3) * 6, '#9a8070');
      }
      // the biggest formation
      d.rect(c, 84, 38, 16, 40, '#c8a888');
      d.rect(c, 88, 30, 8, 10, '#d8b898');
      d.disc(c, 30, 20, 18, 'rgba(255,220,160,0.15)');
    }
  },
  falls: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#2f5a34');
    for (let i = 0; i < 20; i++) d.disc(c, (i * 31) % PW, (i * 17) % 50, 6, '#3f7a44');
    d.water(c, 60, 140, 0, 64, s);
    d.rect(c, 0, 60, PW, 30, '#5a9ab8');
    for (let i = 0; i < 12; i++) d.rect(c, (i * 19 + s.t / 30) % PW, 66 + (i % 4) * 5, 6, 1, '#cfe8f2');
    const x = 20 + s.p * 70;
    d.who(c, 'elsie', x, 74, s, s.p > 0 && s.p < 1);
    c.fillStyle = 'rgba(90,154,184,0.7)';
    c.fillRect(x - 8, 66, 16, 8);
  },
  camp: (c, s, d) => {
    d.sky(c, '#f8c890', '#bde0f0');
    d.rect(c, 0, 34, PW, 12, '#5a8ab0');
    d.rect(c, 0, 46, PW, 44, '#6a9a4a');
    d.rect(c, 20, 50, 30, 16, '#c8b090');
    d.rect(c, 26, 44, 18, 8, '#c8b090');
    d.rect(c, 60, 60, 8, 6, '#3a6ea8');
    d.rect(c, 72, 60, 8, 6, '#3a6ea8');
    // him crouched (lower), watching
    d.who(c, 'him', 110, 80, s, false, 'side', false);
    // the tiny chipmunk, half behind a rock
    d.disc(c, 132, 76, 5, '#8a8a82');
    const hop = Math.sin(s.t / 160) > 0.7 ? 1 : 0;
    d.rect(c, 125, 71 - hop, 5, 4, '#a0704a');
    d.rect(c, 124, 72 - hop, 1, 3, '#2a2020');
    if (s.found.length) d.disc(c, 128, 70, 1, '#ff6688');
  },
  crater: (c, s, d) => {
    d.sky(c, '#7ab8e8', '#cfe8f8');
    d.rect(c, 0, 26, PW, 64, '#1d4fa0');
    d.rect(c, 0, 26, PW, 6, '#6a6a62');
    d.rect(c, 96, 30, 30, 8, '#4a6a3a');
    d.rect(c, 104, 26, 14, 6, '#5a7a4a');
    d.rect(c, 0, 70, 60, 20, '#8a8478');
    const y = s.step === 0 ? 70 + s.p * 14 : 84 - ease(s.p) * 14;
    d.who(c, 'him', 40, y, s, s.step === 1, 'side', true);
    if (y > 74) {
      c.fillStyle = 'rgba(29,79,160,0.85)';
      c.fillRect(30, 76, 20, 14);
    }
    d.who(c, 'elsie', 14, 72, s, false, 'side', false);
  },
  sunset: (c, s, d) => {
    d.sky(c, '#f87a4a', '#ffd38a');
    d.disc(c, 80, 54, 14, '#ffe8a0');
    d.rect(c, 0, 52, PW, 38, '#3a5a8a');
    for (let i = 0; i < 8; i++) d.rect(c, 50 + i * 8, 58 + i * 3, 20 - i * 2, 1, '#ffd38a');
    d.who(c, 'elsie', 70, 86, s, false, 'down');
    d.who(c, 'him', 88, 86, s, false, 'down');
  },
  table: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#e8d8b8');
    d.rect(c, 10, 40, 140, 44, '#8a6440');
    const plates = 3;
    for (let i = 0; i < plates; i++) {
      d.disc(c, 40 + i * 40, 60, 12, '#f4f2ec');
      if (s.p * plates <= i) {
        d.disc(c, 40 + i * 40, 60, 7, i === 0 ? '#e8c84a' : i === 1 ? '#c8a060' : '#a8603a');
      }
    }
  },
  pool: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#2a5a34');
    for (let i = 0; i < 16; i++) d.disc(c, (i * 37) % PW, (i * 13) % 22, 9, '#3f7a44');
    d.rect(c, 10, 24, 140, 56, '#2ac0c8');
    d.rect(c, 10, 24, 140, 4, '#8ae0e8');
    const x = 20 + s.p * 120;
    d.disc(c, x, 50, 5, '#e8b898');
    d.rect(c, x - 3, 45, 6, 3, '#4a3020');
    for (let k = 1; k < 4; k++) d.rect(c, x - 6 - k * 6, 50 + (k % 2), 4, 1, '#ffffff');
    d.who(c, 'elsie', 150, 88, s, false, 'side', true);
  },
  smith: (c, s, d) => {
    const raining = s.step >= 2;
    d.sky(c, raining ? '#6a7080' : '#8fc8ec', raining ? '#9aa0a8' : '#f0e0c0');
    // Monkey Face-ish red rock
    c.fillStyle = '#a8603a';
    c.beginPath();
    c.moveTo(40, PH);
    c.lineTo(80, 10);
    c.lineTo(96, 14);
    c.lineTo(130, PH);
    c.fill();
    d.rect(c, 84, 20, 6, 4, '#5a3020');
    d.rect(c, 0, 72, PW, 18, '#c8a868');
    if (s.step <= 1) {
      const p = s.step === 0 ? s.p : 1 - s.p;
      d.who(c, 'elsie', 50 + p * 30, 84 - p * 62, s, s.p > 0 && s.p < 1);
      d.who(c, 'him', 42 + p * 30, 86 - p * 62, s, s.p > 0 && s.p < 1);
    } else {
      // at the bottom, in the dry grass
      d.who(c, 'elsie', 40, 86, s, s.step === 5 && s.p > 0, 'side', s.step === 5);
      d.who(c, 'him', 54, 86, s, s.step === 5 && s.p > 0, 'side', s.step === 5);
      if (s.step >= 3) {
        // the snake: half hidden at first, then slithering off to the right
        const away = s.step === 4 ? Math.min(1, s.ts / 2200) * 70 : s.step === 5 ? 80 : 0;
        if (away < 70) {
          for (let i = 0; i < 9; i++) d.rect(c, 104 + away + i * 2, 76 + Math.sin(i / 1.5 + s.t / 120) * 2, 3, 3, i % 3 ? '#a88452' : '#5a4228');
          if (s.step === 4) d.rect(c, 102 + away, 72 + (Math.floor(s.t / 60) % 2), 2, 4, '#e8d8a0');
        }
        for (let i = 0; i < 26; i++) d.rect(c, 96 + (i * 7) % 40, 70 + (i * 5) % 14, 1, 6, i % 2 ? '#b08e50' : '#d8bc7c');
      }
      if (raining) d.rain(c, s);
    }
  },
  behind: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#4a4a44');
    d.rect(c, 0, 0, PW, 20, '#3a5a34');
    d.rect(c, 0, 70, PW, 20, '#5a5a52');
    const x = 10 + s.p * 140;
    d.who(c, 'elsie', x, 74, s, s.p > 0 && s.p < 1);
    d.who(c, 'him', x - 14, 74, s, s.p > 0 && s.p < 1);
    d.water(c, 40, 120, 0, 80, s, 0.6);
  },
  gorge: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#3a6a3e');
    for (let i = 0; i < 14; i++) d.disc(c, (i * 29) % PW, 8 + (i * 11) % 30, 10, '#2f5a34');
    d.rect(c, 0, 56, PW, 8, '#8a8070');
    d.rect(c, 0, 70, PW, 20, '#3d7fa6');
    d.water(c, 120, 140, 30, 72, s, 0.8);
    const scroll = s.p * 40;
    for (let i = 0; i < 6; i++) d.rect(c, ((i * 37 - scroll) % PW + PW) % PW, 52, 3, 4, '#6a6050');
    d.who(c, 'elsie', 60, 60, s, s.p > 0 && s.p < 1);
    d.who(c, 'him', 46, 60, s, s.p > 0 && s.p < 1);
  },
  tunnel: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#3a3a38');
    d.rect(c, 0, 0, PW, 22, '#2f5a34');
    // the tunnel cut through the rock, behind the falls
    d.rect(c, 20, 40, 120, 34, '#1a1a1a');
    d.rect(c, 20, 74, 120, 4, '#6a6050');
    const x = 24 + s.p * 112;
    d.who(c, 'elsie', x, 74, s, s.p > 0 && s.p < 1);
    d.who(c, 'him', x - 12, 74, s, s.p > 0 && s.p < 1);
    d.water(c, 60, 104, 0, PH, s, 0.55);
    if (s.step === 1) {
      for (let i = 0; i < 10; i++) d.rect(c, (i * 31 + s.t / 8) % PW, (i * 17 + s.t / 5) % PH, 2, 2, ['#ffd34d', '#e0684b', '#5aa66b', '#8fd3ff'][i % 4]);
    }
  },
  tall: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#3a5a3a');
    d.rect(c, 40, 0, 80, PH, '#5a5a52');
    d.water(c, 70, 90, 0, 70, s);
    d.rect(c, 50, 40, 60, 4, '#d8d0c0');
    d.rect(c, 0, 72, PW, 18, '#7a7a72');
    d.who(c, 'elsie', 70, 88, s, false, 'down');
    d.who(c, 'him', 88, 88, s, false, 'down');
  },
  broder: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#f2e6d0');
    d.rect(c, 0, 30, PW, 60, '#a8804f');
    const items = ['#e8c84a', '#c8904a', '#f2e080', '#c8304a'];
    items.forEach((col, i) => {
      const x = 24 + i * 38;
      d.disc(c, x, 58, 13, i === 0 ? '#2a2a2a' : '#f4f2ec');
      if (s.p * items.length <= i) {
        if (i === 1) for (let k = 0; k < 3; k++) d.disc(c, x - 5 + k * 5, 58, 4, col);
        else d.disc(c, x, 58, i === 0 ? 9 : 6, col);
      }
    });
  },
  beach: (c, s, d) => {
    d.sky(c, '#a8c8e0', '#e0e8f0');
    d.rect(c, 0, 40, PW, 20, '#5a8aa8');
    for (let i = 0; i < 8; i++) d.rect(c, (i * 23 + s.t / 50) % PW, 56, 10, 1, '#ffffff');
    d.rect(c, 0, 58, PW, 32, '#d8c8a0');
    c.fillStyle = '#4a4440';
    c.beginPath();
    c.moveTo(20, 58);
    c.lineTo(36, 18);
    c.lineTo(52, 58);
    c.fill();
    d.rect(c, 130, 30, 30, 34, '#5a5450');
    d.rect(c, 138, 44, 14, 20, '#1a1a1a');
    d.water(c, 150, 156, 30, 62, s, 0.7);
    const x = 60 + s.p * 76;
    d.who(c, 'elsie', x, 80, s, s.p > 0 && s.p < 1);
    d.who(c, 'him', x - 14, 82, s, s.p > 0 && s.p < 1);
  },
  fogdune: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#d8d4cc');
    c.fillStyle = '#e0c890';
    c.beginPath();
    c.moveTo(0, PH);
    c.lineTo(110, 24);
    c.lineTo(PW, 40);
    c.lineTo(PW, PH);
    c.fill();
    const x = 20 + s.p * 86;
    d.who(c, 'elsie', x, 86 - s.p * 60, s, s.p > 0 && s.p < 1);
    d.who(c, 'him', x - 12, 88 - s.p * 58, s, s.p > 0 && s.p < 1);
    c.fillStyle = 'rgba(240,242,246,0.55)';
    c.fillRect(0, 0, PW, PH);
  },
  tidepool: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#5a5450');
    for (let i = 0; i < 18; i++) d.disc(c, (i * 41) % PW, 50 + (i * 13) % 40, 9, '#6a6460');
    [[28, 66], [84, 76], [136, 62], [56, 52], [110, 80]].forEach(([x, y]) => d.disc(c, x, y, 11, '#3a6a7a'));
    const stars = TARGETS.tidepool(0);
    stars.forEach((st, i) => {
      const col = ['#e07040', '#c050a0', '#f0a040'][i];
      for (let a = 0; a < 5; a++) {
        const ang = (a / 5) * Math.PI * 2 + i;
        d.rect(c, st.x + Math.cos(ang) * 3 - 1, st.y + Math.sin(ang) * 3 - 1, 2, 2, col);
      }
      d.rect(c, st.x - 1, st.y - 1, 2, 2, col);
    });
    d.rect(c, 0, 0, PW, 30, '#8ab0c8');
    for (let i = 0; i < 8; i++) d.rect(c, (i * 23 + s.t / 40) % PW, 26, 12, 2, '#ffffff');
  },
  atv: (c, s, d) => {
    d.sky(c, '#a8d0f0', '#f0e8d0');
    const off = s.p * 200;
    c.fillStyle = '#e8c88a';
    c.beginPath();
    c.moveTo(0, PH);
    for (let x = 0; x <= PW; x += 4) c.lineTo(x, 60 + Math.sin((x + off) / 18) * 8);
    c.lineTo(PW, PH);
    c.fill();
    const y = 54 + Math.sin((70 + off) / 18) * 8;
    d.rect(c, 62, y - 6, 18, 6, '#c8302a');
    d.disc(c, 64, y + 1, 3, '#222222');
    d.disc(c, 78, y + 1, 3, '#222222');
    d.who(c, 'elsie', 72, y - 4, s, false, 'side');
    for (let i = 0; i < 4; i++) d.disc(c, 56 - i * 5, y + 2 - i, 2 + i, 'rgba(232,200,138,0.7)');
  },
  oatmeal: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#2a2a2e');
    d.rect(c, 10, 6, 140, 40, '#7ab0d0');
    d.rect(c, 10, 30, 140, 16, '#3d6a8a');
    c.fillStyle = '#4a3a2a';
    c.beginPath();
    c.moveTo(110, 46);
    c.lineTo(126, 20);
    c.lineTo(140, 46);
    c.fill();
    d.disc(c, 80, 70, 18, '#f4f2ec');
    const left = 1 - s.p;
    if (left > 0) {
      d.disc(c, 80, 68, 14 * left + 2, '#d8c098');
      if (left > 0.3) {
        d.disc(c, 74, 64, 3, '#f2e6a6');
        d.disc(c, 86, 66, 3, '#f2e6a6');
        d.disc(c, 80, 72, 2, '#3a4a8a');
        d.disc(c, 84, 62, 2, '#3a4a8a');
      }
    }
  },
  redwood: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#2f4a2a');
    for (let i = 0; i < 6; i++) d.rect(c, i * 30, 0, 14, PH, '#6a3a2a');
    d.rect(c, 0, 50, PW, 16, '#8a4a30');
    d.rect(c, 0, 50, PW, 3, '#a85a3a');
    d.rect(c, 0, 66, PW, 24, '#4a3a28');
    const crouch = s.step === 0 ? s.p : 1;
    const x = 40 + crouch * 30;
    d.who(c, 'elsie', x, 88, s, s.step === 0 && s.p > 0 && s.p < 1, crouch >= 1 ? 'down' : 'side');
    if (crouch >= 1) d.rect(c, x - 8, 66, 16, 4, '#4a3a28');
  },
  tilted: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#2f4a2a');
    c.save();
    c.translate(PW / 2, PH / 2);
    c.rotate(-0.22);
    c.translate(-PW / 2, -PH / 2);
    d.rect(c, 10, 10, 140, 70, '#c8a878');
    d.rect(c, 10, 70, 140, 10, '#8a6440');
    d.rect(c, 30, 24, 20, 16, '#8fb3c9');
    d.rect(c, 110, 24, 20, 16, '#8fb3c9');
    c.restore();
    const x = 20 + s.p * 120;
    c.save();
    c.translate(x, 70);
    c.rotate(0.22 * Math.sin(s.t / 300));
    c.translate(-x, -70);
    d.who(c, 'elsie', x, 74, s, s.p > 0 && s.p < 1);
    c.restore();
  },
  dinner: (c, s, d) => {
    d.rect(c, 0, 0, PW, PH, '#3a2a3a');
    d.rect(c, 0, 0, PW, 30, '#ffd38a');
    d.rect(c, 10, 40, 140, 44, '#6a4a33');
    for (let i = 0; i < 3; i++) {
      d.disc(c, 40 + i * 40, 60, 12, '#f4f2ec');
      if (s.p * 3 <= i) d.disc(c, 40 + i * 40, 60, 7, ['#a8603a', '#5aa66b', '#e8c84a'][i]);
    }
  },
};

/** Water sounds for these pictures. */
const WATERY = new Set(['falls', 'behind', 'gorge', 'tunnel', 'tall', 'beach', 'pool', 'crater']);

export class MomentRunner {
  private closeFn: (() => void) | null = null;
  constructor(private scene: Phaser.Scene) {}

  get open(): boolean {
    return !!this.closeFn;
  }

  /** Finish the open adventure right away (TEMP QA skip). */
  finish(): void {
    this.closeFn?.();
  }

  run(opts: { title: string; caption: string; spec: MomentSpec; special?: boolean; labels: { skip: string; done: string; next: string } }): Promise<void> {
    const d = new Drawer(this.scene);
    const paint = PAINTERS[opts.spec.pic] ?? PAINTERS.table;
    const steps = opts.spec.steps;
    const s: State = { step: 0, p: 0, ts: 0, t: 0, found: [], flash: 0, done: false };
    InputManager.enabled = false;
    if (WATERY.has(opts.spec.pic)) Sfx.loop('creek', 0.3);

    return new Promise((resolve) => {
      const back = document.createElement('div');
      back.className = 'modal-backdrop';
      const card = document.createElement('div');
      card.className = 'card';
      card.style.maxWidth = '600px';
      card.style.width = 'min(600px, 100%)';
      const h = document.createElement('h2');
      h.textContent = opts.title;
      const cap = document.createElement('p');
      cap.textContent = opts.caption;
      cap.style.fontSize = '15px';
      cap.style.margin = '4px 0 8px';
      const canvas = document.createElement('canvas');
      canvas.width = PW;
      canvas.height = PH;
      canvas.style.cssText = 'width:100%;aspect-ratio:16/9;image-rendering:pixelated;border:3px solid #2b2118;border-radius:10px;display:block;cursor:pointer;touch-action:none;';
      const say = document.createElement('p');
      say.style.cssText = 'font-weight:700;margin:8px 0 6px;min-height:1.4em;';
      const bar = document.createElement('div');
      bar.style.cssText = 'height:8px;border:2px solid #2b2118;border-radius:6px;overflow:hidden;background:#f4ead6;';
      const fill = document.createElement('div');
      fill.style.cssText = 'height:100%;width:0;background:#5aa66b;';
      bar.appendChild(fill);
      const row = document.createElement('div');
      row.className = 'row';
      row.style.justifyContent = 'space-between';
      row.style.alignItems = 'center';
      const skip = document.createElement('button');
      skip.type = 'button';
      skip.textContent = opts.labels.skip;
      skip.style.cssText = 'background:none;border:0;text-decoration:underline;cursor:pointer;opacity:.6;font:inherit;font-size:14px;';
      const act = document.createElement('button');
      act.type = 'button';
      act.className = 'btn';
      row.append(skip, act);
      card.append(h, cap, canvas, say, bar, row);
      back.appendChild(card);
      Overlay.root.appendChild(back);
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;

      let held = false;
      let taps = 0;
      let raf = 0;
      let last = performance.now();
      let advancing = false;

      const cur = () => steps[Math.min(s.step, steps.length - 1)];
      const label = () => {
        if (s.done) return opts.labels.done;
        const st = cur();
        if (st.act === 'hold') return 'Hold';
        if (st.act === 'tap') return st.n && st.n > 1 ? `Tap (${taps}/${st.n})` : 'Go!';
        if (st.act === 'find') return 'Show me';
        return opts.labels.next;
      };
      const enterStep = () => {
        s.p = 0;
        s.ts = 0;
        s.found = [];
        taps = 0;
        advancing = false;
        const st = cur();
        say.textContent = st.say;
        act.textContent = label();
        // Smith Rock: rain from the third beat on, then the rattle and hiss
        if (opts.spec.pic === 'smith') {
          if (s.step === 2) Sfx.rain(0.3);
          if (s.step === 4) {
            Sfx.rattle(0.3);
            setTimeout(() => Sfx.hiss(0.18), 700);
          }
        }
      };
      const nextStep = () => {
        if (advancing) return;
        advancing = true;
        setTimeout(() => {
          if (!this.closeFn) return;
          s.step++;
          if (s.step >= steps.length) {
            s.done = true;
            s.p = 1;
            say.textContent = opts.special ? '★ ' + steps[steps.length - 1].say : '';
            act.textContent = label();
            Sfx.chime();
            if (opts.special) {
              Overlay.confetti(70);
              Sfx.twinkle(1.3);
            }
            return;
          }
          enterStep();
        }, 260);
      };
      const tap = () => {
        if (s.done) {
          close();
          return;
        }
        const st = cur();
        if (st.act === 'next') {
          nextStep();
          return;
        }
        if (st.act === 'find') {
          // "Show me": counts as found, so nobody gets stuck
          Sfx.pop();
          nextStep();
          return;
        }
        if (st.act === 'tap') {
          const n = st.n ?? 1;
          taps = Math.min(n, taps + 1);
          s.p = taps / n;
          act.textContent = label();
          Sfx.step(0.12);
          if (n === 1 || /selfie|photo/i.test(st.say)) s.flash = 220;
          if (taps >= n) nextStep();
        }
      };
      const onKey = (e: KeyboardEvent) => {
        if (!['KeyE', 'Space', 'Enter'].includes(e.code)) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'keydown') {
          if (e.repeat) return;
          if (!s.done && cur().act === 'hold') held = true;
          else tap();
        } else held = false;
      };
      const onCanvas = (e: PointerEvent) => {
        if (s.done) return;
        const st = cur();
        if (st.act !== 'find') {
          if (st.act === 'hold') held = true;
          else tap();
          return;
        }
        const r = canvas.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * PW;
        const y = ((e.clientY - r.top) / r.height) * PH;
        const targets = (TARGETS[opts.spec.pic]?.(s.step) ?? []).filter((t) => !s.found.some((f) => f.x === t.x && f.y === t.y));
        const hit = targets.find((t) => Math.hypot(t.x - x, t.y - y) <= t.r + 3);
        if (hit) {
          s.found.push({ x: hit.x, y: hit.y });
          Sfx.chime();
          const need = st.n ?? 1;
          s.p = s.found.length / need;
          if (s.found.length >= need) nextStep();
        } else Sfx.step(0.05);
      };
      const release = () => {
        held = false;
      };
      act.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!s.done && cur().act === 'hold') held = true;
        else tap();
      });
      act.addEventListener('pointerup', release);
      act.addEventListener('pointerleave', release);
      canvas.addEventListener('pointerdown', onCanvas);
      canvas.addEventListener('pointerup', release);
      skip.addEventListener('click', () => close());
      window.addEventListener('keydown', onKey, true);
      window.addEventListener('keyup', onKey, true);

      const frame = (now: number) => {
        const dt = Math.min(50, now - last);
        last = now;
        s.t += dt;
        s.ts += dt;
        if (!s.done && cur().act === 'hold' && held && !advancing) {
          s.p = Math.min(1, s.p + dt / HOLD_MS);
          if (s.p >= 1) nextStep();
        }
        fill.style.width = `${Math.round((s.done ? 1 : (s.step + s.p) / steps.length) * 100)}%`;
        ctx.clearRect(0, 0, PW, PH);
        paint(ctx, s, d);
        // found marks
        for (const f of s.found) {
          ctx.strokeStyle = '#ffd34d';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(f.x, f.y, 8, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (s.flash > 0) {
          ctx.fillStyle = `rgba(255,255,255,${s.flash / 220})`;
          ctx.fillRect(0, 0, PW, PH);
          s.flash -= dt;
        }
        raf = requestAnimationFrame(frame);
      };
      const close = () => {
        if (!this.closeFn) return;
        this.closeFn = null;
        cancelAnimationFrame(raf);
        window.removeEventListener('keydown', onKey, true);
        window.removeEventListener('keyup', onKey, true);
        Sfx.stopLoop('rain');
        Sfx.stopLoop('creek');
        back.remove();
        InputManager.clearInteract();
        InputManager.enabled = true;
        resolve();
      };
      this.closeFn = close;
      enterStep();
      raf = requestAnimationFrame(frame);
    });
  }
}
