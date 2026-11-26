import Phaser from 'phaser';
import { CONTENT, type DogName } from '../config/content';
import { Player, Walker } from '../entities/Player';
import { DogNPC } from '../entities/DogNPC';
import { type Interactable, nearestInteractable } from '../entities/Interactable';
import { InputManager } from '../systems/InputManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { Overlay, type Line } from '../ui/Overlay';
import { InventoryManager } from '../systems/InventoryManager';

/**
 * Bonus chapter: the river house on Georgiana Slough, north up. The slough runs along the top with the
 * covered boat slip on the floating dock; a ramp climbs to the rounded deck with its cable railing, then
 * the long narrow house, paths down both sides past the neighbors, the driveway and the street with palms.
 * Ground art: design/pixel/river.py (layout numbers below match it). Golden hour.
 */

const W = 640;
const H = 600;
const DOCK = { x: 238, y: 152, w: 176, h: 26 };
const RAMP = { x: 308, y: 176, w: 26, h: 38 };
/** The deck is a half-ellipse toward the water; the strip in front of the windows is flat. */
const DECK_C = { x: 320, y: 292, rx: 128, ry: 86 };
const DECK_BOTTOM = 282;
const SHORE_WALK = { x: 0, y: 212, w: W, h: 22 };
const PATH_L = { x: 154, y: 212, w: 43, h: 306 };
const PATH_R = { x: 443, y: 212, w: 43, h: 306 };
const DRIVE = { x: 0, y: 508, w: W, h: 36 };
const BOAT = { x: 442, y: 120 };
const JUMP_X = 362;
const TABLE = { x: 262, y: 262 };

type Phase = 'arrive' | 'jumped' | 'board' | 'burgers' | 'done';

const inRect = (x: number, y: number, r: { x: number; y: number; w: number; h: number }) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

export class RiverScene extends Phaser.Scene {
  private player!: Player;
  private him!: Walker;
  private family: Walker[] = [];
  private dogs: DogNPC[] = [];
  private interactables: Interactable[] = [];
  private phase: Phase = 'arrive';
  private ready = false;
  private burgers: Phaser.GameObjects.Image[] = [];
  private lastSafe = new Phaser.Math.Vector2();

  constructor() {
    super('River');
  }

  create(): void {
    this.phase = 'arrive';
    this.ready = false;
    this.family = [];
    this.dogs = [];
    this.interactables = [];
    this.burgers = [];
    this.cameras.main.setBackgroundColor('#3d6f8a');
    this.cameras.main.setBounds(0, 0, W, H);
    this.physics.world.setBounds(0, 0, W, H);
    WorldManager.bindZoom(this, 300);

    this.drawWorld();

    this.player = new Player(this, 320, 262);
    this.lastSafe.set(this.player.x, this.player.y);
    this.him = new Walker(this, JUMP_X, DOCK.y + 14, 'him');
    (this.him.body as Phaser.Physics.Arcade.Body).enable = false;

    // family on the deck
    const spots: Array<[string, number, number]> = [
      ['mom', 214, 262],
      ['dad', 404, 256],
      ['ruby', 366, 236],
    ];
    for (const [key, x, y] of spots) {
      const p = new Walker(this, x, y, key);
      (p.body as Phaser.Physics.Arcade.Body).enable = false;
      this.family.push(p);
      const tag = this.add
        .text(x, y - 34, CONTENT.river.family[key], { fontFamily: 'Baloo 2', fontSize: '22px', color: '#ffffff', stroke: '#2b2118', strokeThickness: 5 })
        .setOrigin(0.5, 1)
        .setScale(0.42)
        .setDepth(y + 1000);
      this.tweens.add({ targets: p, y: y - 1.5, duration: 900 + Math.random() * 400, yoyo: true, repeat: -1 });
      void tag;
      this.interactables.push({
        x,
        y,
        radius: 26,
        penalty: 6,
        label: () => `Talk to ${CONTENT.river.family[key]}`,
        action: () => Overlay.dialogue(CONTENT.river.familyLines[key], CONTENT.river.family[key]),
      });
    }
    // Nola and Marchello came too
    const deckArea = new Phaser.Geom.Rectangle(220, 240, 200, 36);
    (['Nola', 'Marchello'] as DogName[]).forEach((n, i) => {
      const d = new DogNPC(this, 290 + i * 70, 270, n, deckArea);
      this.dogs.push(d);
    });

    this.interactables.push({
      x: this.him.x,
      y: this.him.y,
      radius: 34,
      label: () => (this.phase === 'arrive' ? 'Talk to him' : null),
      action: () => this.jump(),
    });
    this.interactables.push({
      x: DOCK.x + DOCK.w - 12,
      y: DOCK.y + 12,
      radius: 40,
      label: () => (this.phase === 'board' ? CONTENT.river.boardBoat : null),
      action: () => this.surf(),
    });
    this.interactables.push({
      x: TABLE.x,
      y: TABLE.y + 10,
      radius: 36,
      label: () => (this.phase === 'burgers' ? 'Eat burgers' : null),
      action: () => this.eat(),
    });

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.fadeIn(800, 0, 0, 0);
    Sfx.loop('creek', 0.25);
    Sfx.music('day');
    void this.intro();
  }

  private async intro(): Promise<void> {
    await Overlay.card({ title: CONTENT.river.introCard.title, text: CONTENT.river.introCard.text, button: "Let's go" });
    this.ready = true;
  }

  private drawWorld(): void {
    this.add.image(0, 0, 'river-ground').setOrigin(0).setDepth(-100);

    // little moving glints on the slough
    for (let i = 0; i < 26; i++) {
      const g = this.add
        .rectangle(Phaser.Math.Between(0, W), Phaser.Math.Between(46, 186), Phaser.Math.Between(4, 10), 1, i % 3 ? 0xbfe6f2 : 0xffd38a, 0.8)
        .setDepth(-90);
      this.tweens.add({ targets: g, x: g.x + Phaser.Math.Between(-30, -10), alpha: 0, duration: Phaser.Math.Between(2200, 4200), yoyo: true, repeat: -1, delay: i * 120 });
    }

    // the Malibu, tied up along the open end of the dock
    const boat = this.add.image(BOAT.x, BOAT.y, 'river-boat').setDepth(BOAT.y);
    this.tweens.add({ targets: boat, y: BOAT.y + 1, angle: 0.6, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.text(BOAT.x, BOAT.y - 30, 'Malibu', { fontFamily: 'Pixelify Sans', fontSize: '20px', color: '#ffffff', stroke: '#1d3b52', strokeThickness: 4 }).setOrigin(0.5, 1).setScale(0.4).setDepth(BOAT.y + 1);
    this.add.text(130, 70, 'Georgiana Slough', { fontFamily: 'Pixelify Sans', fontSize: '24px', color: '#d8eef8', stroke: '#1d3b52', strokeThickness: 4 }).setOrigin(0.5, 0).setScale(0.45).setDepth(-80);

    // the table on the deck (burgers come out later)
    const t = this.add.graphics().setDepth(TABLE.y + 10);
    t.fillStyle(0x000000, 0.18).fillRect(TABLE.x - 30, TABLE.y - 6, 64, 22);
    t.fillStyle(0x5a3f2c).fillRect(TABLE.x - 32, TABLE.y - 10, 64, 20);
    t.fillStyle(0x7d5836).fillRect(TABLE.x - 32, TABLE.y - 10, 64, 3);
    for (let i = 0; i < 5; i++) {
      const b = this.add.image(TABLE.x - 24 + i * 12, TABLE.y - 2, 'burger').setDepth(TABLE.y + 11).setVisible(false);
      this.burgers.push(b);
    }

    // golden hour wash
    const sun = this.add.rectangle(0, 0, 4000, 4000, 0xffa040, 0.1).setOrigin(0).setScrollFactor(0).setDepth(4000);
    sun.setBlendMode(Phaser.BlendModes.ADD);
  }

  private onDeck(x: number, y: number): boolean {
    if (y > DECK_BOTTOM || y < DECK_C.y - DECK_C.ry) return false;
    const dx = (x - DECK_C.x) / DECK_C.rx;
    const dy = (y - DECK_C.y) / DECK_C.ry;
    return dx * dx + dy * dy <= 1 || (y > 236 && x > 188 && x < 452);
  }

  /** Walkable: deck, ramp, dock, the walk along the shore, the side paths, and the driveway. */
  private walkable(x: number, y: number): boolean {
    return (
      this.onDeck(x, y) ||
      [RAMP, DOCK, SHORE_WALK, PATH_L, PATH_R, DRIVE].some((r) => inRect(x, y, r))
    );
  }

  // ---------- story ----------

  private names(): Record<string, string> {
    return { him: CONTENT.companionName, elsie: CONTENT.playerName };
  }

  private lines(l: Array<{ who: string; text: string }>): Line[] {
    const n = this.names();
    return l.map((x) => ({ speaker: n[x.who], text: x.text }));
  }

  private async jump(): Promise<void> {
    this.ready = false;
    this.phase = 'jumped';
    await Overlay.dialogue(this.lines(CONTENT.river.himDock));
    const startX = this.him.x;
    this.him.setTexture('him-up-0');
    this.tweens.add({
      targets: this.him,
      y: this.him.y - 40,
      duration: 520,
      ease: 'Quad.easeIn',
      onStart: () => this.tweens.add({ targets: this.him, scale: 1.25, duration: 260, yoyo: true }),
      onComplete: () => {
        this.splash(this.him.x, this.him.y);
        this.him.setVisible(false);
        Overlay.toast(CONTENT.river.jumpToast, 3000);
        this.dogs.forEach((d) => d.hop());
        Sfx.bark();
        // he climbs back onto the dock
        this.time.delayedCall(1800, () => {
          this.him.setVisible(true).setPosition(startX, DOCK.y - 8).setAlpha(0.6);
          this.tweens.add({
            targets: this.him,
            y: DOCK.y + 14,
            alpha: 1,
            duration: 700,
            onComplete: async () => {
              await Overlay.dialogue(this.lines(CONTENT.river.afterJump));
              this.phase = 'board';
              this.ready = true;
            },
          });
        });
      },
    });
  }

  /** TEMP QA skip: jump, board, burgers. */
  qaSkip(): void {
    if (!this.ready || WorldManager.busy) return;
    if (this.phase === 'arrive') void this.jump();
    else if (this.phase === 'board') this.surf();
    else if (this.phase === 'burgers') void this.eat();
  }

  private splash(x: number, y: number): void {
    Sfx.rustle(0, 0.5);
    for (let i = 0; i < 14; i++) {
      const d = this.add.circle(x, y, Phaser.Math.Between(1, 3), 0xdff4ff).setDepth(y + 2);
      this.tweens.add({
        targets: d,
        x: x + Phaser.Math.Between(-24, 24),
        y: y - Phaser.Math.Between(6, 26),
        alpha: 0,
        duration: Phaser.Math.Between(400, 800),
        ease: 'Quad.easeOut',
        onComplete: () => d.destroy(),
      });
    }
    const ring = this.add.ellipse(x, y, 10, 4).setStrokeStyle(1.5, 0xffffff, 0.9).setDepth(y + 1);
    this.tweens.add({ targets: ring, scaleX: 4, scaleY: 4, alpha: 0, duration: 900, onComplete: () => ring.destroy() });
  }

  private surf(): void {
    this.ready = false;
    Overlay.setPrompt(null);
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.pause();
      this.scene.launch('Wakesurf');
      this.scene.get('Wakesurf').events.once('surfDone', () => this.afterSurf());
    });
  }

  private afterSurf(): void {
    this.scene.stop('Wakesurf');
    this.scene.resume();
    this.cameras.main.fadeIn(700, 0, 0, 0);
    this.phase = 'burgers';
    this.burgers.forEach((b, i) => this.time.delayedCall(i * 120, () => b.setVisible(true)));
    this.player.setPosition(TABLE.x + 44, TABLE.y + 14);
    this.lastSafe.set(this.player.x, this.player.y);
    this.him.setPosition(TABLE.x + 76, TABLE.y + 14);
    // the dogs wait under the table
    this.dogs.forEach((d, i) => d.startFollowing({ x: TABLE.x, y: TABLE.y }, new Phaser.Math.Vector2(-12 + i * 24, 16)));
    Overlay.toast(CONTENT.river.burgersIntro, 3000);
    this.ready = true;
  }

  private async eat(): Promise<void> {
    this.phase = 'done';
    this.ready = false;
    this.dogs.forEach((d) => {
      d.sitStay();
      d.hearts(2);
    });
    await Overlay.dialogue([CONTENT.river.burgersIntro, CONTENT.river.burgersBeg]);
    this.burgers.forEach((b, i) => this.time.delayedCall(i * 200, () => b.setVisible(false)));
    InventoryManager.add('river-burger');
    await Overlay.card({ title: 'Sacramento River', text: CONTENT.river.endCard, button: 'Back to the yard' });
    WorldManager.go(this, 'Backyard', { from: 'river' }, 900);
  }

  update(_t: number, dt: number): void {
    if (!this.player) return;
    const move = this.ready && !Overlay.isOpen() ? InputManager.move() : { x: 0, y: 0 };
    this.player.drive(move, dt);
    if (this.walkable(this.player.x, this.player.y)) this.lastSafe.set(this.player.x, this.player.y);
    else this.player.setPosition(this.lastSafe.x, this.lastSafe.y);
    this.him.setDepth(this.him.y);
    for (const d of this.dogs) {
      d.update(dt, false, this.player);
      if (!this.onDeck(d.x, d.y)) d.setPosition(Phaser.Math.Clamp(d.x, 220, 420), Phaser.Math.Clamp(d.y, 240, 276));
    }

    Overlay.setObjective(
      this.phase === 'arrive'
        ? 'Walk down the ramp to the dock.'
        : this.phase === 'board'
          ? 'Climb aboard the boat.'
          : this.phase === 'burgers'
            ? 'Burgers at the table on the deck.'
            : null,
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
