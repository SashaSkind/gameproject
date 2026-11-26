import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { InputManager } from '../systems/InputManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { showPhotos } from '../systems/Photos';
import { Overlay } from '../ui/Overlay';
import { bakeLayers } from '../systems/bake';
import { InventoryManager } from '../systems/InventoryManager';

/**
 * Bonus chapter: Sugar Bowl. Elsie (the expert) skis down: steer, tuck or brake, ski through the flag gates and
 * stay off the trees and rocks. It's his first time: he falls a lot and gets stuck in powder, and she has to stop
 * and wait for him (she can't get further ahead than the screen shows; the camera always keeps him in view).
 * Arkhip cruises along and waits too. Near the bottom, a tree run where the speed jumps and he screams the first time.
 * The finish shows gates, falls and time, and you can ski it again.
 */

const W = 520;
const H = 3700;
const GATES_FROM = 260;
const POWDER_FROM = 1500;
const POWDER_TO = 2380;
const TREES_FROM = 2480;
const TREES_TO = 3200;
const LODGE_Y = 3480;
const GATE_HALF = 28;
const BEST_KEY = 'elsie-hunt-ski-best';

interface Skier {
  sprite: Phaser.GameObjects.Image;
  skis: Phaser.GameObjects.Image;
  x: number;
  y: number;
  stuck: number;
  fallen: boolean;
  label?: Phaser.GameObjects.Text;
}

interface Gate {
  x: number;
  y: number;
  flags: Phaser.GameObjects.Image[];
  result: null | boolean;
}

/** The open line through the tree run. */
const laneX = (y: number) => W / 2 + Math.sin(y / 120) * 120;

export class SugarBowlScene extends Phaser.Scene {
  private elsie!: Skier;
  private him!: Skier;
  private arkhip!: Skier;
  private speed = 0;
  private himSpeed = 0;
  private powder: Array<{ x: number; y: number; used: boolean }> = [];
  private obstacles: Array<{ x: number; y: number; rx: number; ry: number; kind: 'tree' | 'rock' }> = [];
  private moguls: Array<{ x: number; y: number; img: Phaser.GameObjects.Image }> = [];
  private gates: Gate[] = [];
  private ready = false;
  private screamed = false;
  private ended = false;
  private waitNote = false;
  private trail!: Phaser.GameObjects.Graphics;
  private trailPts: Array<{ x: number; y: number }> = [];
  private fallT = 0;
  private falls = 0;
  private waits = 0;
  private helpT = 0;
  private himFallT = 0;
  private hopT = 0;
  private elapsed = 0;
  private moguled = false;
  private powderNote = false;
  private steerDx = 0;
  private again = false;

  constructor() {
    super('SugarBowl');
  }

  create(data: { again?: boolean } = {}): void {
    this.again = !!data.again;
    this.ready = false;
    this.screamed = false;
    this.ended = false;
    this.waitNote = false;
    this.moguled = false;
    this.powderNote = false;
    this.speed = 0;
    this.himSpeed = 0;
    this.powder = [];
    this.obstacles = [];
    this.moguls = [];
    this.gates = [];
    this.trailPts = [];
    this.fallT = 0;
    this.falls = 0;
    this.waits = 0;
    this.helpT = 0;
    this.himFallT = 0;
    this.hopT = 0;
    this.elapsed = 0;
    this.cameras.main.setBackgroundColor('#eef4fb');
    this.cameras.main.setBounds(0, 0, W, H);
    // Fill the screen width with the slope.
    const fit = () => this.cameras.main.setZoom(Math.max(WorldManager.zoomFor(this, 340), this.scale.width / W));
    fit();
    this.scale.on('resize', fit);
    this.events.once('shutdown', () => this.scale.off('resize', fit));

    this.makeTextures();
    this.drawSlope();
    this.trail = this.add.graphics().setDepth(1);
    this.elsie = this.makeSkier('elsie', W / 2, 140);
    this.him = this.makeSkier('him', W / 2 - 40, 80, 'him');
    this.arkhip = this.makeSkier('arkhip', W / 2 + 40, 90, CONTENT.sugarbowl.arkhip);

    // Elsie was sick that day: a little tissue box on her status bar
    this.add.image(18, this.scale.height - 18, 'tissues').setScrollFactor(0).setDepth(9000).setOrigin(0, 1).setScale(2 / this.cameras.main.zoom);

    this.cameras.main.centerOn(W / 2, 200);
    this.cameras.main.fadeIn(700, 255, 255, 255);
    Sfx.music('day');
    void this.intro();
  }

  private async intro(): Promise<void> {
    if (!this.again) {
      await Overlay.card({ title: CONTENT.sugarbowl.introCard.title, text: CONTENT.sugarbowl.introCard.text, button: 'Next' });
      Overlay.bubble('elsie', CONTENT.sugarbowl.sickNote, 'thought', 3500);
    }
    await Overlay.card({ title: 'Ski!', text: CONTENT.sugarbowl.howTo, button: 'Go' });
    this.ready = true;
  }

  /** Small textures for this chapter: slalom flags, rocks, moguls. */
  private makeTextures(): void {
    const gen = (key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void) => {
      if (this.textures.exists(key)) return;
      const g = this.add.graphics();
      draw(g);
      g.generateTexture(key, w, h);
      g.destroy();
    };
    for (const [key, col] of [['sb-flag-red', 0xd8403a], ['sb-flag-blue', 0x2f6fd8], ['sb-flag-done', 0x5aa66b], ['sb-flag-miss', 0x9aa0a8]] as const) {
      gen(key, 12, 22, (g) => {
        g.fillStyle(0x2b2118).fillRect(1, 2, 2, 20);
        g.fillStyle(col).fillTriangle(3, 2, 12, 6, 3, 10);
        g.fillStyle(0x000000, 0.15).fillEllipse(3, 21, 6, 2);
      });
    }
    gen('sb-rock', 24, 16, (g) => {
      g.fillStyle(0x2b2118).fillEllipse(12, 9, 24, 14);
      g.fillStyle(0x7d7a76).fillEllipse(12, 9, 21, 11);
      g.fillStyle(0x9a9690).fillEllipse(10, 7, 14, 6);
      g.fillStyle(0xffffff).fillEllipse(11, 4, 12, 4);
    });
    gen('sb-mogul', 34, 14, (g) => {
      g.fillStyle(0xc8d6e8).fillEllipse(17, 8, 34, 12);
      g.fillStyle(0xffffff).fillEllipse(15, 6, 28, 8);
    });
  }

  private makeSkier(prefix: string, x: number, y: number, name?: string): Skier {
    const skis = this.add.image(x, y, 'skis').setDepth(y);
    const sprite = this.add.image(x, y, `${prefix}-down-0`).setOrigin(0.5, 0.94).setDepth(y + 0.5);
    if (sprite.width === 16) sprite.setScale(1.25);
    const s: Skier = { sprite, skis, x, y, stuck: 0, fallen: false };
    if (name) {
      s.label = this.add
        .text(x, y - 34, name, { fontFamily: 'Baloo 2', fontSize: '22px', color: '#ffffff', stroke: '#2b2118', strokeThickness: 5 })
        .setOrigin(0.5, 1)
        .setScale(0.42)
        .setDepth(5000);
    }
    return s;
  }

  private drawSlope(): void {
    const rnd = new Phaser.Math.RandomDataGenerator(['sugarbowl']);
    const g = this.add.graphics();
    g.fillStyle(0xf4f8fd).fillRect(0, 0, W, H);
    g.fillStyle(0xdfe8f3);
    for (let i = 0; i < 320; i++) g.fillEllipse(rnd.between(0, W), rnd.between(0, H), rnd.between(20, 60), rnd.between(4, 10));
    // groomed corduroy lines on the open slope
    g.lineStyle(1, 0xe6eef8);
    for (let y = 0; y < POWDER_FROM; y += 6) g.lineBetween(70, y, W - 70, y);
    // the bottom: lodge area
    g.fillStyle(0xe2eaf3).fillRect(0, LODGE_Y - 60, W, H - LODGE_Y + 60);
    bakeLayers(this, [g], W, H, -100);

    this.add.image(W / 2, LODGE_Y + 40, 'lodge').setOrigin(0.5, 1).setDepth(LODGE_Y + 40);
    this.add.text(W / 2, 40, 'SUGAR BOWL', { fontFamily: 'Baloo 2', fontSize: '28px', color: '#2f5f8a' }).setOrigin(0.5).setScale(0.6).setDepth(10);

    // slalom gates down the open slope and through the powder, alternating sides
    const gateYs: number[] = [];
    for (let y = GATES_FROM, i = 0; y < POWDER_TO - 60; y += y < POWDER_FROM ? 110 : 150, i++) {
      const x = W / 2 + (i % 2 ? 1 : -1) * rnd.between(60, 120);
      gateYs.push(y);
      const col = i % 2 ? 'sb-flag-blue' : 'sb-flag-red';
      const flags = [this.add.image(x - GATE_HALF, y, col), this.add.image(x + GATE_HALF, y, col)];
      flags.forEach((f) => f.setOrigin(0.15, 1).setDepth(y));
      this.gates.push({ x, y, flags, result: null });
    }
    const clearOfGates = (x: number, y: number) => !this.gates.some((gt) => Math.abs(gt.y - y) < 46 && Math.abs(gt.x - x) < GATE_HALF + 34);

    // trees along both edges, a few on the open slope, then the tree run
    for (let y = 0; y < H - 200; y += 34) {
      for (const x of [rnd.between(4, 50), rnd.between(W - 50, W - 4)]) this.tree(x, y + rnd.between(-10, 10), false);
      if (y > 300 && y < TREES_FROM - 120 && rnd.frac() < 0.3) {
        const x = rnd.between(90, W - 90);
        const ty = y + rnd.between(-8, 8);
        if (clearOfGates(x, ty)) this.tree(x, ty, true);
      }
    }
    // rocks on the open slope and in the powder
    for (let y = 420; y < POWDER_TO; y += rnd.between(90, 150)) {
      const x = rnd.between(80, W - 80);
      if (!clearOfGates(x, y)) continue;
      this.add.image(x, y, 'sb-rock').setDepth(y - 2);
      this.obstacles.push({ x, y, rx: 12, ry: 7, kind: 'rock' });
    }
    // moguls and powder patches in the middle section
    for (let y = POWDER_FROM + 40; y < POWDER_TO; y += rnd.between(44, 70)) {
      const x = rnd.between(80, W - 80);
      if (!clearOfGates(x, y)) continue;
      this.moguls.push({ x, y, img: this.add.image(x, y, 'sb-mogul').setDepth(y - 6) });
    }
    const powderYs = [700, 1180, POWDER_FROM + 160, POWDER_FROM + 460, POWDER_FROM + 760];
    for (const y of powderYs) {
      const x = rnd.between(100, W - 100);
      this.powder.push({ x, y, used: false });
      this.add.image(x, y, 'powder').setDepth(y - 5).setScale(2.2, 1.8);
    }
    // the tree run: a narrow winding lane
    for (let y = TREES_FROM; y < TREES_TO; y += 24) {
      for (let x = 30; x < W - 20; x += 28) {
        const tx = x + rnd.between(-8, 8);
        if (Math.abs(tx - laneX(y)) < 46) continue;
        this.tree(tx, y + rnd.between(-6, 6), true);
      }
    }
    this.add
      .text(laneX(TREES_FROM - 60) + 60, TREES_FROM - 60, CONTENT.sugarbowl.treesSign, { fontFamily: 'Baloo 2', fontSize: '22px', color: '#ffffff', backgroundColor: '#2f5f8a', padding: { x: 6, y: 2 } })
      .setOrigin(0.5)
      .setScale(0.45)
      .setDepth(TREES_FROM);
  }

  private tree(x: number, y: number, solid: boolean): void {
    this.add.image(x, y, 'pine-snow').setOrigin(0.5, 0.95).setDepth(y);
    if (solid || x < 60 || x > W - 60) this.obstacles.push({ x, y, rx: 9, ry: 7, kind: 'tree' });
  }

  private setSkier(s: Skier, dx: number): void {
    s.sprite.setPosition(s.x, s.y).setDepth(s.y + 0.5);
    s.skis.setPosition(s.x, s.y - 2).setDepth(s.y).setAngle(-dx * 14);
    s.label?.setPosition(s.x, s.y - 34);
    if (s.fallen) {
      s.sprite.setAngle(80).setAlpha(0.85);
      s.skis.setAngle(50);
    } else {
      s.sprite.setAngle(-dx * 8).setAlpha(1);
    }
  }

  private puff(x: number, y: number): void {
    for (let i = 0; i < 12; i++) {
      const d = this.add.circle(x, y, Phaser.Math.Between(2, 4), 0xffffff).setDepth(y + 2);
      this.tweens.add({ targets: d, x: x + Phaser.Math.Between(-20, 20), y: y - Phaser.Math.Between(5, 20), alpha: 0, duration: 700, onComplete: () => d.destroy() });
    }
  }

  /** How far ahead of him she may get: everything stays on screen. */
  private maxGap(): number {
    const viewH = this.cameras.main.height / this.cameras.main.zoom;
    return Math.max(110, viewH - 130);
  }

  private elsieFalls(): void {
    const e = this.elsie;
    e.fallen = true;
    this.fallT = 1300;
    this.speed = 0;
    this.falls++;
    this.cameras.main.shake(160, 0.005);
    this.puff(e.x, e.y);
    Sfx.rustle(0, 0.4);
    if (this.falls === 1) Overlay.toast(CONTENT.sugarbowl.elsieFall, 2000);
  }

  update(_t: number, dt: number): void {
    if (!this.elsie) return;
    const sec = dt / 1000;
    const e = this.elsie;
    const h = this.him;
    const inTrees = e.y > TREES_FROM && e.y < TREES_TO;
    const active = this.ready && !Overlay.isOpen() && !this.ended;
    if (active) this.elapsed += dt;

    // ---------- Elsie ----------
    let steer = 0;
    let brake = false;
    let tuck = false;
    if (active && !e.fallen) {
      const m = InputManager.move();
      steer = m.x;
      brake = m.y < -0.3;
      tuck = m.y > 0.3;
    }
    if (e.fallen) {
      this.fallT -= dt;
      if (this.fallT <= 0) e.fallen = false;
    }
    let target = inTrees ? (tuck ? 250 : 175) : tuck ? 210 : 125;
    if (brake || this.helpT > 0) target = 0;
    const inPowder = this.powder.some((p) => Math.abs(p.x - e.x) < 44 && Math.abs(p.y - e.y) < 16);
    if (inPowder) target = Math.min(target, 55);
    if (!active || e.fallen) target = 0;
    this.speed = Phaser.Math.Linear(this.speed, target, Math.min(1, sec * (target < this.speed ? (brake ? 4 : 2.5) : 1.1)));
    this.steerDx = Phaser.Math.Linear(this.steerDx, steer, Math.min(1, sec * 8));
    e.x = Phaser.Math.Clamp(e.x + this.steerDx * (120 + this.speed * 0.45) * sec, 20, W - 20);
    const prevY = e.y;
    e.y += this.speed * sec;

    // she can't get further ahead than the screen: stop and wait for him
    const gapMax = this.maxGap();
    if (e.y - h.y > gapMax) {
      e.y = h.y + gapMax;
      this.speed = Math.min(this.speed, 20);
      if (!this.waitNote && this.ready) {
        this.waitNote = true;
        Overlay.toast(CONTENT.sugarbowl.wait, 2400);
      }
    }
    if (e.y - h.y < gapMax * 0.6) this.waitNote = false;

    // trees and rocks: a fall
    if (!e.fallen && this.speed > 25) {
      for (const o of this.obstacles) {
        if (Math.abs(o.y - e.y) < o.ry && Math.abs(o.x - e.x) < o.rx) {
          e.x += e.x < o.x ? -12 : 12;
          this.elsieFalls();
          break;
        }
      }
    }
    // moguls: fine when slow, a fall when going too fast
    this.hopT -= dt;
    for (const mg of this.moguls) {
      if (prevY < mg.y && e.y >= mg.y && Math.abs(mg.x - e.x) < 18 && !e.fallen) {
        if (!this.moguled) {
          this.moguled = true;
          Overlay.toast(CONTENT.sugarbowl.moguls, 2400);
        }
        if (this.speed > 165) this.elsieFalls();
        else {
          this.hopT = 260;
          this.speed *= 0.85;
        }
      }
    }
    if (!this.powderNote && e.y > POWDER_FROM - 140) {
      this.powderNote = true;
      Overlay.toast(CONTENT.sugarbowl.powderHint, 2600);
    }
    // gates
    for (const g of this.gates) {
      if (g.result === null && prevY < g.y && e.y >= g.y) {
        g.result = Math.abs(e.x - g.x) <= GATE_HALF;
        g.flags.forEach((f) => f.setTexture(g.result ? 'sb-flag-done' : 'sb-flag-miss'));
        if (g.result) {
          Sfx.twinkle(1 + this.gates.filter((x) => x.result).length * 0.04);
          this.tweens.add({ targets: g.flags, scaleY: 1.25, duration: 120, yoyo: true });
        }
      }
    }
    this.setSkier(e, this.steerDx);
    if (this.hopT > 0) e.sprite.setY(e.y - 4);
    if (this.speed > 20) {
      this.trailPts.push({ x: e.x, y: e.y });
      if (this.trailPts.length > 500) this.trailPts.shift();
    }
    this.trail.clear();
    this.trail.lineStyle(1, 0xc8d6e8, 0.9);
    for (let i = 1; i < this.trailPts.length; i++) {
      const a = this.trailPts[i - 1];
      const b = this.trailPts[i];
      if (Math.abs(b.y - a.y) < 20) this.trail.lineBetween(a.x - 4, a.y, b.x - 4, b.y).lineBetween(a.x + 4, a.y, b.x + 4, b.y);
    }

    // ---------- him: first time on skis ----------
    const gap = e.y - h.y;
    if (h.stuck > 0) {
      // stuck in the powder until she stops and waits for him
      if (this.helpT > 0) {
        this.helpT -= dt;
        if (this.helpT <= 0) {
          h.stuck = 0;
          h.fallen = false;
          this.waits++;
          this.puff(h.x, h.y);
          Sfx.chime();
        }
      }
      this.himSpeed = 0;
    } else if (this.himFallT > 0) {
      this.himFallT -= dt;
      this.himSpeed = 0;
      if (this.himFallT <= 0) {
        h.fallen = false;
        this.puff(h.x, h.y);
      }
    } else if (this.ready && !this.ended) {
      const tx = laneTarget(this.trailPts, h.y + 30, e.x);
      h.x += Phaser.Math.Clamp(tx - h.x, -1, 1) * 120 * sec;
      const want = h.y > TREES_FROM ? 190 : Math.min(160, 95 + Math.max(0, gap - 60) * 0.6);
      this.himSpeed = Phaser.Math.Linear(this.himSpeed, want, Math.min(1, sec * 1.5));
      h.y = Math.min(h.y + this.himSpeed * sec, e.y - 24);
      for (const p of this.powder) {
        if (!p.used && Math.abs(p.y - h.y) < 10) {
          p.used = true;
          h.x = Phaser.Math.Clamp(h.x, p.x - 40, p.x + 40);
          h.stuck = 1;
          h.fallen = true;
          this.puff(h.x, h.y);
          Overlay.bubble('him', Phaser.Utils.Array.GetRandom(CONTENT.sugarbowl.himStuck) as string, 'say', 3000);
        }
      }
      // he falls a lot on his own too (it was his first time)
      if (h.y > 300 && h.y < TREES_FROM && this.himSpeed > 110 && Math.random() < sec * 0.12) {
        h.fallen = true;
        this.himFallT = 1600;
        this.puff(h.x, h.y);
        Overlay.bubble('him', Phaser.Utils.Array.GetRandom(CONTENT.sugarbowl.himFall) as string, 'say', 1600);
      }
      if (!this.screamed && h.y > TREES_FROM + 10) {
        this.screamed = true;
        Sfx.scream();
        Overlay.bubble('him', CONTENT.sugarbowl.scream, 'say', 2200);
        Overlay.toast(CONTENT.sugarbowl.treeToast, 3000);
      }
    }
    this.setSkier(h, 0);

    // Arkhip: steady, stops whenever he is down
    const a = this.arkhip;
    if (this.ready) {
      const ax = Phaser.Math.Clamp(laneTarget(this.trailPts, a.y + 40, e.x) + 30, 24, W - 24);
      a.x += Phaser.Math.Clamp(ax - a.x, -1, 1) * 120 * sec;
      const down = h.stuck > 0 || h.fallen;
      a.y = Math.min(a.y + (down ? 0 : 160) * sec, e.y - 14, h.y + 70);
    }
    this.setSkier(a, 0);

    // ---------- camera: always keep him in view ----------
    const cam = this.cameras.main;
    const viewH = cam.height / cam.zoom;
    const viewW = cam.width / cam.zoom;
    const lo = e.y - viewH / 2 + 70;
    const hi = h.y + viewH / 2 - 60;
    const cy = Phaser.Math.Clamp(e.y + 50, Math.min(lo, hi), hi);
    const cx = Math.abs(e.x - h.x) < viewW - 60 ? Phaser.Math.Clamp(e.x, h.x - viewW / 2 + 30, h.x + viewW / 2 - 30) : (e.x + h.x) / 2;
    // (Phaser's scroll is in unzoomed units: the view's center is scroll + width / 2)
    const cur = { x: cam.scrollX + cam.width / 2, y: cam.scrollY + cam.height / 2 };
    cam.centerOn(Phaser.Math.Linear(cur.x, cx, 0.15), Phaser.Math.Linear(cur.y, cy, 0.15));

    const ep = WorldManager.toScreen(this, e.x, e.y - 30);
    Overlay.placeBubble('elsie', ep.x, ep.y);
    const hp = WorldManager.toScreen(this, h.x, h.y - 30);
    Overlay.placeBubble('him', hp.x, hp.y);

    const passed = this.gates.filter((g) => g.result).length;
    const done = this.gates.filter((g) => g.result !== null).length;
    Overlay.setObjective(
      this.ended
        ? null
        : h.stuck > 0
          ? 'He is stuck in the powder. Stop (W / up) and press E to wait for him.'
          : `Gates ${passed} / ${done} of ${this.gates.length} · Falls ${this.falls} · ${fmt(this.elapsed)}`,
    );

    // waiting for him: stop, then E
    const canHelp = active && h.stuck > 0 && this.helpT <= 0 && !e.fallen && this.speed < 30;
    Overlay.setPrompt(canHelp ? CONTENT.sugarbowl.help : null);
    if (canHelp && InputManager.consumeInteract()) {
      this.helpT = 1500;
      Overlay.bubble('elsie', CONTENT.sugarbowl.helping, 'thought', 1500);
    } else if (!canHelp && active) InputManager.consumeInteract();

    if (!this.ended && this.ready && e.y > LODGE_Y - 30) void this.finish();
  }

  /** TEMP QA skip: straight to the lodge. */
  qaSkip(): void {
    if (!this.ended) void this.finish();
  }

  private async finish(): Promise<void> {
    this.ended = true;
    Overlay.setPrompt(null);
    Overlay.clearBubbles();
    Sfx.chime();
    const passed = this.gates.filter((g) => g.result).length;
    const total = this.gates.length;
    const stars = 1 + (passed >= total * 0.6 ? 1 : 0) + (passed >= total * 0.85 && this.falls <= 2 ? 1 : 0);
    let best = 0;
    try {
      best = Number(localStorage.getItem(BEST_KEY) || 0);
      if (passed > best) localStorage.setItem(BEST_KEY, String(passed));
    } catch {
      /* ignore */
    }
    await new Promise((r) => this.time.delayedCall(1200, r));
    InventoryManager.add('sick-day-tissues');
    const stats =
      `Gates: ${passed} / ${total} · Falls: ${this.falls} · Waited for him: ${this.waits} · Time: ${fmt(this.elapsed)}\n` +
      `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}` +
      (passed > best && best > 0 ? ' · New best!' : best > 0 ? ` · Best: ${Math.max(best, passed)} gates` : '');
    await Overlay.card({ title: 'Sugar Bowl', text: CONTENT.sugarbowl.endCard, after: stats, button: 'Next' });
    await showPhotos('sugarbowl:chairlift');
    const pick = await Overlay.choice('What now?', ['Back to the yard', CONTENT.sugarbowl.again]);
    if (pick === 1) {
      this.cameras.main.fadeOut(500, 255, 255, 255);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.restart({ again: true }));
      return;
    }
    WorldManager.go(this, 'Backyard', { from: 'sugarbowl' }, 900);
  }
}

function fmt(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** x position of her tracks at a given y (so the others follow her line), or her current x. */
function laneTarget(trail: Array<{ x: number; y: number }>, y: number, fallback: number): number {
  for (let i = trail.length - 1; i >= 0; i--) if (trail[i].y <= y) return trail[i].x;
  return fallback;
}
