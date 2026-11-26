import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { STARS } from '../data/stars';
import { altAz, bvToColor, galacticToEquatorial, julianDate, localSiderealDeg, moonPosition } from '../systems/astro';
import { Overlay } from '../ui/Overlay';
import { Sfx } from '../systems/Sfx';
import { InputManager } from '../systems/InputManager';

/**
 * Lying on the hay looking straight up. The sky is a zenith-centered stereographic projection
 * of real catalog stars for the configured place and time (north up, east left, like a sky map).
 */

interface SkyStar {
  hip: number;
  alt: number;
  az: number;
  mag: number;
  color: number;
  x: number;
  y: number;
  img?: Phaser.GameObjects.Image;
}

type Constellation = (typeof CONTENT.sky.constellations)[number];

export class SkyScene extends Phaser.Scene {
  private stars: SkyStar[] = [];
  private byHip = new Map<number, SkyStar>();
  private targetHips = new Set<number>();
  private selected: SkyStar | null = null;
  private drawn = new Set<string>();
  private done = new Set<string>();
  private lines!: Phaser.GameObjects.Graphics;
  private guide!: Phaser.GameObjects.Graphics;
  private ring!: Phaser.GameObjects.Image;
  private hover!: Phaser.GameObjects.Image;
  private panel!: HTMLElement;
  private labels: Phaser.GameObjects.Text[] = [];
  private finished = false;
  private busy = false;
  private hintsUsed = 0;
  private startedAt = 0;

  constructor() {
    super('Sky');
  }

  create(): void {
    this.stars = [];
    this.byHip.clear();
    this.targetHips.clear();
    this.drawn.clear();
    this.done.clear();
    this.labels = [];
    this.selected = null;
    this.finished = false;
    this.busy = false;
    this.hintsUsed = 0;
    this.startedAt = this.time.now;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.code === `Key${CONTENT.skip.key}`) void this.solveAll();
    };
    window.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    this.time.addEvent({ delay: 5000, loop: true, callback: () => this.updatePanel() });
    this.cameras.main.setBackgroundColor('#04060f');

    Overlay.setObjective(null);
    InputManager.touchSuppressed = true;
    InputManager.setTouchVisible(false);
    this.events.once('shutdown', () => {
      InputManager.touchSuppressed = false;
      InputManager.setTouchVisible(true);
    });
    this.computeSky();
    this.render();
    this.buildPanel();

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onClick(p.x, p.y));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onHover(p.x, p.y));
    this.scale.on('resize', this.relayout, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.relayout, this);
      this.panel?.remove();
    });

    this.cameras.main.fadeIn(1200, 0, 0, 0);
    Sfx.loop('night', 0.35);
    Sfx.music('night');
    void this.intro();
  }

  private async intro(): Promise<void> {
    this.busy = true;
    await Overlay.dialogue([CONTENT.meadow.intro, CONTENT.meadow.instructions]);
    this.busy = false;
  }

  private computeSky(): void {
    const sky = CONTENT.sky;
    const opt = sky.options[sky.active];
    const jd = julianDate(new Date(opt.utc));
    const lst = localSiderealDeg(jd, sky.location.lon);
    for (const c of sky.constellations) for (const h of Object.keys(c.stars)) this.targetHips.add(Number(h));
    for (const [hip, ra, dec, mag, bv] of STARS) {
      const { alt, az } = altAz(ra, dec, sky.location.lat, lst);
      if (alt < sky.treeLineAltitude - 4) continue;
      const s: SkyStar = { hip, alt, az, mag, color: bvToColor(bv), x: 0, y: 0 };
      this.stars.push(s);
      this.byHip.set(hip, s);
    }
  }

  /** Stereographic projection from the zenith; scale fits all constellation stars on screen. */
  private project(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w / 2;
    const cy = h / 2;
    const k = (alt: number) => Math.tan(((90 - alt) * Math.PI) / 360);
    // Fit: find the scale that keeps every target star inside the screen with a margin.
    let R = Infinity;
    for (const hip of this.targetHips) {
      const s = this.byHip.get(hip);
      if (!s) continue;
      const r = k(s.alt);
      const sx = Math.abs(Math.sin((s.az * Math.PI) / 180) * r);
      const sy = Math.abs(Math.cos((s.az * Math.PI) / 180) * r);
      if (sx > 0) R = Math.min(R, (w / 2 - 50) / sx);
      if (sy > 0) R = Math.min(R, (h / 2 - 50) / sy);
    }
    if (!isFinite(R)) R = Math.min(w, h) / 2;
    for (const s of this.stars) {
      const r = k(s.alt) * R;
      const a = (s.az * Math.PI) / 180;
      s.x = cx - Math.sin(a) * r;
      s.y = cy - Math.cos(a) * r;
    }
    this.horizonR = k(CONTENT.sky.treeLineAltitude) * R;
  }

  private horizonR = 300;
  private bubbleAnchors: Record<string, { x: number; y: number }> = {};
  private treeLine!: Phaser.GameObjects.Graphics;
  private extras: Phaser.GameObjects.GameObject[] = [];

  private render(): void {
    this.project();
    const w = this.scale.width;
    const h = this.scale.height;

    // smooth glow toward the horizon
    if (!this.textures.exists('skyglow')) {
      const tex = this.textures.createCanvas('skyglow', 512, 512)!;
      const ctx = tex.getContext();
      const grd = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
      grd.addColorStop(0, '#04060f');
      grd.addColorStop(0.6, '#070b1e');
      grd.addColorStop(0.92, '#0f1838');
      grd.addColorStop(1, '#141f45');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, 512, 512);
      tex.refresh();
    }
    const bg = this.add.image(w / 2, h / 2, 'skyglow').setDisplaySize(this.horizonR * 2.1, this.horizonR * 2.1).setDepth(0);
    this.extras.push(bg);

    // A bright moon (2024 option) washes out the Milky Way and the faintest stars.
    const moonUp = CONTENT.sky.options[CONTENT.sky.active].moon;
    this.drawMilkyWay(moonUp ? 0.3 : 1);

    for (const s of this.stars) {
      const size = Phaser.Math.Clamp(1.15 - s.mag * 0.2, 0.14, 1.4) * (this.targetHips.has(s.hip) ? 1.15 : 1);
      const img = this.add.image(s.x, s.y, 'star').setScale(size).setTint(s.color).setDepth(2);
      img.setAlpha(Phaser.Math.Clamp(1.15 - s.mag * 0.17, 0.22, 1) * (moonUp && s.mag > 4 && !this.targetHips.has(s.hip) ? 0.25 : 1));
      s.img = img;
      if (s.mag < 2.5 && Math.random() < 0.7) {
        this.tweens.add({ targets: img, alpha: img.alpha * 0.6, duration: Phaser.Math.Between(600, 1600), yoyo: true, repeat: -1, delay: Phaser.Math.Between(0, 1500) });
      }
    }

    // moon / comet for the 2024 option
    const opt = CONTENT.sky.options[CONTENT.sky.active];
    const jd = julianDate(new Date(opt.utc));
    const lst = localSiderealDeg(jd, CONTENT.sky.location.lon);
    if (opt.moon) {
      const m = moonPosition(jd);
      const { alt, az } = altAz(m.ra, m.dec, CONTENT.sky.location.lat, lst);
      if (alt > CONTENT.sky.treeLineAltitude) {
        const raw = this.projectOne(alt, az);
        // Keep it on screen in the same direction if the projection puts it past the edge.
        const cx = this.scale.width / 2;
        const cy = this.scale.height / 2;
        const k = Math.min(1, (cx - 40) / Math.max(1, Math.abs(raw.x - cx)), (cy - (raw.y > cy ? 230 : 40)) / Math.max(1, Math.abs(raw.y - cy)));
        const p = { x: cx + (raw.x - cx) * k, y: cy + (raw.y - cy) * k };
        const g = this.add.graphics().setDepth(3);
        const r = 14;
        const lit = 0xfff8e0;
        const dark = 0x2a3048;
        this.extras.push(this.add.image(p.x, p.y, 'glow').setScale(3.2).setAlpha(0.35).setTint(lit).setDepth(2.5));
        // Phase: in this north-up, east-left view an evening waxing moon is lit on the west (right) side.
        const litRight = m.waxing;
        g.fillStyle(lit).fillCircle(p.x, p.y, r);
        g.fillStyle(dark);
        g.slice(p.x, p.y, r, litRight ? Math.PI / 2 : -Math.PI / 2, litRight ? Math.PI * 1.5 : Math.PI / 2, false).fillPath();
        const term = Math.abs(2 * m.illum - 1) * r;
        g.fillStyle(m.illum > 0.5 ? lit : dark).fillEllipse(p.x, p.y, term * 2, r * 2);
        this.extras.push(g);
      }
    }
    if (opt.comet) {
      const { alt, az } = altAz(opt.comet.ra, opt.comet.dec, CONTENT.sky.location.lat, lst);
      // It sits low in the west: draw it just above the tree line if it would be hidden.
      const p = this.projectOne(Math.max(alt, CONTENT.sky.treeLineAltitude + 2), az);
      const g = this.add.graphics().setDepth(3);
      const ang = Math.atan2(p.y - this.scale.height / 2, p.x - this.scale.width / 2);
      for (let i = 0; i < 20; i++) g.fillStyle(0xd8f0ff, 0.25 * (1 - i / 20)).fillCircle(p.x - Math.cos(ang) * i * 3, p.y - Math.sin(ang) * i * 3, 3 + i * 0.4);
      g.fillStyle(0xffffff).fillCircle(p.x, p.y, 2.5);
      this.extras.push(g);
    }

    // tree line around the edge (the meadow is surrounded by forest)
    this.treeLine = this.add.graphics().setDepth(4);
    this.drawTreeLine();

    this.lines = this.add.graphics().setDepth(5);
    this.guide = this.add.graphics().setDepth(5);
    this.ring = this.add.image(0, 0, 'glow').setDepth(6).setVisible(false).setTint(0xffe59a).setScale(1.1);
    this.hover = this.add.image(0, 0, 'glow').setDepth(6).setVisible(false).setAlpha(0.5).setScale(0.8);
    this.tweens.add({ targets: this.ring, scale: 1.4, duration: 500, yoyo: true, repeat: -1 });

    // The two of them on the hay at the bottom of the view.
    const fs = Math.max(2, Math.min(4, Math.round(this.scale.height / 200)));
    const fx = this.scale.width / 2;
    const fy = this.scale.height - 18 * fs;
    const hay = this.add.image(fx, fy, 'hay').setScale(fs).setTint(0x6f6a5a).setDepth(9);
    const elsie = this.add.image(fx + 2 * fs, fy - 12 * fs, 'elsie-down-0').setAngle(-90).setScale(fs).setTint(0x9aa0bc).setDepth(10);
    const him = this.add.image(fx + 2 * fs, fy + 2 * fs, 'him-down-0').setAngle(-90).setScale(fs).setTint(0x9aa0bc).setDepth(10);
    this.extras.push(hay, elsie, him);
    this.bubbleAnchors = { elsie: { x: fx - 14 * fs, y: fy - 18 * fs }, him: { x: fx - 14 * fs, y: fy - 4 * fs } };

    const label = this.add
      .text(this.scale.width - 14, this.scale.height - 12, `${CONTENT.sky.location.name} · ${opt.label}`, {
        fontFamily: 'Nunito',
        fontSize: '13px',
        color: '#8fa0c8',
      })
      .setOrigin(1, 1)
      .setDepth(10);
    this.extras.push(label);
    const compass = [
      ['N', 0],
      ['E', 90],
      ['S', 180],
      ['W', 270],
    ] as const;
    for (const [t, az] of compass) {
      const p = this.projectOne(CONTENT.sky.treeLineAltitude + 3, az);
      const x = Phaser.Math.Clamp(p.x, 20, this.scale.width - 20);
      const y = Phaser.Math.Clamp(p.y, 20, this.scale.height - 20);
      this.extras.push(this.add.text(x, y, t, { fontFamily: 'Baloo 2', fontSize: '16px', color: '#55648c' }).setOrigin(0.5).setDepth(10));
    }
  }

  /** The Milky Way: soft glow along the real galactic plane, brightest toward Cygnus and Sagittarius. */
  private drawMilkyWay(strength = 1): void {
    const sky = CONTENT.sky;
    const opt = sky.options[sky.active];
    const jd = julianDate(new Date(opt.utc));
    const lst = localSiderealDeg(jd, sky.location.lon);
    const rnd = new Phaser.Math.RandomDataGenerator(['milkyway']);
    const glow = this.add.container(0, 0).setDepth(1);
    const brightness = (l: number) => {
      const toCenter = Math.min(Math.abs(l), Math.abs(360 - l));
      return 0.45 + 0.55 * Math.exp(-((toCenter / 55) ** 2)) + 0.25 * Math.exp(-(((l - 80) / 25) ** 2));
    };
    for (let i = 0; i < 1400; i++) {
      const l = rnd.frac() * 360;
      const width = 6 + 10 * Math.exp(-((Math.min(l, 360 - l) / 50) ** 2));
      const b = (rnd.frac() + rnd.frac() + rnd.frac() - 1.5) * width;
      const { ra, dec } = galacticToEquatorial(l, b);
      const { alt, az } = altAz(ra, dec, sky.location.lat, lst);
      if (alt < sky.treeLineAltitude - 2) continue;
      const p = this.projectOne(alt, az);
      const img = this.add.image(p.x, p.y, 'star').setTint(0xc8d4ff).setScale(rnd.realInRange(1.6, 3.4));
      img.setAlpha(0.035 * strength * brightness(l) * (1 - Math.abs(b) / (width * 1.6)));
      glow.add(img);
      // The Great Rift: a dark lane from Cygnus toward Sagittarius
      if (l > 15 && l < 85 && Math.abs(b - 1.5) < 2.5 && rnd.frac() < 0.6) {
        const d = this.add.image(p.x, p.y, 'star').setTint(0x000000).setScale(rnd.realInRange(1.2, 2)).setAlpha(0.05);
        glow.add(d);
      }
    }
    this.extras.push(glow);
  }

  private projectOne(alt: number, az: number): { x: number; y: number } {
    const k = (a: number) => Math.tan(((90 - a) * Math.PI) / 360);
    const R = this.horizonR / k(CONTENT.sky.treeLineAltitude);
    const r = k(alt) * R;
    const a = (az * Math.PI) / 180;
    return { x: this.scale.width / 2 - Math.sin(a) * r, y: this.scale.height / 2 - Math.cos(a) * r };
  }

  private drawTreeLine(): void {
    const g = this.treeLine;
    g.clear();
    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;
    const R = this.horizonR;
    const big = Math.hypot(this.scale.width, this.scale.height);
    g.fillStyle(0x020403, 1);
    // solid ground outside the circle
    const steps = 180;
    for (let i = 0; i < steps; i++) {
      const a0 = (i / steps) * Math.PI * 2;
      const a1 = ((i + 1) / steps) * Math.PI * 2;
      const wob = (a: number) => R * (1 - 0.05 * Math.abs(Math.sin(a * 23)) - 0.035 * Math.abs(Math.sin(a * 61 + 1)));
      g.fillPoints(
        [
          { x: cx + Math.cos(a0) * wob(a0), y: cy + Math.sin(a0) * wob(a0) },
          { x: cx + Math.cos(a1) * wob(a1), y: cy + Math.sin(a1) * wob(a1) },
          { x: cx + Math.cos(a1) * big, y: cy + Math.sin(a1) * big },
          { x: cx + Math.cos(a0) * big, y: cy + Math.sin(a0) * big },
        ],
        true,
      );
    }
    // pointy treetops
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * Math.PI * 2;
      const r0 = R * 0.97;
      const tip = R * (0.84 + 0.06 * Math.abs(Math.sin(i * 7.3)));
      const da = 0.045;
      g.fillTriangle(
        cx + Math.cos(a - da) * r0, cy + Math.sin(a - da) * r0,
        cx + Math.cos(a + da) * r0, cy + Math.sin(a + da) * r0,
        cx + Math.cos(a) * tip, cy + Math.sin(a) * tip,
      );
    }
  }

  private relayout(): void {
    // Simplest robust approach: rebuild the scene layout on resize.
    this.extras.forEach((e) => e.destroy());
    this.extras = [];
    this.stars.forEach((s) => s.img?.destroy());
    this.labels.forEach((l) => l.destroy());
    this.labels = [];
    this.treeLine?.destroy();
    this.lines?.destroy();
    this.guide?.destroy();
    this.ring?.destroy();
    this.hover?.destroy();
    this.render();
    this.redrawLines();
    for (const c of CONTENT.sky.constellations) if (this.done.has(c.id)) this.labelConstellation(c);
  }

  private buildPanel(): void {
    this.panel = document.createElement('div');
    this.panel.className = 'sky-panel' + (window.innerWidth < 600 ? ' collapsed' : '');
    Overlay.root.appendChild(this.panel);
    this.updatePanel();
  }

  private updatePanel(): void {
    const cs = CONTENT.sky.constellations;
    const items = cs
      .map((c) => `<li class="${this.done.has(c.id) ? 'done' : ''}"><b>${c.name}</b><span>${c.hint}</span></li>`)
      .join('');
    // After a while (or lots of hints) offer to finish the rest, so nobody gets stuck.
    const stuck = this.hintsUsed >= 6 || this.time.now - this.startedAt > 4 * 60 * 1000;
    const solve = stuck && !this.finished ? '<button class="btn small secondary" data-solve>Draw the rest</button>' : '';
    this.panel.innerHTML = `<button class="btn small secondary toggle" data-toggle>${this.panel.classList.contains('collapsed') ? 'Show' : 'Hide'}</button><h3>Connect the stars</h3><div class="sub">${this.done.size} of ${cs.length} constellations</div><ul>${items}</ul><div class="row"><button class="btn small secondary" data-hint>Hint</button>${solve}</div>`;
    this.panel.querySelector('[data-hint]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hint();
    });
    this.panel.querySelector('[data-toggle]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.panel.classList.toggle('collapsed');
      this.updatePanel();
    });
    this.panel.querySelector('[data-solve]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      void this.solveAll();
    });
  }

  private starAt(x: number, y: number): SkyStar | null {
    let best: SkyStar | null = null;
    let bd = 22;
    for (const hip of this.targetHips) {
      const s = this.byHip.get(hip);
      if (!s) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }

  private onHover(x: number, y: number): void {
    if (this.finished) return;
    const s = this.starAt(x, y);
    this.hover.setVisible(!!s);
    if (s) this.hover.setPosition(s.x, s.y);
    this.input.setDefaultCursor(s ? 'pointer' : 'default');
  }

  private edgeKey(a: number, b: number): string {
    return a < b ? `${a}-${b}` : `${b}-${a}`;
  }

  private onClick(x: number, y: number): void {
    if (this.finished || this.busy || Overlay.isOpen()) return;
    const s = this.starAt(x, y);
    if (!s) {
      this.selected = null;
      this.ring.setVisible(false);
      return;
    }
    if (!this.selected || this.selected === s) {
      this.selected = s;
      this.ring.setPosition(s.x, s.y).setVisible(true);
      Sfx.twinkle(0.8);
      return;
    }
    const a = this.selected.hip;
    const b = s.hip;
    const key = this.edgeKey(a, b);
    const owner = CONTENT.sky.constellations.find((c) => !this.done.has(c.id) && c.lines.some(([p, q]) => this.edgeKey(p, q) === key));
    if (owner && !this.drawn.has(key)) {
      this.drawn.add(key);
      Sfx.twinkle(1.2);
      this.redrawLines();
      // continue from the new star
      this.selected = s;
      this.ring.setPosition(s.x, s.y);
      if (owner.lines.every(([p, q]) => this.drawn.has(this.edgeKey(p, q)))) void this.complete(owner);
    } else if (this.drawn.has(key)) {
      this.selected = s;
      this.ring.setPosition(s.x, s.y);
    } else {
      // not a line in any remaining constellation: start over from this star
      this.cameras.main.shake(120, 0.003);
      this.selected = s;
      this.ring.setPosition(s.x, s.y);
    }
  }

  private redrawLines(): void {
    this.lines.clear();
    for (const c of CONTENT.sky.constellations) {
      const isDone = this.done.has(c.id);
      this.lines.lineStyle(isDone ? 2.5 : 2, isDone ? 0xffe59a : 0x9fb7ff, isDone ? 0.9 : 0.75);
      for (const [p, q] of c.lines) {
        if (!this.drawn.has(this.edgeKey(p, q))) continue;
        const a = this.byHip.get(p);
        const b = this.byHip.get(q);
        if (a && b) this.lines.lineBetween(a.x, a.y, b.x, b.y);
      }
    }
  }

  private labelConstellation(c: Constellation): void {
    const pts = Object.keys(c.stars)
      .map((h) => this.byHip.get(Number(h)))
      .filter((s): s is SkyStar => !!s);
    const cx = pts.reduce((a, s) => a + s.x, 0) / pts.length;
    const cy = pts.reduce((a, s) => a + s.y, 0) / pts.length;
    this.labels.push(
      this.add
        .text(cx, cy, c.name, { fontFamily: 'Baloo 2', fontSize: '20px', color: '#ffe59a', stroke: '#04060f', strokeThickness: 5 })
        .setOrigin(0.5)
        .setDepth(8)
        .setAlpha(0.9),
    );
    for (const s of pts) {
      const name = (c.stars as Record<number, string>)[s.hip];
      if (!name) continue;
      this.labels.push(
        this.add
          .text(s.x + 8, s.y - 6, name, { fontFamily: 'Nunito', fontSize: '12px', color: '#c8d3ff' })
          .setOrigin(0, 1)
          .setDepth(8)
          .setAlpha(0.8),
      );
    }
  }

  private async complete(c: Constellation): Promise<void> {
    this.done.add(c.id);
    this.selected = null;
    this.ring.setVisible(false);
    this.redrawLines();
    this.labelConstellation(c);
    this.updatePanel();
    Sfx.chime();
    this.busy = true;
    // They talk while looking up: speech bubbles over the two of them on the hay.
    for (const l of c.chat) {
      const key = `sky-${l.who}`;
      Overlay.bubble(key, l.text, 'say', 2900);
      const a = this.bubbleAnchors[l.who] ?? { x: this.scale.width / 2, y: this.scale.height - 80 };
      const rect = this.game.canvas.getBoundingClientRect();
      Overlay.placeBubble(key, rect.left + a.x, rect.top + a.y);
      await new Promise((r) => this.time.delayedCall(Math.max(2200, l.text.length * 70), r));
    }
    Overlay.clearBubbles();
    this.busy = false;
    if (this.done.size === CONTENT.sky.constellations.length) await this.allDone();
  }

  /** Draw every remaining line, one constellation at a time. */
  private async solveAll(): Promise<void> {
    if (this.finished || this.busy) return;
    for (const c of CONTENT.sky.constellations) {
      if (this.done.has(c.id)) continue;
      for (const [p, q] of c.lines) this.drawn.add(this.edgeKey(p, q));
      this.redrawLines();
      await this.complete(c);
    }
  }

  /** TEMP QA skip: finish the sky. */
  qaSkip(): void {
    void this.solveAll();
  }

  private hint(): void {
    this.hintsUsed++;
    if (this.hintsUsed === 6) this.updatePanel();
    const c = CONTENT.sky.constellations.find((k) => !this.done.has(k.id));
    if (!c) return;
    const edge = c.lines.find(([p, q]) => !this.drawn.has(this.edgeKey(p, q)));
    if (!edge) return;
    const a = this.byHip.get(edge[0]);
    const b = this.byHip.get(edge[1]);
    if (!a || !b) return;
    this.guide.clear();
    this.guide.lineStyle(1.5, 0xffffff, 0.35);
    const n = 14;
    for (let i = 0; i < n; i += 2) {
      this.guide.lineBetween(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, a.x + ((b.x - a.x) * (i + 1)) / n, a.y + ((b.y - a.y) * (i + 1)) / n);
    }
    [a, b].forEach((s) => {
      const g = this.add.image(s.x, s.y, 'glow').setTint(0xffffff).setDepth(6).setScale(0.4);
      this.tweens.add({ targets: g, scale: 1.6, alpha: 0, duration: 900, repeat: 2, onComplete: () => g.destroy() });
    });
    this.time.delayedCall(2600, () => this.guide.clear());
  }

  private async allDone(): Promise<void> {
    this.finished = true;
    this.hover.setVisible(false);
    this.input.setDefaultCursor('default');
    this.tweens.add({ targets: this.lines, alpha: 0.5, duration: 1500 });
    await new Promise((r) => this.time.delayedCall(1200, r));
    await Overlay.card({ title: 'The whole sky', text: CONTENT.meadow.allDone, button: 'Head back', night: true });
    this.cameras.main.fadeOut(800, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      Sfx.stopLoop('night');
      Sfx.stopMusic();
      this.events.emit('skyDone');
    });
  }
}
