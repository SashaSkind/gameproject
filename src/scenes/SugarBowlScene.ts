import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { InputManager } from '../systems/InputManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { Overlay } from '../ui/Overlay';
import { bakeLayers } from '../systems/bake';
import { InventoryManager } from '../systems/InventoryManager';

/**
 * Bonus chapter: Sugar Bowl. Elsie (the expert) skis down; he keeps getting stuck in powder and she waits;
 * Arkhip cruises along. Near the bottom, a tree run where the speed jumps and he screams the first time.
 */

const W = 420;
const H = 3300;
const TREES_FROM = 2150;
const TREES_TO = 2850;
const LODGE_Y = 3120;

interface Skier {
  sprite: Phaser.GameObjects.Image;
  skis: Phaser.GameObjects.Image;
  x: number;
  y: number;
  stuck: number;
  fallen: boolean;
  label?: Phaser.GameObjects.Text;
}

const laneX = (y: number) => W / 2 + Math.sin(y / 120) * 85;

export class SugarBowlScene extends Phaser.Scene {
  private elsie!: Skier;
  private him!: Skier;
  private arkhip!: Skier;
  private speed = 0;
  private powder: Array<{ x: number; y: number; used: boolean }> = [];
  private trees: Array<{ x: number; y: number }> = [];
  private ready = false;
  private screamed = false;
  private ended = false;
  private waitNote = false;
  private trail!: Phaser.GameObjects.Graphics;
  private trailPts: Array<{ x: number; y: number }> = [];
  private bumpCooldown = 0;

  constructor() {
    super('SugarBowl');
  }

  create(): void {
    this.ready = false;
    this.screamed = false;
    this.ended = false;
    this.waitNote = false;
    this.speed = 0;
    this.powder = [];
    this.trees = [];
    this.trailPts = [];
    this.cameras.main.setBackgroundColor('#eef4fb');
    this.cameras.main.setBounds(0, 0, W, H);
    // Fill the screen width with the slope.
    const fit = () => this.cameras.main.setZoom(Math.max(WorldManager.zoomFor(this, 320), this.scale.width / W));
    fit();
    this.scale.on('resize', fit);
    this.events.once('shutdown', () => this.scale.off('resize', fit));

    this.drawSlope();
    this.trail = this.add.graphics().setDepth(1);
    this.elsie = this.makeSkier('elsie', W / 2, 120);
    this.him = this.makeSkier('him', W / 2 - 40, 60, 'him');
    this.arkhip = this.makeSkier('arkhip', W / 2 + 40, 70, CONTENT.sugarbowl.arkhip);

    // Elsie was sick that day: a little tissue box on her status bar
    const tb = this.add.image(18, this.scale.height - 18, 'tissues').setScrollFactor(0).setDepth(9000).setOrigin(0, 1);
    tb.setScale(2 / this.cameras.main.zoom);
    void tb;

    this.cameras.main.startFollow(this.elsie.sprite, true, 0.15, 0.15);
    this.cameras.main.setFollowOffset(0, -70);
    this.cameras.main.fadeIn(700, 255, 255, 255);
    Sfx.music('day');
    void this.intro();
  }

  private async intro(): Promise<void> {
    await Overlay.card({ title: CONTENT.sugarbowl.introCard.title, text: CONTENT.sugarbowl.introCard.text, button: 'Next' });
    Overlay.bubble('elsie', CONTENT.sugarbowl.sickNote, 'thought', 3500);
    await Overlay.card({ title: 'Ski!', text: CONTENT.sugarbowl.howTo, button: 'Go' });
    this.ready = true;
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
    for (let i = 0; i < 260; i++) g.fillEllipse(rnd.between(0, W), rnd.between(0, H), rnd.between(20, 60), rnd.between(4, 10));
    // groomed corduroy lines
    g.lineStyle(1, 0xe6eef8);
    for (let y = 0; y < TREES_FROM; y += 6) g.lineBetween(60, y, W - 60, y);
    // the bottom: lodge area
    g.fillStyle(0xe2eaf3).fillRect(0, LODGE_Y - 60, W, H - LODGE_Y + 60);
    bakeLayers(this, [g], W, H, -100);

    this.add.image(W / 2, LODGE_Y + 40, 'lodge').setOrigin(0.5, 1).setDepth(LODGE_Y + 40);
    this.add.text(W / 2, 40, 'SUGAR BOWL', { fontFamily: 'Baloo 2', fontSize: '28px', color: '#2f5f8a' }).setOrigin(0.5).setScale(0.6).setDepth(10);

    // trees along both edges, a few in the middle, then the tree run
    for (let y = 0; y < H - 200; y += 34) {
      for (const x of [rnd.between(4, 40), rnd.between(W - 40, W - 4)]) this.tree(x, y + rnd.between(-10, 10));
      if (y < TREES_FROM - 100 && y > 300 && rnd.frac() < 0.22) this.tree(rnd.between(80, W - 80), y);
    }
    for (let y = TREES_FROM; y < TREES_TO; y += 26) {
      for (let x = 30; x < W - 20; x += 30) {
        const tx = x + rnd.between(-8, 8);
        if (Math.abs(tx - laneX(y)) < 52) continue;
        this.tree(tx, y + rnd.between(-6, 6));
      }
    }
    this.add.text(laneX(TREES_FROM - 60) + 50, TREES_FROM - 60, CONTENT.sugarbowl.treesSign, { fontFamily: 'Baloo 2', fontSize: '22px', color: '#ffffff', backgroundColor: '#2f5f8a', padding: { x: 6, y: 2 } })
      .setOrigin(0.5).setScale(0.45).setDepth(TREES_FROM);

    // powder patches where he gets stuck
    for (let y = 420; y < TREES_FROM - 150; y += rnd.between(260, 380)) {
      const x = rnd.between(90, W - 90);
      this.powder.push({ x, y, used: false });
      this.add.image(x, y, 'powder').setDepth(y - 5).setScale(1.6);
    }
  }

  private tree(x: number, y: number): void {
    this.trees.push({ x, y });
    this.add.image(x, y, 'pine-snow').setOrigin(0.5, 0.95).setDepth(y);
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

  update(_t: number, dt: number): void {
    if (!this.elsie) return;
    const sec = dt / 1000;
    const e = this.elsie;
    const inTrees = e.y > TREES_FROM && e.y < TREES_TO;
    let steer = 0;
    let brake = false;
    if (this.ready && !Overlay.isOpen() && !this.ended) {
      const m = InputManager.move();
      steer = m.x;
      brake = m.y < -0.3;
    }

    // speed: brakes, waiting for him, faster in the trees
    const gap = e.y - this.him.y;
    let target = inTrees ? 210 : 130;
    if (brake) target = 0;
    if (gap > 220) target = Math.max(0, target * (1 - (gap - 220) / 80));
    if (!this.ready || this.ended) target = 0;
    this.speed = Phaser.Math.Linear(this.speed, target, Math.min(1, sec * (target < this.speed ? 3 : 1.2)));
    if (gap > 220 && !this.waitNote && this.ready) {
      this.waitNote = true;
      Overlay.toast(CONTENT.sugarbowl.wait, 2500);
    }
    if (gap < 150) this.waitNote = false;

    e.x = Phaser.Math.Clamp(e.x + steer * 150 * sec, 24, W - 24);
    e.y += this.speed * sec;
    // trees: a soft bump if she clips one (she is the expert, it barely slows her)
    this.bumpCooldown -= dt;
    for (const t of this.trees) {
      if (Math.abs(t.y - e.y) < 10 && Math.abs(t.x - e.x) < 12 && this.bumpCooldown <= 0) {
        this.bumpCooldown = 600;
        this.speed *= 0.3;
        e.x += e.x < t.x ? -10 : 10;
        this.cameras.main.shake(120, 0.004);
        this.puff(e.x, e.y);
      }
    }
    this.setSkier(e, steer);
    if (this.speed > 20) {
      this.trailPts.push({ x: e.x, y: e.y });
      if (this.trailPts.length > 400) this.trailPts.shift();
    }
    this.trail.clear();
    this.trail.lineStyle(1, 0xc8d6e8, 0.9);
    for (let i = 1; i < this.trailPts.length; i++) {
      const a = this.trailPts[i - 1];
      const b = this.trailPts[i];
      if (Math.abs(b.y - a.y) < 20) this.trail.lineBetween(a.x - 4, a.y, b.x - 4, b.y).lineBetween(a.x + 4, a.y, b.x + 4, b.y);
    }

    // him: follows her line, gets stuck in powder, and screams the first time into the trees
    const h = this.him;
    if (h.stuck > 0) {
      h.stuck -= dt;
      const waiting = e.y - h.y < 160 && this.speed < 30;
      if (h.stuck <= 0 || (waiting && h.stuck < 2200)) {
        h.stuck = 0;
        h.fallen = false;
        this.puff(h.x, h.y);
      }
    } else if (this.ready) {
      const tx = laneTarget(this.trailPts, h.y + 40, e.x);
      h.x += Phaser.Math.Clamp(tx - h.x, -1, 1) * 110 * sec;
      const want = inTrees || h.y > TREES_FROM ? 200 : Math.min(150, this.speed + (gap > 90 ? 50 : 0));
      h.y = Math.min(h.y + want * sec, e.y - 26);
      for (const p of this.powder) {
        if (!p.used && Math.abs(p.y - h.y) < 10) {
          p.used = true;
          h.x = p.x;
          h.stuck = 6500;
          h.fallen = true;
          this.puff(h.x, h.y);
          Overlay.bubble('him', Phaser.Utils.Array.GetRandom(CONTENT.sugarbowl.himStuck) as string, 'say', 3000);
        }
      }
      if (!this.screamed && h.y > TREES_FROM + 10) {
        this.screamed = true;
        Sfx.scream();
        Overlay.bubble('him', CONTENT.sugarbowl.scream, 'say', 2200);
        Overlay.toast(CONTENT.sugarbowl.treeToast, 3000);
      }
    }
    this.setSkier(h, 0);

    // Arkhip: steady, waits with her when he is stuck
    const a = this.arkhip;
    if (this.ready) {
      const ax = Phaser.Math.Clamp(laneTarget(this.trailPts, a.y + 40, e.x) + 30, 24, W - 24);
      a.x += Phaser.Math.Clamp(ax - a.x, -1, 1) * 120 * sec;
      a.y = Math.min(a.y + (h.stuck > 0 ? 0 : 170) * sec, e.y - 14);
    }
    this.setSkier(a, 0);

    const ep = WorldManager.toScreen(this, e.x, e.y - 30);
    Overlay.placeBubble('elsie', ep.x, ep.y);
    const hp = WorldManager.toScreen(this, h.x, h.y - 30);
    Overlay.placeBubble('him', hp.x, hp.y);
    Overlay.setObjective(this.ended ? null : h.stuck > 0 ? 'He is stuck in the powder. Stop and wait (hold W / up).' : 'Ski down to the lodge. Wait for the others when they fall.');

    if (!this.ended && e.y > LODGE_Y - 30) void this.finish();
  }

  /** TEMP QA skip: straight to the lodge. */
  qaSkip(): void {
    if (!this.ended) void this.finish();
  }

  private async finish(): Promise<void> {
    this.ended = true;
    Overlay.clearBubbles();
    Sfx.chime();
    await new Promise((r) => this.time.delayedCall(1500, r));
    InventoryManager.add('sick-day-tissues');
    await Overlay.card({ title: 'Sugar Bowl', text: CONTENT.sugarbowl.endCard, button: 'Back to the yard' });
    WorldManager.go(this, 'Backyard', { from: 'sugarbowl' }, 900);
  }
}

/** x position of her tracks at a given y (so the others follow her line), or her current x. */
function laneTarget(trail: Array<{ x: number; y: number }>, y: number, fallback: number): number {
  for (let i = trail.length - 1; i >= 0; i--) if (trail[i].y <= y) return trail[i].x;
  return fallback;
}
