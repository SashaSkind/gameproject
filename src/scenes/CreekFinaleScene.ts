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
import { ObjectManager } from '../systems/ObjectManager';

/**
 * Finale: down the steps south of the pool to the fence by Moraga Creek.
 * Same darkness as Pogonip, but the glowing eyes belong to the four dogs, who join her one by one.
 */

const WORLD_W = 640;
const WORLD_H = 1300;
const HALF = 20;
/**
 * Down the terraces: landscape-timber retaining walls with steps, switching sides on each tier
 * (walls at y 150, 260 ... 1030; stair openings alternate x 200 / 440). Matches design/pixel/finale.py.
 */
const WALLS = [150, 260, 370, 480, 590, 700, 810, 920, 1030];
const STAIRS = [200, 440, 200, 440, 200, 440, 200, 440, 200];
const PATH: Array<[number, number]> = (() => {
  const pts: Array<[number, number]> = [[320, 96], [260, 124]];
  WALLS.forEach((wy, i) => {
    pts.push([STAIRS[i], wy - 26]);
    pts.push([STAIRS[i], wy + 28]);
  });
  pts.push([320, 1110]);
  return pts;
})();
/** The fallen branch blocks the steps through the 5th wall until envelope 3's code is in. */
const HALF_X = STAIRS[4];
const HALFWAY_Y = WALLS[4] - 30;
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
  ['June', 3, 0.5, 1],
  ['Sonny', 5, 0.5, -1],
  ['Nola', 7, 0.5, 1],
  ['Marchello', 11, 0.5, -1],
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
  new Phaser.Math.Vector2(-24, -24),
  new Phaser.Math.Vector2(24, -27),
  new Phaser.Math.Vector2(-36, -46),
  new Phaser.Math.Vector2(34, -50),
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
    // the glow by the fence: E works too
    this.interactables.push({
      x: 320,
      y: FENCE_Y - 2,
      radius: 70,
      penalty: -10,
      label: () => (!this.ended && QuestManager.has('code3') && this.player.y > 980 ? 'Go up to the fence' : null),
      action: () => this.reachFence(),
    });
    this.interactables.push({
      x: HALF_X,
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
    // the terraced slope, the creek fence and Moraga Creek (pixel art, design/pixel/finale.py)
    this.add.image(0, 0, 'finale-ground').setOrigin(0, 0).setDepth(-100);
    this.add.image(320, 66, 'yard-gate-open').setOrigin(0.5, 1).setDepth(64);
    this.add.image(230, 34, 'yard-umbrella').setOrigin(0.5, 0.85).setDepth(30);
    this.add.image(560, 44, 'yard-shed').setOrigin(0.5, 1).setDepth(40);

    // fallen branch across the steps halfway down (gone once code 3 is entered)
    if (!QuestManager.has('code3')) {
      const b = this.add.graphics().setDepth(HALFWAY_Y + 8);
      b.fillStyle(0x5a3f2c).fillRoundedRect(HALF_X - 26, HALFWAY_Y + 10, 52, 8, 4);
      b.fillStyle(0x3d6b3a).fillCircle(HALF_X - 22, HALFWAY_Y + 10, 6).fillCircle(HALF_X + 20, HALFWAY_Y + 12, 5);
      this.events.once('branchGone', () => b.destroy());
      this.events.once('shutdown', () => this.events.off('branchGone'));
    }

    // a little sparkle at the fence
    this.sparkle = this.add.image(320, FENCE_Y - 2, 'glow').setDepth(6001).setScale(0.6).setTint(0xfff0b0).setAlpha(0).setVisible(false);
    this.tweens.add({ targets: this.sparkle, alpha: 0.9, scale: 0.9, duration: 900, yoyo: true, repeat: -1 });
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

  /** TEMP QA skip: to the halfway clue, then to the fence. */
  qaSkip(): void {
    if (!this.ready || this.ended || WorldManager.busy) return;
    if (!QuestManager.has('code3')) {
      this.player.setPosition(HALF_X, HALFWAY_Y);
      if (this.halfwayAsked) void this.halfway();
    } else {
      const last = PATH[PATH.length - 1];
      this.player.setPosition(last[0], last[1]);
    }
  }

  private async halfway(): Promise<void> {
    if (QuestManager.has('code3')) return;
    this.halfwayAsked = true;
    QuestManager.set('halfwaySeen');
    this.player.setVelocity(0, 0);
    await Overlay.card({ title: CONTENT.finale.halfway.title, riddle: CONTENT.finale.halfway.text, button: 'Answer him', night: true });
    const ok = await Overlay.codeEntry({
      title: CONTENT.code3Screen.title,
      prompt: CONTENT.code3Screen.prompt,
      clue: CONTENT.finale.halfway.text,
      check: (c) => QuestManager.checkCode('code3', c),
      night: true,
      placeholder: 'HIS NAME',
    });
    if (!ok) {
      Overlay.toast('Marchello is still waiting for an answer. Press E at the branch to answer him.', 4000);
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
    await Overlay.envelopeLetter({ title: CONTENT.finale.finalTitle, text: CONTENT.finale.finalMessage, after: CONTENT.finale.finalCall, button: 'Back to the yard' });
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
    const last = PATH[PATH.length - 1];
    // the end of the path, or anywhere near the glow by the fence
    const atFence = Math.hypot(this.player.x - last[0], this.player.y - last[1]) < 46 || Math.hypot(this.player.x - 320, this.player.y - (FENCE_Y - 2)) < 56;
    if (this.ready && !this.ended && QuestManager.has('code3') && atFence) void this.reachFence();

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
