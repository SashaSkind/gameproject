import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { InputManager } from '../systems/InputManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { showPhotos } from '../systems/Photos';
import { Overlay } from '../ui/Overlay';
import { MomentRunner } from './oregon/moments';
import { InventoryManager } from '../systems/InventoryManager';

/**
 * Boise, part 2: the indoor range, paper targets only.
 *
 * A round is 10 shots at a paper bullseye. Rings score 10 (middle) down to 1 (outer ring); a miss is 0.
 * Each target hangs at a different distance (farther = smaller), slides along its wire, and only stays up a few
 * seconds. The crosshair drifts a little, so steady aim matters. Story mode needs `rangePassScore` to move on
 * (it usually takes a couple of tries); compete mode (`scene.start('Range', { mode: 'compete' })`) just keeps
 * score. Every round can be saved to a local leaderboard (localStorage `elsie-hunt-range-v1`).
 */

type Mode = 'story' | 'compete';

interface Shot {
  /** paper size multiplier: 1 = near, smaller = farther */
  dist: number;
  /** sideways swing of the carrier, as a fraction of the screen width */
  swing: number;
  /** ms per full swing */
  period: number;
  /** ms the target stays up */
  up: number;
}

interface Entry {
  name: string;
  score: number;
  at: number;
}

const BOARD_KEY = 'elsie-hunt-range-v1';
const RINGS = 10;

/** The 10 shots of a round: getting farther and faster as it goes. */
function roundPlan(): Shot[] {
  const base: Shot[] = [
    { dist: 1, swing: 0, period: 3000, up: 4200 },
    { dist: 0.9, swing: 0.06, period: 3200, up: 4000 },
    { dist: 0.8, swing: 0.1, period: 3000, up: 3800 },
    { dist: 1, swing: 0.16, period: 2600, up: 3600 },
    { dist: 0.7, swing: 0.08, period: 2800, up: 3600 },
    { dist: 0.85, swing: 0.18, period: 2400, up: 3400 },
    { dist: 0.6, swing: 0.1, period: 2600, up: 3400 },
    { dist: 0.75, swing: 0.2, period: 2200, up: 3200 },
    { dist: 0.55, swing: 0.14, period: 2400, up: 3200 },
    { dist: 0.65, swing: 0.22, period: 2000, up: 3000 },
  ];
  return base.map((s) => ({ ...s, swing: s.swing * Phaser.Math.FloatBetween(0.85, 1.15), period: s.period * Phaser.Math.FloatBetween(0.9, 1.1) }));
}

function loadBoard(): Entry[] {
  try {
    const raw = localStorage.getItem(BOARD_KEY);
    const v = raw ? (JSON.parse(raw) as { scores?: Entry[] }) : null;
    return Array.isArray(v?.scores) ? v!.scores.filter((e) => typeof e.name === 'string' && typeof e.score === 'number') : [];
  } catch {
    return [];
  }
}

function saveBoard(scores: Entry[]): void {
  try {
    localStorage.setItem(BOARD_KEY, JSON.stringify({ scores: scores.slice(-200) }));
  } catch {
    /* ignore */
  }
}

function fill(t: string, v: Record<string, string | number>): string {
  return t.replace(/\{(\w+)\}/g, (_m, k: string) => String(v[k] ?? ''));
}

export class RangeScene extends Phaser.Scene {
  private mode: Mode = 'story';
  private ready = false;
  private done = false;
  private plan: Shot[] = [];
  private shotIdx = 0;
  private score = 0;
  private shotScores: number[] = [];
  private target!: Phaser.GameObjects.Container;
  private paper!: Phaser.GameObjects.Graphics;
  private wire!: Phaser.GameObjects.Graphics;
  private crosshair!: Phaser.GameObjects.Graphics;
  /** ring radius of the current target, in screen pixels */
  private R = 60;
  private baseR = 60;
  private centerX = 0;
  private centerY = 0;
  private live = false;
  private liveUntil = 0;
  private liveSince = 0;
  private swayT = 0;
  private aim = { x: 0, y: 0 };
  private modal: HTMLElement | null = null;
  private attempts = 0;
  /** On a touchscreen you can't see the crosshair before tapping, so it drifts less. */
  private touchAim = false;

  constructor() {
    super('Range');
  }

  create(data: { mode?: Mode } = {}): void {
    this.mode = data.mode === 'compete' ? 'compete' : 'story';
    this.ready = false;
    this.done = false;
    this.live = false;
    this.attempts = 0;
    this.modal = null;
    this.cameras.main.setBackgroundColor('#3a3430');
    InputManager.touchSuppressed = true;
    InputManager.setTouchVisible(false);
    this.events.once('shutdown', () => {
      InputManager.touchSuppressed = false;
      InputManager.setTouchVisible(true);
      this.closeModal();
      Overlay.setObjective(null);
    });
    this.drawRange();

    this.wire = this.add.graphics().setDepth(4);
    this.target = this.add.container(0, 0).setDepth(5);
    this.paper = this.add.graphics();
    this.target.add(this.paper);
    this.target.setVisible(false);
    this.crosshair = this.add.graphics().setDepth(20);

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.aim.x = p.x;
      this.aim.y = p.y;
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.touchAim = p.wasTouch;
      this.aim.x = p.x;
      this.aim.y = p.y;
      this.fire();
    });
    this.input.setDefaultCursor('none');
    this.events.once('shutdown', () => this.input.setDefaultCursor('default'));
    this.aim = { x: this.scale.width / 2, y: this.scale.height * 0.6 };
    this.cameras.main.fadeIn(600, 0, 0, 0);
    void this.intro();
  }

  // ---------- the room ----------

  private drawRange(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    // bigger paper on narrow (phone) screens
    this.baseR = Math.max(34, Math.min(w * 0.2, h * 0.13));
    const g = this.add.graphics().setDepth(0);
    // back wall, baffles on the ceiling, lane dividers in perspective, the floor
    g.fillStyle(0x4a443e).fillRect(0, 0, w, h);
    g.fillStyle(0x5c544a).fillRect(0, h * 0.12, w, h * 0.5);
    for (let i = 0; i < 6; i++) {
      const y = h * 0.02 + i * h * 0.018;
      g.fillStyle(i % 2 ? 0x2e2a26 : 0x38332e).fillRect(0, y, w, h * 0.012);
    }
    g.fillStyle(0x6b6258).fillRect(0, h * 0.62, w, h * 0.38);
    g.fillStyle(0x5a5248);
    for (let i = -4; i <= 4; i++) {
      const x0 = w / 2 + i * w * 0.07;
      const x1 = w / 2 + i * w * 0.26;
      g.beginPath();
      g.moveTo(x0 - 2, h * 0.62);
      g.lineTo(x0 + 2, h * 0.62);
      g.lineTo(x1 + 8, h);
      g.lineTo(x1 - 8, h);
      g.closePath();
      g.fillPath();
    }
    // lights
    for (let x = w * 0.15; x < w; x += w * 0.23) {
      g.fillStyle(0xfff3c8, 0.9).fillRect(x - 22, h * 0.12, 44, 5);
      g.fillStyle(0xfff3c8, 0.08).fillTriangle(x - 22, h * 0.13, x + 22, h * 0.13, x, h * 0.6);
    }
    // the carrier wire
    g.fillStyle(0x222222).fillRect(0, h * 0.13, w, 3);
    // the shooting bench in front
    g.fillStyle(0x3a2e24).fillRect(0, h - 64, w, 64);
    g.fillStyle(0x5a4636).fillRect(0, h - 64, w, 8);
    g.fillStyle(0x2a221c).fillRect(0, h - 56, w, 3);
    // her pink ear protection and his rifle case on the bench (confirmed details)
    const ex = w * 0.14;
    const ey = h - 36;
    g.fillStyle(0xe887b6).fillCircle(ex - 14, ey, 9).fillCircle(ex + 14, ey, 9);
    g.lineStyle(4, 0xc86a98).beginPath().arc(ex, ey, 14, Math.PI, 0).strokePath();
    g.fillStyle(0x2a2a2a).fillRoundedRect(w * 0.72, h - 50, w * 0.2, 22, 6);
    g.fillStyle(0x444444).fillRect(w * 0.72 + 8, h - 44, w * 0.2 - 16, 3);
    this.add.text(12, h - 22, 'Boise · indoor range', { fontFamily: 'Nunito', fontSize: '13px', color: '#c9b79a' }).setDepth(1);
  }

  /** The paper target: rings 1 (outer) to 10 (middle). Drawn at ring radius R. */
  private drawPaper(R: number): void {
    const p = this.paper;
    p.clear();
    const pw = R * 2.5;
    const ph = R * 3;
    p.fillStyle(0x000000, 0.25).fillRect(-pw / 2 + 4, -R * 1.4 + 4, pw, ph);
    p.fillStyle(0xf4efe2).fillRect(-pw / 2, -R * 1.4, pw, ph);
    p.lineStyle(1, 0xc9c0ac).strokeRect(-pw / 2, -R * 1.4, pw, ph);
    for (let k = 1; k <= RINGS; k++) {
      const r = (R * (RINGS + 1 - k)) / RINGS;
      const dark = k >= 7;
      p.fillStyle(dark ? 0x1e1e1e : 0xf4efe2).fillCircle(0, 0, r);
      p.lineStyle(1, dark ? 0xf4efe2 : 0x1e1e1e, 0.9).strokeCircle(0, 0, r);
    }
    p.fillStyle(0xd8402e).fillCircle(0, 0, Math.max(1.5, R / 22));
    // clips holding the paper
    p.fillStyle(0x777777).fillRect(-pw / 2 + 6, -R * 1.4 - 4, 10, 8).fillRect(pw / 2 - 16, -R * 1.4 - 4, 10, 8);
  }

  // ---------- flow ----------

  private async intro(): Promise<void> {
    const b = CONTENT.boise;
    const text = this.mode === 'compete' ? `${b.rangeCompeteIntro} ${b.rangeIntro}` : `${b.rangeIntro} ${fill(b.rangePassText, { pass: b.rangePassScore })}`;
    await Overlay.card({ title: this.mode === 'compete' ? 'The range: compete' : 'The range', text, button: 'Ready' });
    this.startRound();
  }

  private startRound(): void {
    this.closeModal();
    this.attempts++;
    this.plan = roundPlan();
    this.shotIdx = 0;
    this.score = 0;
    this.shotScores = [];
    this.done = false;
    this.ready = true;
    this.target.removeAll(true);
    this.paper = this.add.graphics();
    this.target.add(this.paper);
    this.updateHud();
    this.time.delayedCall(500, () => this.raiseTarget());
  }

  private updateHud(): void {
    const b = CONTENT.boise;
    const shots = b.rangeShots;
    const pass = this.mode === 'story' ? ` · pass ${b.rangePassScore}` : '';
    Overlay.setObjective(`Shot ${Math.min(this.shotIdx + 1, shots)} / ${shots} · score ${this.score}${pass}`);
  }

  /** Bring up the next target: a fresh paper at its distance, sliding along the wire. */
  private raiseTarget(): void {
    if (this.done || this.shotIdx >= this.plan.length) return;
    const s = this.plan[this.shotIdx];
    const w = this.scale.width;
    const h = this.scale.height;
    this.R = this.baseR * s.dist;
    // clear old holes, keep only the paper graphic
    this.target.removeAll(true);
    this.paper = this.add.graphics();
    this.target.add(this.paper);
    this.drawPaper(this.R);
    // ring numbers to the right of the middle, so the scoring is readable
    for (let k = 1; k <= (this.R >= 44 ? 8 : 0); k++) {
      const r = (this.R * (RINGS + 1 - k)) / RINGS;
      const rIn = (this.R * (RINGS - k)) / RINGS;
      const t = this.add
        .text((r + rIn) / 2, 0, String(k), { fontFamily: 'Nunito', fontSize: `${Math.max(8, Math.round(this.R / 9))}px`, color: k >= 7 ? '#f4efe2' : '#1e1e1e' })
        .setOrigin(0.5);
      this.target.add(t);
    }
    // farther targets hang higher up the lane
    this.centerY = h * 0.3 + (h * 0.18) * s.dist;
    this.centerX = w / 2 + Phaser.Math.FloatBetween(-0.12, 0.12) * w;
    this.swayT = Math.random() * s.period;
    this.target.setPosition(this.centerX, this.centerY).setVisible(true).setScale(1, 0).setAlpha(1);
    this.tweens.add({ targets: this.target, scaleY: 1, duration: 220, ease: 'Back.easeOut' });
    Sfx.knock();
    this.live = true;
    this.liveSince = this.time.now;
    this.liveUntil = this.time.now + s.up;
  }

  /** Where the crosshair actually points: the aim plus a slow drift (steady hands score more). */
  private crosshairPos(): { x: number; y: number } {
    const t = this.time.now;
    const a = this.baseR * (this.touchAim ? 0.05 : 0.11);
    return {
      x: this.aim.x + Math.sin(t / 370) * a + Math.sin(t / 157 + 1.3) * a * 0.45,
      y: this.aim.y + Math.cos(t / 430) * a * 0.8 + Math.sin(t / 199 + 0.4) * a * 0.4,
    };
  }

  /** Ring score for a point on screen against the current target. */
  scoreAt(x: number, y: number): number {
    const d = Math.hypot(x - this.target.x, y - this.target.y);
    if (d >= this.R) return 0;
    return Math.min(RINGS, RINGS - Math.floor((d / this.R) * RINGS));
  }

  private fire(): void {
    if (!this.ready || this.done || this.modal || Overlay.isOpen()) return;
    if (!this.live) return;
    // a little grace after the target flips up so a double-click doesn't waste a shot
    if (this.time.now - this.liveSince < 150) return;
    const c = this.crosshairPos();
    this.resolveShot(c.x, c.y);
  }

  private resolveShot(x: number, y: number | null): void {
    this.live = false;
    const pts = y === null ? 0 : this.scoreAt(x, y);
    this.score += pts;
    this.shotScores.push(pts);
    if (y !== null) {
      Sfx.pop();
      this.cameras.main.shake(70, 0.002);
      // a hole in the paper (or in the backstop if it missed)
      const lx = x - this.target.x;
      const ly = y - this.target.y;
      const onPaper = Math.abs(lx) < this.R * 1.25 && ly > -this.R * 1.4 && ly < this.R * 1.6;
      if (onPaper) this.target.add(this.add.circle(lx, ly, Math.max(2, this.R / 16), 0x2b2118).setStrokeStyle(1, 0x8a7a60));
      else this.add.circle(x, y, 3, 0x1b1714).setDepth(3);
    }
    const label = y === null ? CONTENT.boise.rangeTooSlow : pts ? `+${pts}` : 'miss';
    const color = pts >= 9 ? '#ffd34d' : pts >= 6 ? '#ffffff' : pts > 0 ? '#e8d8c0' : '#e86a5a';
    const tx = this.add
      .text(y === null ? this.target.x : x, (y ?? this.target.y) - 18, label, { fontFamily: 'Pixelify Sans', fontSize: `${pts === 10 ? 30 : 24}px`, color, stroke: '#1b1714', strokeThickness: 5 })
      .setOrigin(0.5)
      .setDepth(30);
    this.tweens.add({ targets: tx, y: tx.y - 34, alpha: 0, duration: 1000, delay: 250, onComplete: () => tx.destroy() });
    if (pts === 10) Sfx.chime();
    this.shotIdx++;
    this.updateHud();
    // the paper slides back down, then the next one comes up
    this.time.delayedCall(800, () => {
      this.tweens.add({ targets: this.target, scaleY: 0, duration: 160 });
      this.time.delayedCall(260, () => {
        if (this.shotIdx >= this.plan.length) void this.endRound();
        else this.raiseTarget();
      });
    });
  }

  // ---------- end of a round, the leaderboard ----------

  private async endRound(): Promise<void> {
    this.done = true;
    this.live = false;
    this.target.setVisible(false);
    this.wire.clear();
    const b = CONTENT.boise;
    const passed = this.score >= b.rangePassScore;
    Overlay.setObjective(this.mode === 'story' ? `Final score ${this.score} (pass ${b.rangePassScore})` : `Final score ${this.score}`);
    if (this.mode === 'story' && passed) {
      Sfx.chime();
      Overlay.confetti(50);
    }
    const result = await this.resultCard(passed);
    if (result === 'again') this.startRound();
    else if (result === 'continue') void this.storyEnding();
    else WorldManager.go(this, 'Backyard', { from: 'boise' }, 900);
  }

  /** Score card: save the score under a name, show the board, then play again / continue. */
  private resultCard(passed: boolean): Promise<'again' | 'continue' | 'yard'> {
    const b = CONTENT.boise;
    return new Promise((resolve) => {
      const back = document.createElement('div');
      back.className = 'modal-backdrop range-modal';
      const card = document.createElement('div');
      card.className = 'card range-card';
      back.appendChild(card);
      Overlay.root.appendChild(back);
      this.modal = back;
      this.resolveModal = resolve;

      const h2 = document.createElement('h2');
      h2.textContent = `${this.score} points`;
      card.appendChild(h2);
      const shots = document.createElement('div');
      shots.className = 'range-shots';
      this.shotScores.forEach((s) => {
        const c = document.createElement('span');
        c.textContent = String(s);
        c.className = s >= 9 ? 'gold' : s === 0 ? 'zero' : '';
        shots.appendChild(c);
      });
      card.appendChild(shots);
      const verdict = document.createElement('p');
      if (this.mode === 'story') verdict.textContent = passed ? fill(b.rangePassed, { score: this.score }) : fill(b.rangeFail, { score: this.score, pass: b.rangePassScore });
      else verdict.textContent = 'Who shot it? Save it to the board.';
      card.appendChild(verdict);

      // save under a name
      const saveRow = document.createElement('div');
      saveRow.className = 'range-names';
      const names = [CONTENT.playerName, CONTENT.companionName];
      const input = document.createElement('input');
      input.type = 'text';
      input.placeholder = 'Other name';
      input.maxLength = 16;
      let saved = false;
      const boardEl = document.createElement('div');
      boardEl.className = 'range-board';
      const save = (name: string) => {
        const n = name.trim().slice(0, 16);
        if (!n || saved) return;
        saved = true;
        const all = loadBoard();
        all.push({ name: n, score: this.score, at: Date.now() });
        saveBoard(all);
        saveRow.innerHTML = '';
        const ok = document.createElement('p');
        ok.className = 'range-saved';
        ok.textContent = `Saved for ${n}.`;
        saveRow.appendChild(ok);
        this.renderBoard(boardEl, n, this.score);
      };
      for (const n of names) {
        const btn = document.createElement('button');
        btn.className = 'btn small secondary';
        btn.textContent = n;
        btn.addEventListener('click', () => save(n));
        saveRow.appendChild(btn);
      }
      const form = document.createElement('form');
      form.className = 'range-other';
      const ok = document.createElement('button');
      ok.className = 'btn small secondary';
      ok.type = 'submit';
      ok.textContent = 'Save';
      form.append(input, ok);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        save(input.value);
      });
      saveRow.appendChild(form);
      card.appendChild(saveRow);
      card.appendChild(boardEl);
      this.renderBoard(boardEl, null, null);

      const row = document.createElement('div');
      row.className = 'row';
      const mk = (label: string, cls: string, v: 'again' | 'continue' | 'yard') => {
        const btn = document.createElement('button');
        btn.className = cls;
        btn.textContent = label;
        btn.addEventListener('click', () => {
          this.closeModal();
          resolve(v);
        });
        row.appendChild(btn);
      };
      if (this.mode === 'story') {
        if (passed) {
          mk('Shoot again', 'btn secondary', 'again');
          mk('Burgers!', 'btn', 'continue');
        } else {
          mk('Try again', 'btn', 'again');
        }
      } else {
        mk('Back to the yard', 'btn secondary', 'yard');
        mk('Play again', 'btn', 'again');
      }
      card.appendChild(row);
    });
  }

  private resolveModal: ((v: 'again' | 'continue' | 'yard') => void) | null = null;

  /** Best score per person, then the top scores. */
  private renderBoard(el: HTMLElement, highlightName: string | null, highlightScore: number | null): void {
    const all = loadBoard();
    el.innerHTML = '';
    if (!all.length) return;
    const h3 = document.createElement('h3');
    h3.textContent = CONTENT.boise.rangeBoardTitle;
    el.appendChild(h3);
    const best = new Map<string, Entry>();
    for (const e of all) {
      const k = e.name.toLowerCase();
      const cur = best.get(k);
      if (!cur || e.score > cur.score) best.set(k, e);
    }
    const leaders = [...best.values()].sort((a, b) => b.score - a.score);
    const lead = document.createElement('p');
    lead.className = 'range-lead';
    lead.textContent = leaders.map((e, i) => `${i === 0 ? '🏆 ' : ''}${e.name} ${e.score}`).join('  ·  ');
    el.appendChild(lead);
    const top = [...all].sort((a, b) => b.score - a.score || a.at - b.at).slice(0, 5);
    const ol = document.createElement('ol');
    let marked = false;
    for (const e of top) {
      const li = document.createElement('li');
      li.textContent = `${e.name}: ${e.score}`;
      if (!marked && highlightName && e.name === highlightName.trim().slice(0, 16) && e.score === highlightScore) {
        li.className = 'me';
        marked = true;
      }
      ol.appendChild(li);
    }
    el.appendChild(ol);
  }

  private closeModal(): void {
    this.modal?.remove();
    this.modal = null;
  }

  private async storyEnding(): Promise<void> {
    this.done = true;
    Overlay.setObjective(null);
    Overlay.toast(CONTENT.boise.rangeDone, 2500);
    await new Promise((r) => this.time.delayedCall(900, r));
    await showPhotos('boise:range');
    await Overlay.card({ title: 'Burgers!', text: CONTENT.boise.burgers, button: 'Yum' });
    await showPhotos('boise:burgers');
    InventoryManager.add('lightning-bolt');
    await Overlay.card({ title: 'Boise', text: CONTENT.boise.endCard, button: CONTENT.boise.tripTitle });
    // a bit more from the trip
    this.moments = new MomentRunner(this);
    for (const m of CONTENT.boise.trip) {
      await this.moments.run({ title: m.title, caption: m.caption, spec: m.spec, labels: { skip: 'skip', done: 'Next', next: 'Next' } });
      await showPhotos(m.photos);
    }
    this.moments = null;
    WorldManager.go(this, 'Backyard', { from: 'boise' }, 900);
  }

  private moments: MomentRunner | null = null;

  /** TEMP QA skip: story mode passes the round and continues; compete mode goes back to the yard. */
  qaSkip(): void {
    if (this.moments?.open) {
      this.moments.finish();
      return;
    }
    if (!this.ready || WorldManager.busy) return;
    if (this.modal) {
      const r = this.resolveModal;
      this.closeModal();
      r?.(this.mode === 'story' ? 'continue' : 'yard');
      return;
    }
    this.done = true;
    this.live = false;
    this.target.setVisible(false);
    this.wire.clear();
    if (this.mode === 'story') {
      this.score = Math.max(this.score, CONTENT.boise.rangePassScore);
      void this.storyEnding();
    } else WorldManager.go(this, 'Backyard', { from: 'boise' }, 600);
  }

  update(_t: number, dt: number): void {
    // crosshair
    const c = this.crosshairPos();
    const g = this.crosshair;
    g.clear();
    if (!this.modal && this.ready && !this.done) {
      g.lineStyle(2, 0xff5040, 0.95);
      g.strokeCircle(c.x, c.y, 11);
      g.lineBetween(c.x - 18, c.y, c.x - 5, c.y).lineBetween(c.x + 5, c.y, c.x + 18, c.y);
      g.lineBetween(c.x, c.y - 18, c.x, c.y - 5).lineBetween(c.x, c.y + 5, c.x, c.y + 18);
      g.fillStyle(0xff5040).fillCircle(c.x, c.y, 1.5);
    }
    if (!this.ready || this.done) return;
    // the target slides along the wire
    const s = this.plan[Math.min(this.shotIdx, this.plan.length - 1)];
    if (this.target.visible && s) {
      this.swayT += dt;
      this.target.x = this.centerX + Math.sin((this.swayT / s.period) * Math.PI * 2) * s.swing * this.scale.width;
      this.target.y = this.centerY;
      const w = this.wire;
      w.clear();
      w.lineStyle(2, 0x222222).lineBetween(this.target.x, this.scale.height * 0.13, this.target.x, this.target.y - this.R * 1.4);
    }
    if (this.live && this.time.now > this.liveUntil) this.resolveShot(this.target.x, null);
  }
}
