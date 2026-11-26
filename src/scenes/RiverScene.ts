import Phaser from 'phaser';
import { CONTENT, type DogName } from '../config/content';
import { Player, Walker } from '../entities/Player';
import { DogNPC } from '../entities/DogNPC';
import { type Interactable, nearestInteractable } from '../entities/Interactable';
import { InputManager } from '../systems/InputManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { Overlay, type Line } from '../ui/Overlay';
import { bakeLayers } from '../systems/bake';
import { InventoryManager } from '../systems/InventoryManager';

/**
 * Bonus chapter: the river house on Georgiana Slough. Deck with a cable railing, a ramp down to a
 * floating dock, the Malibu wake boat tied up, reeds and trees on the far bank. Golden hour.
 */

const W = 640;
const H = 500;
const DECK = { x: 110, y: 46, w: 420, h: 160 };
const RAMP = { x: 296, y: 206, w: 34, h: 64 };
const DOCK = { x: 180, y: 270, w: 300, h: 34 };
const WATER_Y = 262;
const FAR_BANK = 430;
const LAWN_L = { x: 20, y: 46, w: 90, h: 200 };
const LAWN_R = { x: 530, y: 46, w: 90, h: 200 };
const BOAT = { x: 400, y: 336 };
const TABLE = { x: 240, y: 120 };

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

    this.player = new Player(this, DECK.x + 200, DECK.y + 40);
    this.lastSafe.set(this.player.x, this.player.y);
    this.him = new Walker(this, DOCK.x + 70, DOCK.y + 16, 'him');
    (this.him.body as Phaser.Physics.Arcade.Body).enable = false;

    // family on the deck
    const spots: Array<[string, number, number]> = [
      ['mom', DECK.x + 70, DECK.y + 60],
      ['dad', DECK.x + 330, DECK.y + 40],
      ['ruby', DECK.x + 250, DECK.y + 120],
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
    const deckArea = new Phaser.Geom.Rectangle(DECK.x + 20, DECK.y + 20, DECK.w - 40, DECK.h - 40);
    (['Nola', 'Marchello'] as DogName[]).forEach((n, i) => {
      const d = new DogNPC(this, DECK.x + 120 + i * 140, DECK.y + 90, n, deckArea);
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
      x: BOAT.x - 10,
      y: DOCK.y + DOCK.h - 2,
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
    const rnd = new Phaser.Math.RandomDataGenerator(['river']);
    const g = this.add.graphics();
    // water with soft golden reflections
    g.fillStyle(0x3d6f8a).fillRect(0, WATER_Y, W, FAR_BANK - WATER_Y);
    g.fillStyle(0x5a8aa0, 0.6);
    for (let i = 0; i < 80; i++) g.fillRect(rnd.between(0, W), rnd.between(WATER_Y + 6, FAR_BANK - 6), rnd.between(10, 30), 1.5);
    g.fillStyle(0xffc070, 0.25);
    for (let i = 0; i < 30; i++) g.fillRect(rnd.between(0, W), rnd.between(WATER_Y + 6, FAR_BANK - 6), rnd.between(8, 18), 1.5);
    // near bank (land) and far bank
    g.fillStyle(0x6f9a4e).fillRect(0, 0, W, WATER_Y);
    g.fillStyle(0x5f8a42).fillRect(0, FAR_BANK, W, H - FAR_BANK);
    g.fillStyle(0x8a7a5a).fillRect(0, WATER_Y - 6, W, 6);
    // house edge at the top
    g.fillStyle(0xe9e1d2).fillRect(DECK.x - 10, 0, DECK.w + 20, DECK.y - 8);
    g.fillStyle(0x8fb3c9).fillRect(DECK.x + 60, 8, 60, 22).fillRect(DECK.x + 300, 8, 60, 22);
    g.fillStyle(0x7a5a40).fillRect(DECK.x + 190, 6, 30, 32);
    // wood deck
    g.fillStyle(0x9a7048).fillRect(DECK.x, DECK.y, DECK.w, DECK.h);
    g.lineStyle(1, 0x7d5836, 0.8);
    for (let y = DECK.y + 8; y < DECK.y + DECK.h; y += 8) g.lineBetween(DECK.x, y, DECK.x + DECK.w, y);
    // ramp down to the floating dock
    g.fillStyle(0x8a6440).fillRect(RAMP.x, RAMP.y, RAMP.w, RAMP.h);
    g.lineStyle(1, 0x6d4c30);
    for (let y = RAMP.y + 5; y < RAMP.y + RAMP.h; y += 5) g.lineBetween(RAMP.x, y, RAMP.x + RAMP.w, y);
    // floating dock
    g.fillStyle(0x000000, 0.2).fillRect(DOCK.x + 4, DOCK.y + 6, DOCK.w, DOCK.h);
    g.fillStyle(0xa5825a).fillRect(DOCK.x, DOCK.y, DOCK.w, DOCK.h);
    g.lineStyle(1, 0x82603e);
    for (let x = DOCK.x + 10; x < DOCK.x + DOCK.w; x += 10) g.lineBetween(x, DOCK.y, x, DOCK.y + DOCK.h);
    g.fillStyle(0xe8e8e8);
    [DOCK.x + 4, DOCK.x + DOCK.w - 8].forEach((x) => g.fillCircle(x, DOCK.y + 4, 2.5).fillCircle(x, DOCK.y + DOCK.h - 4, 2.5));
    bakeLayers(this, [g], W, H, -100);

    // cable railing along the deck's river side (gap for the ramp)
    const rail = this.add.graphics().setDepth(DECK.y + DECK.h + 2);
    rail.fillStyle(0x5a3f2c);
    for (let x = DECK.x; x <= DECK.x + DECK.w; x += 42) {
      if (x > RAMP.x - 10 && x < RAMP.x + RAMP.w + 10) continue;
      rail.fillRect(x - 2, DECK.y + DECK.h - 16, 4, 18);
    }
    rail.lineStyle(1, 0xd8dde2, 0.9);
    for (let k = 0; k < 4; k++) {
      const y = DECK.y + DECK.h - 14 + k * 4;
      rail.lineBetween(DECK.x, y, RAMP.x - 6, y).lineBetween(RAMP.x + RAMP.w + 6, y, DECK.x + DECK.w, y);
    }
    rail.fillStyle(0x7d5836).fillRect(DECK.x, DECK.y + DECK.h - 18, RAMP.x - DECK.x - 6, 3).fillRect(RAMP.x + RAMP.w + 6, DECK.y + DECK.h - 18, DECK.x + DECK.w - RAMP.x - RAMP.w - 6, 3);

    // the boat, tied up at the dock
    const boat = this.add.image(BOAT.x, BOAT.y, 'boat-top').setAngle(90).setDepth(BOAT.y);
    this.tweens.add({ targets: boat, y: BOAT.y + 1.5, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.text(BOAT.x, BOAT.y + 30, 'Malibu', { fontFamily: 'Baloo 2', fontSize: '20px', color: '#ffffff', stroke: '#1d3b52', strokeThickness: 4 }).setOrigin(0.5, 0).setScale(0.4).setDepth(BOAT.y + 1);
    this.add.text(W / 2, FAR_BANK - 22, 'Georgiana Slough', { fontFamily: 'Baloo 2', fontSize: '24px', color: '#d8eef8', stroke: '#1d3b52', strokeThickness: 4 }).setOrigin(0.5).setScale(0.45).setDepth(FAR_BANK);

    // reeds and trees on the far bank, trees along the near bank
    for (let x = 6; x < W; x += 14) this.add.image(x + rnd.between(-4, 4), FAR_BANK + 6 + rnd.between(-3, 3), 'reeds').setOrigin(0.5, 1).setDepth(FAR_BANK + 6);
    for (let x = 10; x < W; x += 38) {
      const y = FAR_BANK + 40 + rnd.between(0, 24);
      this.add.image(x + rnd.between(-10, 10), y, rnd.frac() < 0.5 ? 'tree-mid' : 'tree-big').setOrigin(0.5, 0.93).setDepth(y).setScale(rnd.realInRange(0.6, 0.9));
    }
    [[40, 120], [70, 220], [590, 110], [560, 230]].forEach(([x, y]) => this.add.image(x, y, 'tree-big').setOrigin(0.5, 0.93).setDepth(y).setScale(0.8));
    for (let x = 0; x < W; x += 16) {
      if (x > DOCK.x - 10 && x < DOCK.x + DOCK.w + 10) continue;
      this.add.image(x, WATER_Y + 4, 'reeds').setOrigin(0.5, 1).setDepth(WATER_Y + 4).setScale(0.8);
    }

    // the table (burgers come out later)
    const t = this.add.graphics().setDepth(TABLE.y + 10);
    t.fillStyle(0x000000, 0.15).fillRect(TABLE.x - 34, TABLE.y - 8, 72, 30);
    t.fillStyle(0x6b4a33).fillRect(TABLE.x - 36, TABLE.y - 12, 72, 26);
    t.fillStyle(0x86603f).fillRect(TABLE.x - 36, TABLE.y - 12, 72, 4);
    for (let i = 0; i < 5; i++) {
      const b = this.add.image(TABLE.x - 26 + i * 13, TABLE.y - 2, 'burger').setDepth(TABLE.y + 11).setVisible(false);
      this.burgers.push(b);
    }

    // golden hour wash
    const sun = this.add.rectangle(0, 0, 4000, 4000, 0xffa040, 0.12).setOrigin(0).setScrollFactor(0).setDepth(4000);
    sun.setBlendMode(Phaser.BlendModes.ADD);
  }

  /** Walkable: deck, ramp, dock, and the lawns beside the deck. */
  private walkable(x: number, y: number): boolean {
    return inRect(x, y, DECK) || inRect(x, y, RAMP) || inRect(x, y, DOCK) || inRect(x, y, LAWN_L) || inRect(x, y, LAWN_R);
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
    this.him.setTexture('him-down-0');
    this.tweens.add({
      targets: this.him,
      y: this.him.y + 48,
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
          this.him.setVisible(true).setPosition(startX, DOCK.y + DOCK.h + 10).setAlpha(0.6);
          this.tweens.add({
            targets: this.him,
            y: DOCK.y + 16,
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
    this.player.setPosition(TABLE.x + 40, TABLE.y + 30);
    this.him.setPosition(TABLE.x - 40, TABLE.y + 30);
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
      if (!this.walkable(d.x, d.y)) d.setPosition(Phaser.Math.Clamp(d.x, DECK.x + 10, DECK.x + DECK.w - 10), Phaser.Math.Clamp(d.y, DECK.y + 10, DECK.y + DECK.h - 20));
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
