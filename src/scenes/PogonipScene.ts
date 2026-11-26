import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { POGONIP_MAP as MAP } from '../data/pogonipMap';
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
import { Polyline, bbox, pointInPoly, segDist, type Pt } from '../systems/geom';
import { bakeLayers } from '../systems/bake';
import { ObjectManager } from '../systems/ObjectManager';

/**
 * Level 1: the Pogonip night walk.
 * The map, route, buildings, meadows and streams come from OpenStreetMap (src/data/pogonipMap.ts):
 * dorms by Cowell College -> east -> north up the Rincon Trail toward Merrill -> Spring Box / Spring Trail
 * down through the forest -> Brayshaw and Prairie Trail east -> the open Pogonip Meadow near the Clubhouse.
 */

const TRAIL_HALF = 18;
const ROUTE = new Polyline(MAP.route);
const START = { x: MAP.route[0][0], y: MAP.route[0][1] };
const END = { x: MAP.route[MAP.route.length - 1][0], y: MAP.route[MAP.route.length - 1][1] };
const PLAZA_R = 46;
const CLUBHOUSE = MAP.labels.find((l) => l.text === 'Pogonip Clubhouse') ?? { x: END.x + 300, y: END.y };

function markS(name: string, fallback: number): number {
  const m = MAP.trailMarks.find((t) => t.name === name);
  return m ? ROUTE.nearest(m.x, m.y).s : fallback;
}
const S_COOLIDGE = markS('Coolidge Drive', ROUTE.length * 0.2);
const S_RINCON = markS('Rincon Trail', ROUTE.length * 0.25);
const S_SPRINGBOX = markS('Spring Box Trail', ROUTE.length * 0.45);
const S_SPRING = markS('Spring Trail', ROUTE.length * 0.65);

/** The hay bale sits a little way into the meadow, toward the Clubhouse. */
const HAY = (() => {
  const dx = CLUBHOUSE.x - END.x;
  const dy = CLUBHOUSE.y - END.y;
  const d = Math.hypot(dx, dy) || 1;
  for (const k of [150, 110, 80, 50]) {
    const x = END.x + (dx / d) * k;
    const y = END.y + (dy / d) * k;
    if (pointInPoly(x, y, MAP.meadow)) return { x, y };
  }
  return { x: END.x + 40, y: END.y };
})();
const MEADOW_REACH = 340;

type Phase = 'there' | 'meadow' | 'back' | 'done';

interface Milestone {
  s: number;
  text: string;
}

export class PogonipScene extends Phaser.Scene {
  private player!: Player;
  private him!: Companion;
  private dark!: DarkOverlay;
  private eyes!: EyeField;
  private backEyes: EyeField | null = null;
  private arms!: Phaser.GameObjects.Graphics;
  private phase: Phase = 'there';
  private idleSec = 0;
  private lightR = 50;
  private flickerTimer = 0;
  private flickerDip = 1;
  private progress = 0;
  private milestones: Milestone[] = [];
  private thoughtTimer = 6000;
  private chatTimer = 3500;
  private howlTimer = 9000;
  private rustleTimer = 4000;
  private gazeTimer = 16000;
  private stepTimer = 0;
  private heartTimer = 0;
  private interactables: Interactable[] = [];
  private lamps: Light[] = [];
  private ready = false;
  private meadowShown = false;
  private lying = false;
  private objects!: ObjectManager;
  private fader = new TreeFader();

  constructor() {
    super('Pogonip');
  }

  create(): void {
    this.fader = new TreeFader();
    this.phase = 'there';
    this.progress = 0;
    this.ready = false;
    this.meadowShown = false;
    this.lying = false;
    this.backEyes = null;
    this.interactables = [];
    this.lamps = [];
    this.gazeTimer = 16000;
    this.milestones = [
      { s: 0, text: CONTENT.pogonip.waypoints.start },
      { s: S_RINCON + (S_SPRINGBOX - S_RINCON) * 0.4, text: CONTENT.pogonip.waypoints.merrill },
      { s: S_SPRINGBOX, text: CONTENT.pogonip.waypoints.forest },
      { s: S_SPRING, text: CONTENT.pogonip.waypoints.deep },
    ];
    this.cameras.main.setBounds(0, 0, MAP.width, MAP.height);
    this.cameras.main.setBackgroundColor('#0b120d');
    WorldManager.bindZoom(this, 260);
    this.physics.world.setBounds(0, 0, MAP.width, MAP.height);

    this.drawWorld();

    const a = ROUTE.at(6);
    this.player = new Player(this, a.x, a.y);
    // A careful pace in the dark.
    this.player.speed = 64;
    this.him = new Companion(this, a.x - 10, a.y + 4);
    this.arms = this.add.graphics();

    this.objects = new ObjectManager(this, 'Pogonip', this.player, null, { start: START, hay: HAY });
    this.interactables.push(...this.objects.interactables());
    this.dark = new DarkOverlay(this);
    this.eyes = new EyeField(this, this.eyePositions(S_RINCON, ROUTE.length, 44, 1));

    this.interactables.push({
      x: HAY.x,
      y: HAY.y + 8,
      radius: 36,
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
    const rnd = new Phaser.Math.RandomDataGenerator(['pogonip']);
    const g = this.add.graphics().setDepth(-100);
    g.fillStyle(0x15221a).fillRect(0, 0, MAP.width, MAP.height);
    g.fillStyle(0x1a291f);
    for (let i = 0; i < 1600; i++) g.fillCircle(rnd.between(0, MAP.width), rnd.between(0, MAP.height), rnd.between(2, 7));

    const poly = (pts: readonly Pt[]) => pts.map(([x, y]) => new Phaser.Math.Vector2(x, y));
    for (const w of MAP.woods) g.fillStyle(0x111c15).fillPoints(poly(w), true);
    for (const gr of MAP.grass) g.fillStyle(0x24361f).fillPoints(poly(gr), true);
    g.fillStyle(0x2b4024).fillPoints(poly(MAP.meadow), true);
    // grass tufts in the meadow
    const mb = bbox(MAP.meadow);
    g.fillStyle(0x34492b);
    for (let i = 0; i < 2600; i++) {
      const x = rnd.between(mb.x0, mb.x1);
      const y = rnd.between(mb.y0, mb.y1);
      if (pointInPoly(x, y, MAP.meadow)) g.fillRect(x, y, 1.5, 4);
    }

    const lines = (list: readonly (readonly Pt[])[], width: number, color: number, alpha = 1) => {
      g.lineStyle(width, color, alpha);
      for (const l of list) {
        g.beginPath();
        g.moveTo(l[0][0], l[0][1]);
        for (let i = 1; i < l.length; i++) g.lineTo(l[i][0], l[i][1]);
        g.strokePath();
      }
    };
    lines(MAP.streams, 3, 0x1c3443);
    lines(MAP.roads, 12, 0x2e3134);
    lines(MAP.paths, 4, 0x3a2f23, 0.9);

    // the route itself
    const t = this.add.graphics();
    const steps = Math.ceil(ROUTE.length / 4);
    const samples: Array<{ x: number; y: number; s: number }> = [];
    for (let i = 0; i <= steps; i++) {
      const s = (i / steps) * ROUTE.length;
      const p = ROUTE.at(s);
      samples.push({ x: p.x, y: p.y, s });
    }
    for (const p of samples) t.fillStyle(p.s < S_COOLIDGE ? 0x35383b : 0x4a3c2b).fillCircle(p.x, p.y, TRAIL_HALF + 2);
    for (const p of samples) t.fillStyle(p.s < S_COOLIDGE ? 0x404346 : 0x5d4c37).fillCircle(p.x, p.y, TRAIL_HALF - 6);
    t.fillStyle(0x6b5a42);
    samples.forEach((p, i) => {
      if (p.s > S_COOLIDGE && i % 6 === 0) t.fillCircle(p.x + rnd.between(-7, 7), p.y + rnd.between(-7, 7), 1.6);
    });
    t.fillStyle(0x404346).fillCircle(START.x, START.y, PLAZA_R);

    // campus buildings (Cowell, Stevenson, Merrill...) with some lit windows
    const bg = this.add.graphics();
    for (const b of MAP.buildings) {
      const bb = bbox(b.poly);
      const isClub = b.name === 'Clubhouse';
      bg.fillStyle(isClub ? 0x2a241e : 0x2b2a2c).fillPoints(poly(b.poly), true);
      bg.lineStyle(1.5, isClub ? 0x3d342b : 0x3b3a3d).strokePoints(poly(b.poly), true);
      const near = Math.hypot((bb.x0 + bb.x1) / 2 - START.x, (bb.y0 + bb.y1) / 2 - START.y) < 520;
      const w = bb.x1 - bb.x0;
      const h = bb.y1 - bb.y0;
      if ((near || isClub) && w > 14 && h > 10) {
        for (let k = 0; k < Math.min(6, Math.floor((w * h) / 250)); k++) {
          const x = rnd.between(bb.x0 + 3, bb.x1 - 6);
          const y = rnd.between(bb.y0 + 3, bb.y1 - 5);
          if (!pointInPoly(x, y, b.poly) || rnd.frac() < 0.4) continue;
          bg.fillStyle(0xffd27a, 0.9).fillRect(x, y, 4, 3);
          if (this.lamps.length < 30 && rnd.frac() < 0.35) this.lamps.push({ x: x + 2, y: y + 2, r: 16 });
        }
      }
    }
    // path lamps along the campus part of the walk
    for (let s = 20; s < S_COOLIDGE + 40; s += 95) {
      const p = ROUTE.at(s);
      const side = Math.floor(s / 95) % 2 ? 1 : -1;
      const lx = p.x - p.dy * 16 * side;
      const ly = p.y + p.dx * 16 * side;
      t.fillStyle(0x1c1c1c).fillRect(lx - 1, ly - 18, 2.5, 18);
      const bulb = this.add.image(lx, ly - 19, 'glow').setScale(0.35).setTint(0xfff0b0).setDepth(6000);
      bulb.setAlpha(0.9);
      this.lamps.push({ x: lx, y: ly - 4, r: 54 });
    }
    bakeLayers(this, [g, t, bg], MAP.width, MAP.height, -100);

    // labels from the map
    for (const l of MAP.labels) {
      if (l.text === 'Pogonip Meadow') continue;
      this.add
        .text(l.x, l.y - 18, l.text, { fontFamily: 'Baloo 2', fontSize: '24px', color: '#ffe9b0', stroke: '#1a1408', strokeThickness: 5 })
        .setOrigin(0.5, 1)
        .setScale(0.5)
        .setDepth(l.y + 200);
    }
    // trail signs with the real trail names
    for (const m of MAP.trailMarks) {
      const n = ROUTE.nearest(m.x, m.y);
      // Pick the spot beside the trail that is furthest from any part of the route.
      let best = { x: m.x, y: m.y + 30, d: -1 };
      for (const ds of [6, 20, -10]) {
        const p = ROUTE.at(n.s + ds);
        for (const side of [1, -1]) {
          const x = p.x - p.dy * 32 * side;
          const y = p.y + p.dx * 32 * side;
          const d = ROUTE.nearest(x, y).d;
          if (d > best.d) best = { x, y, d };
        }
      }
      this.sign(best.x, best.y, m.name);
    }

    // hay bale in the meadow
    this.add.image(HAY.x, HAY.y, 'hay').setOrigin(0.5, 0.85).setDepth(HAY.y);

    this.placeTrees(rnd);
  }

  private placeTrees(rnd: Phaser.Math.RandomDataGenerator): void {
    const grassBoxes = [...MAP.grass, MAP.meadow].map((p) => ({ p, b: bbox(p) }));
    const bldBoxes = MAP.buildings.map((b) => bbox(b.poly));
    const lineBoxes = [...MAP.roads, ...MAP.paths].map((p) => ({ p, b: bbox(p) }));
    const nearLine = (x: number, y: number, r: number) => {
      for (const { p, b } of lineBoxes) {
        if (x < b.x0 - r || x > b.x1 + r || y < b.y0 - r || y > b.y1 + r) continue;
        for (let i = 0; i < p.length - 1; i++) if (segDist(x, y, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]).d < r) return true;
      }
      return false;
    };
    for (let y = 0; y < MAP.height + 40; y += 26) {
      for (let x = 0; x < MAP.width; x += 30) {
        const tx = x + rnd.between(-12, 12);
        const ty = y + rnd.between(-9, 9);
        if (ROUTE.nearest(tx, ty).d < 34) continue;
        if (Math.hypot(tx - START.x, ty - START.y) < PLAZA_R + 30) continue;
        if (grassBoxes.some(({ p, b }) => tx > b.x0 && tx < b.x1 && ty > b.y0 && ty < b.y1 && pointInPoly(tx, ty, p))) {
          if (rnd.frac() > 0.03) continue; // a lone tree in the grass now and then
        }
        if (bldBoxes.some((b) => tx > b.x0 - 8 && tx < b.x1 + 8 && ty > b.y0 - 4 && ty < b.y1 + 30)) continue;
        if (nearLine(tx, ty, 14)) continue;
        const campus = Math.hypot(tx - START.x, ty - START.y) < 480;
        if (campus && rnd.frac() < 0.45) continue;
        const key = rnd.frac() < (campus ? 0.35 : 0.62) ? 'pine-night' : 'oak-night';
        this.fader.add(this.add.image(tx, ty, key).setOrigin(0.5, 0.95).setDepth(ty).setScale(rnd.realInRange(0.8, 1.12)));
      }
    }
  }

  private sign(x: number, y: number, text: string): void {
    this.add.image(x, y, 'sign').setOrigin(0.5, 1).setDepth(y);
    this.add
      .text(x, y - 36, text, { fontFamily: 'Baloo 2', fontSize: '22px', color: '#f3e3c0', stroke: '#1a1408', strokeThickness: 5 })
      .setOrigin(0.5, 1)
      .setScale(0.45)
      .setDepth(y + 1);
  }

  private inMeadow(x: number, y: number): boolean {
    return Math.hypot(x - HAY.x, y - HAY.y) < MEADOW_REACH && pointInPoly(x, y, MAP.meadow);
  }

  /** Eye positions in the trees beside the trail between two arc-lengths. */
  private eyePositions(from: number, to: number, spacing: number, seed: number): Array<{ x: number; y: number }> {
    const rnd = new Phaser.Math.RandomDataGenerator([`eyes${seed}`]);
    const out: Array<{ x: number; y: number }> = [];
    for (let s = from; s < to; s += spacing + rnd.between(-10, 18)) {
      const p = ROUTE.at(s);
      const side = rnd.frac() < 0.5 ? -1 : 1;
      const off = rnd.between(60, 150) * side;
      const x = p.x - p.dy * off;
      const y = p.y + p.dx * off;
      if (this.inMeadow(x, y)) continue;
      if (ROUTE.nearest(x, y).d < 50) continue;
      out.push({ x, y });
    }
    return out;
  }

  /** Keep the player on the trail, the campus plaza, or the meadow. */
  private clampPlayer(): void {
    const p = this.player;
    if (Math.hypot(p.x - START.x, p.y - START.y) <= PLAZA_R) return;
    if (this.inMeadow(p.x, p.y)) return;
    const n = ROUTE.nearest(p.x, p.y);
    if (n.d > TRAIL_HALF) {
      const k = TRAIL_HALF / n.d;
      p.x = n.x + (p.x - n.x) * k;
      p.y = n.y + (p.y - n.y) * k;
    }
  }

  private checkMilestones(): void {
    if (this.phase !== 'there') return;
    while (this.milestones.length && this.progress >= this.milestones[0].s) {
      const m = this.milestones.shift()!;
      Overlay.toast(m.text, 3000);
    }
  }

  // ---------- story beats ----------

  private async arriveMeadow(): Promise<void> {
    this.meadowShown = true;
    this.phase = 'meadow';
    this.him.stargazing = false;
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
    // Lie back on the hay side by side, looking up.
    this.lying = true;
    this.him.stargazing = true;
    for (const [who, dy] of [[this.player, -19], [this.him, -5]] as const) {
      who.setTexture(`${who === this.player ? 'elsie' : 'him'}-down-0`).setFlipX(false);
      who.setOrigin(0.5, 0.5).setPosition(who.x, who.y - 15);
      this.tweens.add({ targets: who, x: HAY.x + 2, y: HAY.y + dy, angle: -90, duration: 700, ease: 'Sine.easeInOut' });
      who.setDepth(HAY.y + 30 + dy);
    }
    this.tweens.add({ targets: this.cameras.main, zoom: this.cameras.main.zoom * 1.4, duration: 1600, ease: 'Sine.easeInOut' });
    this.time.delayedCall(1700, () => this.cameras.main.fadeOut(900, 0, 0, 0));
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      Sfx.stopLoop('night');
      Overlay.setObjective(null);
      this.scene.pause();
      this.scene.launch('Sky');
      this.scene.get('Sky').events.once('skyDone', () => this.headBack());
    });
  }

  private headBack(): void {
    this.scene.stop('Sky');
    this.scene.resume();
    this.lying = false;
    this.him.stargazing = false;
    this.player.setAngle(0).setOrigin(0.5, 0.94);
    this.him.setAngle(0).setOrigin(0.5, 0.94);
    this.cameras.main.setZoom(WorldManager.zoomFor(this, 260));
    this.cameras.main.fadeIn(800, 0, 0, 0);
    Sfx.loop('night', 0.6);
    this.phase = 'back';
    this.player.setPosition(HAY.x - 30, HAY.y + 18);
    this.him.warp(HAY.x - 42, HAY.y + 18);
    this.backEyes = new EyeField(this, this.eyePositions(S_COOLIDGE, ROUTE.length, 34, 2));
    this.thoughtTimer = 2500;
    Overlay.toast('Time to head back to the dorms...', 3500);
    this.ready = true;
  }

  /** TEMP QA skip: jump ahead one task. */
  qaSkip(): void {
    if (WorldManager.busy) return;
    if (this.phase === 'there') {
      this.player.setPosition(HAY.x - 20, HAY.y + 20);
      this.him.warp(HAY.x - 34, HAY.y + 20);
    } else if (this.phase === 'meadow' && this.ready) this.lookUp();
    else if (this.phase === 'back' && this.ready) void this.finish();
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

  private drawArms(dist: number): void {
    this.arms.clear();
    if (dist > 17 || this.him.stargazing) return;
    const left = this.player.x < this.him.x ? this.player : this.him;
    const right = left === this.player ? this.him : this.player;
    const ly = left.y - 9;
    const ry = right.y - 9;
    this.arms.setDepth(Math.max(left.y, right.y) + 0.5);
    this.arms.lineStyle(3, 0x28262d, 1).lineBetween(left.x + 4, ly, (left.x + right.x) / 2, (ly + ry) / 2);
    this.arms.lineStyle(3, 0x3c6390, 1).lineBetween((left.x + right.x) / 2, (ly + ry) / 2, right.x - 4, ry);
  }

  update(_t: number, dt: number): void {
    if (!this.player) return;
    if (this.lying) {
      this.dark.update([{ x: this.player.x, y: this.player.y - 10, r: 120 }]);
      return;
    }
    const move = this.ready && !Overlay.isOpen() ? InputManager.move() : { x: 0, y: 0 };
    this.player.drive(move, dt);
    this.clampPlayer();
    this.fader.update([this.player, this.him]);

    // He stops now and then to look up. If she walks on, the dark closes in.
    if (this.ready && this.phase === 'there' && !Overlay.isOpen()) {
      this.gazeTimer -= dt;
      if (!this.him.stargazing && this.gazeTimer <= 0 && this.progress > S_RINCON) {
        this.him.stargazing = true;
        this.gazeTimer = Phaser.Math.Between(2800, 4200);
        this.say('him', CONTENT.pogonip.companionStargaze, 'say');
      } else if (this.him.stargazing && this.gazeTimer <= 0) {
        this.him.stargazing = false;
        this.gazeTimer = Phaser.Math.Between(18000, 28000);
      }
    }
    this.him.follow(this.player, dt);

    this.idleSec = this.player.moving ? 0 : this.idleSec + dt / 1000;
    const dist = this.him.distanceTo(this.player);
    this.drawArms(dist);
    const together = dist < 30;
    const closeness = Phaser.Math.Clamp(1 - (dist - 18) / 50, 0, 1);
    const inMeadow = this.inMeadow(this.player.x, this.player.y);
    const near = ROUTE.nearest(this.player.x, this.player.y);
    if (this.phase === 'there') this.progress = Math.max(this.progress, near.s);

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
    const view = this.cameras.main.worldView;
    const lamps = this.lamps.filter((l) => l.x > view.x - 60 && l.x < view.right + 60 && l.y > view.y - 60 && l.y < view.bottom + 60);
    this.dark.update([{ x: this.player.x, y: this.player.y - 10, r: this.lightR }, ...lamps]);

    // eyes
    const ctx = { player: this.player, lightRadius: this.lightR, idleSec: this.idleSec, together, boldness: this.phase === 'back' ? 1 : 0.3 };
    let seen = this.eyes.update(ctx, dt);
    if (this.backEyes) seen += this.backEyes.update(ctx, dt);

    // footsteps, and her heartbeat when she is alone in the dark with eyes watching
    if (this.player.moving) {
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = 330;
        Sfx.step(near.s < S_COOLIDGE ? 0.03 : 0.05);
      }
    }
    if (this.ready && seen > 0 && (dist > 40 || this.idleSec > 1.5) && !inMeadow) {
      this.heartTimer -= dt;
      if (this.heartTimer <= 0) {
        this.heartTimer = dist > 60 ? 620 : 850;
        Sfx.heartbeat(0.14);
      }
    } else this.heartTimer = 0;

    // sounds in the forest
    const inForest = near.s > S_RINCON && !inMeadow;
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
      const scared = seen > 0 || this.idleSec > 1.5 || dist > 40;
      if (this.thoughtTimer <= 0 && (scared || this.thoughtTimer < -6000) && !Overlay.hasBubble('him') && near.s > S_COOLIDGE) {
        this.say('elsie', this.phase === 'back' ? CONTENT.pogonip.backThoughts : CONTENT.pogonip.elsieThoughts, 'thought');
        this.thoughtTimer = Phaser.Math.Between(6000, 9000);
        this.chatTimer = Math.max(this.chatTimer, 3800);
      }
      if (this.chatTimer <= 0 && !Overlay.hasBubble('elsie') && !this.him.stargazing) {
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
    if (this.phase === 'back' && Math.hypot(this.player.x - START.x, this.player.y - START.y) < 30) void this.finish();

    Overlay.setObjective(
      this.phase === 'there' ? 'Walk to Pogonip Meadow together.' : this.phase === 'meadow' ? 'Find the hay bale and lie down.' : this.phase === 'back' ? 'Walk back to the dorms.' : null,
    );
    if (!this.ready || Overlay.isOpen() || WorldManager.busy) {
      Overlay.setPrompt(null);
      return;
    }
    const it = nearestInteractable(this.interactables, this.player.x, this.player.y);
    Overlay.setPrompt(it ? it.label() : null);
    if (it && InputManager.consumeInteract()) void it.action();
  }
}
