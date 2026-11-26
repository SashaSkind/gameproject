import Phaser from 'phaser';
import { CONTENT, type DogName } from '../config/content';
import { Player } from '../entities/Player';
import { DogNPC } from '../entities/DogNPC';
import { type Interactable, nearestInteractable } from '../entities/Interactable';
import { DarkOverlay } from '../lighting/DarkOverlay';
import { EyePair } from '../lighting/Eyes';
import { InputManager } from '../systems/InputManager';
import { QuestManager } from '../systems/QuestManager';
import { InventoryManager } from '../systems/InventoryManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { Overlay } from '../ui/Overlay';
import { TreeFader } from '../systems/TreeFader';
import { bakeLayers } from '../systems/bake';
import { ObjectManager } from '../systems/ObjectManager';

/**
 * Finale: down the steps south of the pool to the fence by Moraga Creek.
 * Same darkness as Pogonip, but the glowing eyes belong to the four dogs, who join her one by one.
 */

const WORLD_W = 640;
const WORLD_H = 1300;
const HALF = 20;
const PATH: Array<[number, number]> = [
  [320, 96],
  [330, 200],
  [200, 300],
  [430, 430],
  [240, 560],
  [320, 640], // 5: halfway (envelope 3)
  [430, 720],
  [260, 850],
  [410, 980],
  [320, 1110], // 9: the fence
];
const HALFWAY_Y = 618;
const FENCE_Y = 1150;
const TOP = { x: 320, y: 70, r: 50 };
const BOTTOM = { x: 320, y: 1108, r: 70 };

interface HiddenDog {
  dog: DogNPC;
  eyes: EyePair;
  found: boolean;
  slot: number;
}

/** Each dog hides in the trees just off the steps: [name, path segment, position along it, side]. */
const DOG_SPOTS: Array<[DogName, number, number, number]> = [
  ['June', 1, 0.55, 1],
  ['Sonny', 2, 0.45, -1],
  ['Nola', 3, 0.5, 1],
  ['Marchello', 6, 0.5, -1],
];
const DOG_OFFSET = 46;
const FIND_RADIUS = 66;

function dogSpot(seg: number, t: number, side: number): { x: number; y: number } {
  const [ax, ay] = PATH[seg];
  const [bx, by] = PATH[seg + 1];
  const len = Math.hypot(bx - ax, by - ay);
  const nx = (-(by - ay) / len) * side;
  const ny = ((bx - ax) / len) * side;
  return { x: ax + (bx - ax) * t + nx * DOG_OFFSET, y: ay + (by - ay) * t + ny * DOG_OFFSET };
}
const FOLLOW_SLOTS = [
  new Phaser.Math.Vector2(-16, -14),
  new Phaser.Math.Vector2(16, -16),
  new Phaser.Math.Vector2(-26, -30),
  new Phaser.Math.Vector2(24, -32),
];
const SIT_SLOTS = [
  new Phaser.Math.Vector2(-30, 6),
  new Phaser.Math.Vector2(30, 8),
  new Phaser.Math.Vector2(-16, 22),
  new Phaser.Math.Vector2(18, 24),
];

function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Phaser.Math.Clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1) : 0;
  const x = ax + dx * t;
  const y = ay + dy * t;
  return { d: Math.hypot(px - x, py - y), x, y };
}

export class CreekFinaleScene extends Phaser.Scene {
  private player!: Player;
  private dark!: DarkOverlay;
  private dogs: HiddenDog[] = [];
  private joined = 0;
  private lightR = 50;
  private ready = false;
  private ended = false;
  private halfwayAsked = false;
  private thoughtTimer = 3000;
  private rustleTimer = 3000;
  private interactables: Interactable[] = [];
  private creekOn = false;
  private stepTimer = 0;
  private sparkle!: Phaser.GameObjects.Image;

  private fader = new TreeFader();

  constructor() {
    super('CreekFinale');
  }

  create(): void {
    this.fader = new TreeFader();
    this.dogs = [];
    this.joined = 0;
    this.ready = false;
    this.ended = false;
    this.halfwayAsked = false;
    this.creekOn = false;
    this.interactables = [];
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.setBackgroundColor('#0b120d');
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    WorldManager.bindZoom(this, 260);

    this.drawWorld();
    this.player = new Player(this, PATH[0][0], PATH[0][1] + 6);
    this.player.speed = 74;
    this.player.facing = 'down';
    this.dark = new DarkOverlay(this);

    for (const [name, seg, t, side] of DOG_SPOTS) {
      const { x, y } = dogSpot(seg, t, side);
      const dog = new DogNPC(this, x, y, name, new Phaser.Geom.Rectangle(x - 4, y - 4, 8, 8));
      dog.sitStay();
      dog.faceToward(320);
      const eyes = new EyePair(this, x, y - 10, 0xfff0a0, 2.6);
      eyes.awake = true;
      this.dogs.push({ dog, eyes, found: false, slot: -1 });
    }

    this.interactables.push(...new ObjectManager(this, 'CreekFinale', this.player, null).interactables());
    this.interactables.push({
      x: PATH[5][0],
      y: HALFWAY_Y,
      radius: 40,
      label: () => (QuestManager.has('code3') ? null : 'Look at the fallen branch'),
      action: () => this.halfway(),
    });

    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.fadeIn(900, 0, 0, 0);
    Sfx.loop('night', 0.45);
    void this.intro();
  }

  private async intro(): Promise<void> {
    await Overlay.dialogue([CONTENT.finale.intro]);
    this.ready = true;
  }

  private drawWorld(): void {
    const g = this.add.graphics().setDepth(-100);
    g.fillStyle(0x2c3f25).fillRect(0, 0, WORLD_W, WORLD_H);
    const rnd = new Phaser.Math.RandomDataGenerator(['creek']);
    g.fillStyle(0x263820);
    for (let i = 0; i < 700; i++) g.fillCircle(rnd.between(0, WORLD_W), rnd.between(0, WORLD_H), rnd.between(2, 6));

    // top: pool deck, wall and the open gate
    g.fillStyle(0xd9cdb6).fillRect(0, 0, WORLD_W, 50);
    g.fillStyle(0x4fb9e3).fillRect(260, 0, 180, 30);
    g.fillStyle(0x9b9284).fillRect(0, 50, WORLD_W, 14);
    g.fillStyle(0xb7ad9c).fillRect(0, 50, WORLD_W, 5);
    g.fillStyle(0x6a5a44).fillRect(300, 50, 40, 14);
    this.add.image(320, 64, 'gate-open').setOrigin(0.5, 1).setDepth(64);
    // the pool's white umbrellas and loungers peeking over the wall
    this.add.image(230, 30, 'umbrella').setOrigin(0.5, 0.92).setDepth(30);
    this.add.image(470, 26, 'lounger').setOrigin(0.5, 1).setDepth(26).setAngle(90);
    this.add.image(560, 40, 'shed').setOrigin(0.5, 1).setDepth(40);

    // steps down the slope
    const pts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < PATH.length - 1; i++) {
      const [ax, ay] = PATH[i];
      const [bx, by] = PATH[i + 1];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
      for (let k = 0; k < n; k++) pts.push(new Phaser.Math.Vector2(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n));
    }
    g.fillStyle(0x4a3c2b);
    pts.forEach((p) => g.fillCircle(p.x, p.y, HALF + 1));
    g.fillStyle(0x8a7a62);
    pts.forEach((p, i) => {
      if (i % 4 === 0) g.fillRoundedRect(p.x - 13, p.y - 3, 26, 6, 2);
    });
    // clearing at the bottom
    g.fillStyle(0x3a5230).fillEllipse(BOTTOM.x, BOTTOM.y, 200, 110);

    // fallen branch at the halfway point (gone once code 3 is entered)
    if (!QuestManager.has('code3')) {
      const b = this.add.graphics().setDepth(HALFWAY_Y + 8);
      b.fillStyle(0x5a3f2c).fillRoundedRect(PATH[5][0] - 34, HALFWAY_Y + 2, 68, 8, 4);
      b.fillStyle(0x3d6b3a).fillCircle(PATH[5][0] - 30, HALFWAY_Y + 2, 6).fillCircle(PATH[5][0] + 28, HALFWAY_Y + 4, 5);
      this.events.once('branchGone', () => b.destroy());
      this.events.once('shutdown', () => this.events.off('branchGone'));
    }

    // fence by the creek, and the creek
    g.fillStyle(0x3d7fa6).fillRect(0, FENCE_Y + 20, WORLD_W, WORLD_H - FENCE_Y);
    g.fillStyle(0x5aa3c9);
    for (let i = 0; i < 60; i++) g.fillRect(rnd.between(0, WORLD_W), rnd.between(FENCE_Y + 30, WORLD_H), rnd.between(8, 20), 2);
    const f = this.add.graphics().setDepth(FENCE_Y + 10);
    f.fillStyle(0x7a5a40);
    for (let x = 2; x < WORLD_W; x += 12) f.fillRect(x, FENCE_Y - 10, 5, 22);
    f.fillRect(0, FENCE_Y - 6, WORLD_W, 3).fillRect(0, FENCE_Y + 4, WORLD_W, 3);

    bakeLayers(this, [g], WORLD_W, WORLD_H, -100);

    // a little sparkle at the fence
    this.sparkle = this.add.image(320, FENCE_Y - 2, 'glow').setDepth(6001).setScale(0.6).setTint(0xfff0b0).setAlpha(0).setVisible(false);
    this.tweens.add({ targets: this.sparkle, alpha: 0.9, scale: 0.9, duration: 900, yoyo: true, repeat: -1 });

    // dense trees on the slope
    for (let y = 70; y < FENCE_Y - 10; y += 26) {
      for (let x = 0; x < WORLD_W; x += 30) {
        const tx = x + rnd.between(-12, 12);
        const ty = y + rnd.between(-8, 8);
        if (this.distToPath(tx, ty) < 34) continue;
        if (Math.hypot((tx - BOTTOM.x) / 1.6, ty - BOTTOM.y) < 60) continue;
        if (ty < 110 && Math.abs(tx - 320) < 60) continue;
        const key = rnd.frac() < 0.5 ? 'pine-night' : 'oak-night';
        this.fader.add(this.add.image(tx, ty, key).setOrigin(0.5, 0.95).setDepth(ty).setScale(rnd.realInRange(0.75, 1)));
      }
    }
  }

  private distToPath(x: number, y: number): number {
    let best = Infinity;
    for (let i = 0; i < PATH.length - 1; i++) {
      const s = segDist(x, y, PATH[i][0], PATH[i][1], PATH[i + 1][0], PATH[i + 1][1]);
      best = Math.min(best, s.d);
    }
    return best;
  }

  private clampPlayer(): void {
    const p = this.player;
    if (!QuestManager.has('code3') && p.y > HALFWAY_Y) p.y = HALFWAY_Y;
    if (Math.hypot(p.x - TOP.x, p.y - TOP.y) < TOP.r) return;
    if (Math.hypot((p.x - BOTTOM.x) / 1.4, p.y - BOTTOM.y) < BOTTOM.r) return;
    let best = { d: Infinity, x: p.x, y: p.y };
    for (let i = 0; i < PATH.length - 1; i++) {
      const s = segDist(p.x, p.y, PATH[i][0], PATH[i][1], PATH[i + 1][0], PATH[i + 1][1]);
      if (s.d < best.d) best = s;
    }
    if (best.d > HALF) {
      const k = HALF / best.d;
      p.x = best.x + (p.x - best.x) * k;
      p.y = best.y + (p.y - best.y) * k;
    }
    if (p.y < 60) p.y = 60;
  }

  private async halfway(): Promise<void> {
    if (QuestManager.has('code3')) return;
    this.halfwayAsked = true;
    QuestManager.set('halfwaySeen');
    this.player.setVelocity(0, 0);
    await Overlay.card({ title: CONTENT.finale.halfway.title, riddle: CONTENT.finale.halfway.text, button: 'I found it', night: true });
    const ok = await Overlay.codeEntry({
      title: CONTENT.code3Screen.title,
      prompt: CONTENT.code3Screen.prompt,
      clue: CONTENT.finale.halfway.text,
      check: (c) => QuestManager.checkCode('code3', c),
      night: true,
    });
    if (!ok) {
      Overlay.toast('Find envelope 3 in the real yard, then press E at the branch.', 4000);
      return;
    }
    QuestManager.set('code3');
    Sfx.chime();
    this.events.emit('branchGone');
    Overlay.toast('The way is clear. Keep going down.', 3000);
  }

  private findDog(h: HiddenDog): void {
    h.found = true;
    h.slot = this.joined++;
    h.dog.startFollowing(this.player, FOLLOW_SLOTS[h.slot]);
    h.dog.hop();
    h.dog.hearts(2);
    Sfx.bark();
    Overlay.toast(CONTENT.finale.dogFound[h.dog.dogName] ?? `It's ${h.dog.dogName}!`, 2600);
  }

  private async reachFence(): Promise<void> {
    this.ended = true;
    this.ready = false;
    this.player.setVelocity(0, 0);
    this.player.animate(0, 1, 0);
    this.player.setTexture('elsie-down-0');
    Overlay.clearBubbles();
    // Dogs come and sit around her. Any dog not found yet comes running too.
    this.dogs.forEach((h, i) => {
      if (!h.found) {
        h.found = true;
        h.dog.setPosition(this.player.x + (i % 2 ? 60 : -60), this.player.y - 60);
      }
      h.dog.startFollowing(this.player, SIT_SLOTS[i]);
      this.time.delayedCall(1100 + i * 250, () => {
        h.dog.sitStay();
        h.dog.faceToward(this.player.x);
      });
    });
    Sfx.stopLoop('night');
    if (!this.creekOn) Sfx.loop('creek', 0.5);
    this.creekOn = true;
    await new Promise((r) => this.time.delayedCall(1200, r));
    await Overlay.dialogue([CONTENT.finale.bottom]);
    QuestManager.set('finished');
    InventoryManager.add('creek-heart');
    Sfx.chime();
    Sfx.music('end');
    Overlay.confetti(120);
    this.dogs.forEach((h, i) => this.time.delayedCall(i * 300, () => h.dog.hearts(4)));
    this.cameras.main.setFollowOffset(0, -70);
    this.tweens.add({ targets: this.cameras.main, zoom: this.cameras.main.zoom * 1.25, duration: 1500, ease: 'Sine.easeInOut' });
    await Overlay.letter({ title: CONTENT.finale.finalTitle, text: CONTENT.finale.finalMessage, after: CONTENT.finale.finalCall, button: 'Back to the yard' });
    WorldManager.go(this, 'Backyard', { from: 'finale' }, 1200);
  }

  update(_t: number, dt: number): void {
    if (!this.player) return;
    const move = this.ready && !Overlay.isOpen() ? InputManager.move() : { x: 0, y: 0 };
    this.player.drive(move, dt);
    this.clampPlayer();
    this.fader.update([this.player]);

    // light: grows with every dog that joins; the top of the steps is still in daylight
    let target = 44 + this.joined * 9;
    if (this.ended) target = 130;
    this.lightR = Phaser.Math.Linear(this.lightR, target, Math.min(1, dt / 200));
    const topLight = Phaser.Math.Clamp(1 - (this.player.y - 60) / 260, 0, 1);
    this.dark.alpha = Phaser.Math.Linear(this.dark.alpha, this.ended ? 0.55 : 1, Math.min(1, dt / 800));
    this.dark.update([
      { x: this.player.x, y: this.player.y - 10, r: this.lightR },
      { x: TOP.x, y: 30, r: 150 * (0.4 + topLight * 0.6) },
    ]);

    // dogs and their eyes
    let seen = 0;
    for (const h of this.dogs) {
      h.dog.update(dt);
      h.dog.showLabel(false);
      const d = Phaser.Math.Distance.Between(h.dog.x, h.dog.y, this.player.x, this.player.y);
      h.eyes.setPosition(h.dog.x + (h.dog.flipX ? -5 : 5), h.dog.y - 11);
      h.eyes.setWantAlpha(d < this.lightR * 0.8 ? 0 : d < 320 ? 1 : 0);
      h.eyes.tick(dt);
      if (h.eyes.alpha > 0.4) seen++;
      if (!h.found && this.ready && d < FIND_RADIUS) this.findDog(h);
    }

    this.sparkle.setVisible(this.ended || this.player.y > 980);
    if (this.player.moving) {
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = 330;
        Sfx.step(0.05);
      }
    }

    // creek sound near the bottom
    if (!this.creekOn && this.player.y > 880) {
      this.creekOn = true;
      Sfx.loop('creek', 0.45);
    }

    if (this.ready && !this.ended) {
      this.rustleTimer -= dt;
      if (this.rustleTimer <= 0 && this.joined < 4) {
        this.rustleTimer = Phaser.Math.Between(3000, 7000);
        Sfx.rustle(Math.random() * 2 - 1, 0.25);
      }
      this.thoughtTimer -= dt;
      if (this.thoughtTimer <= 0 && seen > 0) {
        this.thoughtTimer = Phaser.Math.Between(6000, 9000);
        const i = Math.min(this.joined, CONTENT.finale.elsieThoughts.length - 1);
        Overlay.bubble('elsie', CONTENT.finale.elsieThoughts[i], 'thought', 3000);
      }
    }
    const ep = WorldManager.toScreen(this, this.player.x, this.player.y - 30);
    Overlay.placeBubble('elsie', ep.x, ep.y);

    if (this.ready && !this.halfwayAsked && !QuestManager.has('code3') && this.player.y > HALFWAY_Y - 8) void this.halfway();
    if (this.ready && !this.ended && Math.hypot(this.player.x - PATH[9][0], this.player.y - PATH[9][1]) < 30) void this.reachFence();

    Overlay.setObjective(this.ended ? null : QuestManager.has('code3') ? 'Keep going down to the creek fence.' : 'Go down the steps.');
    if (!this.ready || Overlay.isOpen() || WorldManager.busy) {
      Overlay.setPrompt(null);
      return;
    }
    const near = nearestInteractable(this.interactables, this.player.x, this.player.y);
    Overlay.setPrompt(near ? near.label() : null);
    if (near && InputManager.consumeInteract()) void near.action();
  }
}
