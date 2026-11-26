import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { Player } from '../entities/Player';
import { Companion } from '../entities/Companion';
import { type Interactable, nearestInteractable } from '../entities/Interactable';
import { DarkOverlay, type Light } from '../lighting/DarkOverlay';
import { EyeField } from '../lighting/Eyes';
import { InputManager } from '../systems/InputManager';
import { QuestManager } from '../systems/QuestManager';
import { InventoryManager } from '../systems/InventoryManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { Overlay } from '../ui/Overlay';
import { TreeFader } from '../systems/TreeFader';

/**
 * Level 1: the Pogonip night walk.
 * Route (from the brief): dorms by Cowell College -> east -> loop north toward Merrill ->
 * winding trail down into the forest -> east through dense trees -> open meadow near the Pogonip Clubhouse.
 * Return the same way. The shape is stylized from that description, not traced from a map.
 */

const WORLD_W = 1640;
const WORLD_H = 1000;
const TRAIL_HALF = 19;

const ROUTE: Array<[number, number]> = [
  [150, 770], // 0 dorms by Cowell
  [360, 790], // 1 east
  [520, 650], // 2 loop north
  [560, 430], // 3
  [500, 270], // 4 toward Merrill
  [640, 200], // 5 trail starts down into the forest
  [790, 300], // 6
  [720, 440], // 7
  [870, 540], // 8
  [990, 470], // 9
  [1120, 560], // 10 dense trees
  [1260, 500], // 11
  [1360, 580], // 12 trees open up
];
const MEADOW = { x: 1480, y: 575, r: 150 };
const PLAZA = { x: 150, y: 765, r: 54 };
const HAY = { x: 1500, y: 585 };

/** Waypoint index -> location name shown when first reached. */
const MILESTONES: Record<number, keyof typeof CONTENT.pogonip.waypoints> = {
  0: 'start',
  3: 'merrill',
  5: 'forest',
  10: 'deep',
};

type Phase = 'there' | 'meadow' | 'back' | 'done';

function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): { d: number; x: number; y: number; t: number } {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Phaser.Math.Clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1) : 0;
  const x = ax + dx * t;
  const y = ay + dy * t;
  return { d: Math.hypot(px - x, py - y), x, y, t };
}

export class PogonipScene extends Phaser.Scene {
  private player!: Player;
  private him!: Companion;
  private dark!: DarkOverlay;
  private eyes!: EyeField;
  private backEyes: EyeField | null = null;
  private phase: Phase = 'there';
  private idleSec = 0;
  private lightR = 50;
  private flickerTimer = 0;
  private flickerDip = 1;
  private reached = -1;
  private thoughtTimer = 6000;
  private chatTimer = 3500;
  private howlTimer = 9000;
  private rustleTimer = 4000;
  private interactables: Interactable[] = [];
  private lamps: Light[] = [];
  private ready = false;
  private meadowShown = false;

  private fader = new TreeFader();

  constructor() {
    super('Pogonip');
  }

  create(): void {
    this.fader = new TreeFader();
    this.phase = 'there';
    this.reached = -1;
    this.ready = false;
    this.meadowShown = false;
    this.backEyes = null;
    this.interactables = [];
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.setBackgroundColor('#0b120d');
    WorldManager.bindZoom(this, 260);
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);

    this.drawWorld();

    this.player = new Player(this, ROUTE[0][0] + 10, ROUTE[0][1] + 4);
    this.player.speed = 74;
    this.him = new Companion(this, ROUTE[0][0] - 8, ROUTE[0][1] + 2);

    this.dark = new DarkOverlay(this);
    this.eyes = new EyeField(this, this.eyePositions(4, 12, 46, 1));

    this.interactables.push({
      x: HAY.x,
      y: HAY.y + 8,
      radius: 34,
      label: () => (this.phase === 'meadow' ? 'Lie down on the hay and look up' : null),
      action: () => this.lookUp(),
    });

    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.fadeIn(900, 0, 0, 0);
    Sfx.loop('night', 0.55);
    void this.intro();
  }

  private async intro(): Promise<void> {
    await Overlay.card({ title: CONTENT.pogonip.introCard.title, text: CONTENT.pogonip.introCard.text, button: "Let's go", night: true });
    Overlay.toast(CONTENT.pogonip.tip, 4500);
    this.ready = true;
  }

  // ---------- world ----------

  private drawWorld(): void {
    const g = this.add.graphics().setDepth(-100);
    g.fillStyle(0x16241a).fillRect(0, 0, WORLD_W, WORLD_H);
    const rnd = new Phaser.Math.RandomDataGenerator(['pogonip']);
    g.fillStyle(0x1b2c1f);
    for (let i = 0; i < 900; i++) g.fillCircle(rnd.between(0, WORLD_W), rnd.between(0, WORLD_H), rnd.between(2, 6));

    // campus: plaza and dorm building by Cowell
    g.fillStyle(0x3a3d40).fillCircle(PLAZA.x, PLAZA.y, PLAZA.r + 10);
    g.fillStyle(0x2f3235).fillRect(30, 610, 230, 120);
    g.fillStyle(0x45413b).fillRect(36, 616, 218, 96);
    g.fillStyle(0x58524a).fillRect(36, 696, 218, 16);
    g.fillStyle(0xffd27a);
    for (let x = 52; x < 250; x += 30) {
      g.fillRect(x, 630, 12, 10);
      if ((x / 30) % 2 < 1) g.fillRect(x, 660, 12, 10);
    }
    this.lamps.push({ x: 120, y: 650, r: 40 }, { x: 230, y: 650, r: 30 }, { x: PLAZA.x + 40, y: PLAZA.y - 20, r: 70 });
    // lamp post
    g.fillStyle(0x222222).fillRect(PLAZA.x + 38, PLAZA.y - 50, 3, 32);
    g.fillStyle(0xfff0b0).fillCircle(PLAZA.x + 39.5, PLAZA.y - 52, 4);
    this.add
      .text(145, 600, 'Cowell College', { fontFamily: 'Baloo 2', fontSize: '24px', color: '#ffe9b0', stroke: '#1a1408', strokeThickness: 4 })
      .setOrigin(0.5, 1)
      .setScale(0.45)
      .setDepth(600);

    // meadow
    g.fillStyle(0x2c3f25).fillEllipse(MEADOW.x, MEADOW.y, MEADOW.r * 2.3, MEADOW.r * 2);
    g.fillStyle(0x34492b);
    for (let i = 0; i < 260; i++) {
      const a = rnd.frac() * Math.PI * 2;
      const r = Math.sqrt(rnd.frac()) * MEADOW.r;
      g.fillRect(MEADOW.x + Math.cos(a) * r * 1.15, MEADOW.y + Math.sin(a) * r, 1.5, 4);
    }
    // Pogonip Clubhouse, a dark silhouette at the meadow's north edge
    g.fillStyle(0x221f1c).fillRect(1430, 380, 130, 46);
    g.fillStyle(0x2c2824).fillTriangle(1420, 382, 1570, 382, 1495, 340);
    this.add
      .text(1495, 336, 'Pogonip Clubhouse', { fontFamily: 'Baloo 2', fontSize: '24px', color: '#cbbf9f', stroke: '#111', strokeThickness: 4 })
      .setOrigin(0.5, 1)
      .setScale(0.4)
      .setDepth(430);

    // trail
    const t = this.add.graphics().setDepth(-80);
    const pts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < ROUTE.length - 1; i++) {
      const [ax, ay] = ROUTE[i];
      const [bx, by] = ROUTE[i + 1];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
      for (let k = 0; k < n; k++) pts.push(new Phaser.Math.Vector2(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n));
    }
    pts.push(new Phaser.Math.Vector2(MEADOW.x - 40, MEADOW.y));
    t.fillStyle(0x4a3c2b);
    pts.forEach((p) => t.fillCircle(p.x, p.y, TRAIL_HALF + 2));
    t.fillStyle(0x5d4c37);
    pts.forEach((p) => t.fillCircle(p.x, p.y, TRAIL_HALF - 6));
    t.fillStyle(0x6b5a42);
    pts.forEach((p, i) => {
      if (i % 7 === 0) t.fillCircle(p.x + rnd.between(-6, 6), p.y + rnd.between(-6, 6), 1.6);
    });
    // campus section is paved
    t.fillStyle(0x3a3d40);
    pts.slice(0, 120).forEach((p) => t.fillCircle(p.x, p.y, TRAIL_HALF - 2));

    // signs
    this.sign(ROUTE[4][0] + 30, ROUTE[4][1] - 6, 'Merrill College →');
    this.sign(ROUTE[5][0] + 14, ROUTE[5][1] - 26, 'Pogonip trail');
    this.sign(ROUTE[12][0] - 20, ROUTE[12][1] - 30, 'Meadow');

    // hay bale in the meadow
    this.add.image(HAY.x, HAY.y, 'hay').setOrigin(0.5, 0.85).setDepth(HAY.y);

    // trees everywhere except the trail, the meadow and campus
    for (let y = 0; y < WORLD_H + 40; y += 30) {
      for (let x = 0; x < WORLD_W; x += 34) {
        const tx = x + rnd.between(-14, 14);
        const ty = y + rnd.between(-10, 10);
        if (this.distToTrail(tx, ty) < 36) continue;
        if (Math.hypot((tx - MEADOW.x) / 1.15, ty - MEADOW.y) < MEADOW.r + 14) continue;
        if (tx < 280 && ty > 580) continue;
        if (tx > 1400 && ty > 320 && ty < 440) continue;
        const deep = tx > 600;
        if (!deep && rnd.frac() < 0.35) continue;
        const key = rnd.frac() < (deep ? 0.6 : 0.3) ? 'pine-night' : 'oak-night';
        this.fader.add(this.add.image(tx, ty, key).setOrigin(0.5, 0.95).setDepth(ty).setScale(rnd.realInRange(0.8, 1.1)));
      }
    }
  }

  private sign(x: number, y: number, text: string): void {
    this.add.image(x, y, 'sign').setOrigin(0.5, 1).setDepth(y);
    this.add
      .text(x, y - 36, text, { fontFamily: 'Baloo 2', fontSize: '22px', color: '#f3e3c0', stroke: '#1a1408', strokeThickness: 4 })
      .setOrigin(0.5, 1)
      .setScale(0.4)
      .setDepth(y + 1);
  }

  private distToTrail(x: number, y: number): number {
    let best = Infinity;
    for (let i = 0; i < ROUTE.length - 1; i++) {
      const s = segDist(x, y, ROUTE[i][0], ROUTE[i][1], ROUTE[i + 1][0], ROUTE[i + 1][1]);
      if (s.d < best) best = s.d;
    }
    const s = segDist(x, y, ROUTE[ROUTE.length - 1][0], ROUTE[ROUTE.length - 1][1], MEADOW.x - 40, MEADOW.y);
    return Math.min(best, s.d);
  }

  /** Eye positions in the trees beside the trail between two waypoints. */
  private eyePositions(from: number, to: number, spacing: number, seed: number): Array<{ x: number; y: number }> {
    const rnd = new Phaser.Math.RandomDataGenerator([`eyes${seed}`]);
    const out: Array<{ x: number; y: number }> = [];
    for (let i = from; i < to; i++) {
      const [ax, ay] = ROUTE[i];
      const [bx, by] = ROUTE[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const nx = -(by - ay) / len;
      const ny = (bx - ax) / len;
      for (let s = rnd.between(0, spacing); s < len; s += spacing + rnd.between(-10, 20)) {
        const side = rnd.frac() < 0.5 ? -1 : 1;
        const off = rnd.between(60, 150) * side;
        const x = ax + ((bx - ax) * s) / len + nx * off;
        const y = ay + ((by - ay) * s) / len + ny * off;
        if (Math.hypot(x - MEADOW.x, y - MEADOW.y) < MEADOW.r + 20) continue;
        if (this.distToTrail(x, y) < 50) continue;
        out.push({ x, y });
      }
    }
    return out;
  }

  /** Keep the player on the trail, the campus plaza, or the meadow. */
  private clampPlayer(): void {
    const p = this.player;
    const inCircle = (c: { x: number; y: number; r: number }, sx = 1) => Math.hypot((p.x - c.x) / sx, p.y - c.y) <= c.r;
    if (inCircle(MEADOW, 1.15) || inCircle(PLAZA)) return;
    let best = { d: Infinity, x: p.x, y: p.y };
    const segs: Array<[number, number, number, number]> = [];
    for (let i = 0; i < ROUTE.length - 1; i++) segs.push([ROUTE[i][0], ROUTE[i][1], ROUTE[i + 1][0], ROUTE[i + 1][1]]);
    segs.push([ROUTE[ROUTE.length - 1][0], ROUTE[ROUTE.length - 1][1], MEADOW.x - 40, MEADOW.y]);
    for (const [ax, ay, bx, by] of segs) {
      const s = segDist(p.x, p.y, ax, ay, bx, by);
      if (s.d < best.d) best = s;
    }
    if (best.d > TRAIL_HALF) {
      const k = TRAIL_HALF / best.d;
      p.x = best.x + (p.x - best.x) * k;
      p.y = best.y + (p.y - best.y) * k;
    }
  }

  /** Index of the furthest waypoint the player is near. */
  private checkMilestones(): void {
    for (let i = this.reached + 1; i < ROUTE.length; i++) {
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, ROUTE[i][0], ROUTE[i][1]) < 40) {
        this.reached = i;
        const m = MILESTONES[i];
        if (m && this.phase === 'there') Overlay.toast(CONTENT.pogonip.waypoints[m], 3000);
      } else break;
    }
  }

  // ---------- story beats ----------

  private async arriveMeadow(): Promise<void> {
    this.meadowShown = true;
    this.phase = 'meadow';
    Overlay.toast(CONTENT.pogonip.waypoints.meadow, 3000);
    this.ready = false;
    await Overlay.dialogue([CONTENT.pogonip.meadowArrive]);
    this.ready = true;
  }

  private lookUp(): void {
    this.ready = false;
    this.player.setVelocity(0, 0);
    Overlay.clearBubbles();
    Overlay.setPrompt(null);
    this.cameras.main.fadeOut(700, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      Sfx.stopLoop('night');
      this.scene.pause();
      this.scene.launch('Sky');
      this.scene.get('Sky').events.once('skyDone', () => this.headBack());
    });
  }

  private headBack(): void {
    this.scene.stop('Sky');
    this.scene.resume();
    this.cameras.main.fadeIn(800, 0, 0, 0);
    Sfx.loop('night', 0.6);
    this.phase = 'back';
    this.player.setPosition(HAY.x - 40, HAY.y + 16);
    this.him.warp(HAY.x - 58, HAY.y + 18);
    this.backEyes = new EyeField(this, this.eyePositions(2, 12, 36, 2));
    this.thoughtTimer = 2500;
    Overlay.toast('Time to head back to the dorms...', 3500);
    this.ready = true;
  }

  private async finish(): Promise<void> {
    this.phase = 'done';
    this.ready = false;
    this.player.setVelocity(0, 0);
    Overlay.clearBubbles();
    Overlay.toast(CONTENT.pogonip.backHome, 2500);
    Sfx.chime();
    await Overlay.card({ title: 'Made it back', text: CONTENT.pogonip.endCard, button: 'Next', night: true });
    QuestManager.set('pogonipDone');
    InventoryManager.add('pogonip-star');
    await Overlay.card({ title: CONTENT.riddle2.title, riddle: CONTENT.riddle2.text, after: CONTENT.riddle2.after, button: 'Back to the yard', night: true });
    WorldManager.go(this, 'Backyard', { from: 'pogonip' }, 1000);
  }

  // ---------- frame ----------

  private say(key: 'elsie' | 'him', lines: string[], kind: 'say' | 'thought'): void {
    if (Overlay.isOpen()) return;
    const text = Phaser.Utils.Array.GetRandom(lines) as string;
    Overlay.bubble(key, text, kind, 3200);
  }

  update(_t: number, dt: number): void {
    if (!this.player) return;
    const move = this.ready && !Overlay.isOpen() ? InputManager.move() : { x: 0, y: 0 };
    this.player.drive(move, dt);
    this.clampPlayer();
    this.fader.update([this.player, this.him]);
    this.him.follow(this.player, dt);

    this.idleSec = this.player.moving ? 0 : this.idleSec + dt / 1000;
    const dist = this.him.distanceTo(this.player);
    const together = dist < 34;
    const closeness = Phaser.Math.Clamp(1 - (dist - 20) / 50, 0, 1);
    const inMeadow = Math.hypot((this.player.x - MEADOW.x) / 1.15, this.player.y - MEADOW.y) < MEADOW.r;

    // light radius
    let target = (this.phase === 'back' ? 40 : 46) + 36 * closeness;
    if (inMeadow) target = 120;
    if (this.phase === 'back') {
      this.flickerTimer -= dt;
      if (this.flickerTimer <= 0) {
        this.flickerTimer = Phaser.Math.Between(700, 2600);
        this.flickerDip = Math.random() < 0.5 ? Phaser.Math.FloatBetween(0.35, 0.7) : 1;
        if (this.flickerDip < 1) this.time.delayedCall(Phaser.Math.Between(80, 220), () => (this.flickerDip = 1));
      }
      target *= this.flickerDip * (0.94 + Math.random() * 0.06);
    }
    this.lightR = Phaser.Math.Linear(this.lightR, target, Math.min(1, dt / 160));
    this.dark.alpha = Phaser.Math.Linear(this.dark.alpha, inMeadow ? 0.72 : 1, Math.min(1, dt / 600));
    this.dark.update([{ x: this.player.x, y: this.player.y - 10, r: this.lightR }, ...this.lamps]);

    // eyes
    const ctx = { player: this.player, lightRadius: this.lightR, idleSec: this.idleSec, together, boldness: this.phase === 'back' ? 1 : 0.3 };
    let seen = this.eyes.update(ctx, dt);
    if (this.backEyes) seen += this.backEyes.update(ctx, dt);

    // sounds in the forest
    const inForest = this.reached >= 4 && !inMeadow;
    if (this.ready && inForest) {
      this.rustleTimer -= dt;
      if (this.rustleTimer <= 0) {
        this.rustleTimer = Phaser.Math.Between(2500, 7000) * (this.phase === 'back' ? 0.6 : 1);
        Sfx.rustle(Math.random() * 2 - 1, 0.3);
      }
      this.howlTimer -= dt;
      if (this.howlTimer <= 0) {
        this.howlTimer = Phaser.Math.Between(16000, 30000);
        Sfx.howl(Math.random() * 1.6 - 0.8);
        if (!Overlay.hasBubble('elsie')) this.say('elsie', ['was that a coyote?'], 'thought');
      }
    }

    // thought and chat bubbles
    if (this.ready && this.phase !== 'meadow' && this.phase !== 'done') {
      this.thoughtTimer -= dt;
      this.chatTimer -= dt;
      const scared = seen > 0 || this.idleSec > 1.5;
      if (this.thoughtTimer <= 0 && (scared || this.thoughtTimer < -6000) && !Overlay.hasBubble('him') && this.reached >= 2) {
        this.say('elsie', this.phase === 'back' ? CONTENT.pogonip.backThoughts : CONTENT.pogonip.elsieThoughts, 'thought');
        this.thoughtTimer = Phaser.Math.Between(6000, 9000);
        this.chatTimer = Math.max(this.chatTimer, 3800);
      }
      if (this.chatTimer <= 0 && !Overlay.hasBubble('elsie')) {
        this.say('him', this.phase === 'back' ? CONTENT.pogonip.backChatter : CONTENT.pogonip.companionChatter, 'say');
        this.chatTimer = Phaser.Math.Between(8000, 12000);
        this.thoughtTimer = Math.max(this.thoughtTimer, 3600);
      }
    }
    const ep = WorldManager.toScreen(this, this.player.x, this.player.y - 30);
    Overlay.placeBubble('elsie', ep.x, ep.y);
    const hp = WorldManager.toScreen(this, this.him.x, this.him.y - 30);
    Overlay.placeBubble('him', hp.x, hp.y);

    this.checkMilestones();
    if (this.phase === 'there' && !this.meadowShown && inMeadow) void this.arriveMeadow();
    if (this.phase === 'back' && Phaser.Math.Distance.Between(this.player.x, this.player.y, PLAZA.x, PLAZA.y) < 40) void this.finish();

    if (!this.ready || Overlay.isOpen() || WorldManager.busy) {
      Overlay.setPrompt(null);
      return;
    }
    const near = nearestInteractable(this.interactables, this.player.x, this.player.y);
    Overlay.setPrompt(near ? near.label() : null);
    if (near && InputManager.consumeInteract()) void near.action();
  }
}
