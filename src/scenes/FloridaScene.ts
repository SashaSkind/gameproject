import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { Player, Walker } from '../entities/Player';
import { Companion } from '../entities/Companion';
import { type Interactable, nearestInteractable } from '../entities/Interactable';
import { InputManager } from '../systems/InputManager';
import { WorldManager } from '../systems/WorldManager';
import { InventoryManager } from '../systems/InventoryManager';
import { Sfx } from '../systems/Sfx';
import { Overlay } from '../ui/Overlay';
import { showPhotos } from '../systems/Photos';

/**
 * Bonus chapter: the Everglades, right before closing. The man at the gate lets them in; they hurry up the asphalt
 * path with swamp on one side and river on the other. Eyes and tails are partial finds, herons and turtles are decoys,
 * and the goal is one whole alligator. Then back to the gate.
 * Ground art: design/pixel/florida.py. Confirmed facts vs game-written parts: see content.ts.
 */

const W = 400;
const H = 1400;
const PATH = { x: 186, y: 96, w: 28, h: 1290 };
const LOT = { x: 20, y: 1328, w: 360, h: 62 };
const GATE_Y = 1290;
/** A little under two minutes until closing. */
const CLOSING_MS = 105000;

type Kind = 'eyes' | 'tail' | 'heron' | 'turtle' | 'gator';
interface Spot {
  kind: Kind;
  x: number;
  y: number;
  img: Phaser.GameObjects.Image;
  seen: boolean;
}

/** Game-written layout of what's in the water (decoys mixed in). The whole alligator is the last one. */
const SPOTS: Array<{ kind: Kind; x: number; y: number }> = [
  { kind: 'turtle', x: 250, y: 1160 },
  { kind: 'eyes', x: 152, y: 1060 },
  { kind: 'heron', x: 150, y: 960 },
  { kind: 'eyes', x: 250, y: 860 },
  { kind: 'tail', x: 146, y: 760 },
  { kind: 'turtle', x: 254, y: 660 },
  { kind: 'eyes', x: 250, y: 560 },
  { kind: 'tail', x: 252, y: 470 },
  { kind: 'heron', x: 252, y: 380 },
  { kind: 'gator', x: 140, y: 200 },
];

type Phase = 'gate' | 'walk' | 'selfie' | 'back' | 'done';

export class FloridaScene extends Phaser.Scene {
  private player!: Player;
  private him!: Companion;
  private gateMan!: Walker;
  private spots: Spot[] = [];
  private interactables: Interactable[] = [];
  private phase: Phase = 'gate';
  private ready = false;
  private clock = CLOSING_MS;
  private partials = 0;
  private closedToast = false;
  private clockEl: HTMLElement | null = null;
  private gator: Spot | null = null;
  /** Standing still for the selfie (he stays where he is put). */
  private posing = false;

  constructor() {
    super('Florida');
  }

  create(): void {
    this.phase = 'gate';
    this.ready = false;
    this.spots = [];
    this.interactables = [];
    this.clock = CLOSING_MS;
    this.partials = 0;
    this.closedToast = false;
    this.cameras.main.setBackgroundColor('#355f66');
    this.cameras.main.setBounds(0, 0, W, H);
    this.physics.world.setBounds(0, 0, W, H);
    // narrow map: zoom in enough that it always fills the width of the screen
    const fit = () => this.cameras.main.setZoom(Math.max(WorldManager.zoomFor(this, 280), this.scale.width / W));
    fit();
    this.scale.on('resize', fit);
    this.events.once('shutdown', () => this.scale.off('resize', fit));
    this.add.image(0, 0, 'fl-ground').setOrigin(0).setDepth(-100);

    this.gateMan = new Walker(this, 146, GATE_Y + 34, 'ranger');
    (this.gateMan.body as Phaser.Physics.Arcade.Body).enable = false;
    this.player = new Player(this, 214, 1370);
    this.him = new Companion(this, 196, 1378);

    for (const s of SPOTS) {
      const img = this.add.image(s.x, s.y, `fl-${s.kind}`).setDepth(s.y - 1);
      if (s.kind === 'gator') img.setVisible(false).setScale(1.1);
      if (s.kind === 'eyes' || s.kind === 'tail') img.setAlpha(0.85);
      const spot: Spot = { ...s, img, seen: false };
      this.spots.push(spot);
      if (s.kind === 'eyes' || s.kind === 'gator') {
        this.tweens.add({ targets: img, y: s.y + 1, duration: 1400 + Math.random() * 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
      this.interactables.push({
        x: s.x,
        y: s.y,
        radius: 84,
        label: () => (this.phase === 'walk' && !spot.seen && spot.img.visible ? (s.kind === 'gator' ? 'Look! Is that...' : 'Look closer') : null),
        action: () => this.look(spot),
      });
    }
    // ripples around the eyes and tails
    this.time.addEvent({
      delay: 900,
      loop: true,
      callback: () => {
        for (const s of this.spots) {
          if (!s.img.visible || s.kind === 'heron' || s.kind === 'turtle') continue;
          const ring = this.add.ellipse(s.x, s.y + 3, 10, 3).setStrokeStyle(1, 0xbfe0e0, 0.7).setDepth(s.y - 2);
          this.tweens.add({ targets: ring, scaleX: 3, scaleY: 3, alpha: 0, duration: 1400, onComplete: () => ring.destroy() });
        }
      },
    });

    // evening light
    const dusk = this.add.rectangle(0, 0, 4000, 4000, 0xff9a50, 0.12).setOrigin(0).setScrollFactor(0).setDepth(4000);
    dusk.setBlendMode(Phaser.BlendModes.ADD);

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.fadeIn(800, 0, 0, 0);
    // a big closing-time clock at the top
    this.clockEl = document.createElement('div');
    this.clockEl.className = 'closing-clock hidden';
    Overlay.root.appendChild(this.clockEl);
    this.events.once('shutdown', () => {
      this.clockEl?.remove();
      this.clockEl = null;
    });
    Sfx.loop('creek', 0.25);
    Sfx.music('day');
    void this.intro();
  }

  private async intro(): Promise<void> {
    const f = CONTENT.florida;
    await Overlay.card({ title: f.introCard.title, text: f.introCard.text, button: 'Hurry!' });
    Overlay.bubble('gate', f.gateWave, 'say', 2600);
    this.tweens.add({ targets: this.gateMan, y: this.gateMan.y - 2, duration: 160, yoyo: true, repeat: 5 });
    Overlay.toast(f.howTo, 4500);
    this.phase = 'walk';
    this.ready = true;
  }

  private walkable(x: number, y: number): boolean {
    const inR = (r: { x: number; y: number; w: number; h: number }) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    return inR(PATH) || inR(LOT);
  }

  private async look(s: Spot): Promise<void> {
    if (s.seen) return;
    s.seen = true;
    const f = CONTENT.florida;
    switch (s.kind) {
      case 'eyes':
      case 'tail':
        this.partials++;
        Overlay.toast(`${s.kind === 'eyes' ? f.eyes : f.tail} ${f.keepGoing}`, 2400);
        Sfx.twinkle(1 + this.partials * 0.1);
        this.himExcited();
        // it slips under
        this.tweens.add({ targets: s.img, alpha: 0, y: s.y + 4, duration: 1600, delay: 600, onComplete: () => s.img.setVisible(false) });
        break;
      case 'heron':
        Overlay.toast(f.heron, 2200);
        this.tweens.add({ targets: s.img, x: s.x + (s.x < 200 ? -200 : 200), y: s.y - 160, duration: 1800, ease: 'Quad.easeIn', onComplete: () => s.img.setVisible(false) });
        Sfx.rustle(0, 0.3);
        break;
      case 'turtle':
        Overlay.toast(f.turtle, 2200);
        this.tweens.add({ targets: s.img, alpha: 0.2, duration: 900, delay: 500 });
        Sfx.pop();
        break;
      case 'gator':
        await this.foundGator(s);
        break;
    }
  }

  private himExcited(): void {
    Overlay.bubble('him', Phaser.Utils.Array.GetRandom(CONTENT.florida.himExcited) as string, 'say', 2000);
    this.tweens.add({ targets: this.him, y: this.him.y - 4, duration: 120, yoyo: true, repeat: 2 });
  }

  private async foundGator(s: Spot): Promise<void> {
    this.ready = false;
    this.player.setVelocity(0, 0);
    const f = CONTENT.florida;
    Sfx.chime();
    Overlay.confetti(60);
    this.cameras.main.pan(s.x + 30, s.y, 900, 'Sine.easeInOut');
    this.himExcited();
    this.time.delayedCall(900, () => Overlay.bubble('elsie', f.elsieExcited, 'thought', 2600));
    this.tweens.add({ targets: s.img, x: s.x - 18, duration: 9000, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
    await new Promise((r) => this.time.delayedCall(2600, r));
    await Overlay.card({ title: 'A whole alligator!', text: f.full, after: f.selfieGoal, button: 'Get the selfie' });
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.gator = s;
    this.phase = 'selfie';
    this.interactables.push({
      x: s.x + 30,
      y: s.y,
      radius: 110,
      label: () => (this.phase === 'selfie' ? f.selfieLabel : null),
      action: () => this.selfie(),
    });
    this.ready = true;
  }

  /** The selfie with the alligator: the two of them, the gator behind, a flash, and the picture. */
  private async selfie(): Promise<void> {
    if (this.phase !== 'selfie' || !this.gator) return;
    this.ready = false;
    this.phase = 'back';
    this.player.setVelocity(0, 0);
    const f = CONTENT.florida;
    // pose: side by side on the path, facing the camera, the gator in the water behind them
    this.posing = true;
    this.player.setPosition(194, this.gator.y + 26);
    this.him.warp(210, this.gator.y + 26);
    this.player.animate(0, 0, 16);
    this.player.setTexture('elsie-down-0');
    this.him.setTexture('him-down-0');
    this.cameras.main.stopFollow();
    this.cameras.main.pan(this.gator.x + 50, this.gator.y + 10, 500, 'Sine.easeInOut');
    Overlay.bubble('him', '*so excited*', 'say', 1500);
    await new Promise((r) => this.time.delayedCall(1100, r));
    Overlay.clearBubbles();
    await new Promise((r) => this.time.delayedCall(60, r));
    // take the picture of the game screen
    const shot = await new Promise<string | null>((resolve) => {
      try {
        // the middle of the screen, a little wider than tall, like a phone photo
        const cw = this.scale.width;
        const ch = this.scale.height;
        const h = Math.round(ch * 0.8);
        const w = Math.min(cw, Math.round(h * 1.25));
        this.game.renderer.snapshotArea(Math.round((cw - w) / 2), Math.round((ch - h) / 2), w, h, (img) => resolve(img instanceof HTMLImageElement ? img.src : null));
      } catch {
        resolve(null);
      }
    });
    Sfx.pop();
    this.cameras.main.flash(300, 255, 255, 255);
    await new Promise((r) => this.time.delayedCall(450, r));
    InventoryManager.add('everglades-gator');
    if (shot) await Overlay.reader({ title: f.selfieTitle, text: '', style: 'photo', image: shot, caption: f.selfieCaption });
    await showPhotos('florida:gator');
    this.posing = false;
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    Overlay.toast(f.turnBack, 2600);
    this.ready = true;
  }

  private async finish(): Promise<void> {
    this.phase = 'done';
    this.ready = false;
    this.player.setVelocity(0, 0);
    Overlay.bubble('gate', '*waves goodbye*', 'say', 2000);
    await Overlay.card({ title: 'The Everglades', text: CONTENT.florida.endCard, button: 'Next' });
    await showPhotos('florida:path');
    WorldManager.go(this, 'Manatees', {}, 900);
  }

  /** TEMP QA skip: next thing in the water, then the alligator, then the gate. */
  qaSkip(): void {
    if (!this.ready || WorldManager.busy) return;
    if (this.phase === 'walk') {
      const next = this.spots.find((s) => !s.seen && (s.kind !== 'gator' || s.img.visible)) ?? this.spots.find((s) => s.kind === 'gator')!;
      if (next.kind === 'gator') next.img.setVisible(true);
      this.player.setPosition(200, next.y + 10);
      this.him.warp(196, next.y + 26);
      void this.look(next);
    } else if (this.phase === 'selfie') {
      void this.selfie();
    } else if (this.phase === 'back') {
      this.player.setPosition(200, GATE_Y + 50);
      this.him.warp(196, GATE_Y + 40);
    }
  }

  update(_t: number, dt: number): void {
    if (!this.player) return;
    const prev = { x: this.player.x, y: this.player.y };
    this.player.drive(this.ready && !Overlay.isOpen() ? InputManager.move() : { x: 0, y: 0 }, dt);
    if (!this.walkable(this.player.x, this.player.y)) {
      // slide along the edge of the path instead of stopping dead
      const x = Phaser.Math.Clamp(this.player.x, PATH.x, PATH.x + PATH.w);
      if (this.walkable(x, this.player.y)) this.player.setX(x);
      else this.player.setPosition(prev.x, prev.y);
    }
    if (!this.posing) this.him.follow(this.player, dt);
    this.gateMan.setDepth(this.gateMan.y);

    // the whole alligator only shows up near the end of the path
    const gator = this.spots.find((s) => s.kind === 'gator')!;
    if (this.phase === 'walk' && !gator.img.visible && this.player.y < 330) {
      gator.img.setVisible(true).setAlpha(0);
      this.tweens.add({ targets: gator.img, alpha: 1, duration: 1200 });
    }

    if ((this.phase === 'walk' || this.phase === 'selfie') && this.ready && !Overlay.isOpen()) {
      this.clock = Math.max(0, this.clock - dt);
      if (this.clock === 0 && !this.closedToast) {
        this.closedToast = true;
        Overlay.toast(CONTENT.florida.closing, 2400);
      }
    }
    if (this.phase === 'back' && this.ready && this.player.y > GATE_Y + 30) void this.finish();

    // bubbles follow the people
    const place = (key: string, x: number, y: number) => {
      const p = WorldManager.toScreen(this, x, y);
      Overlay.placeBubble(key, p.x, p.y);
    };
    place('him', this.him.x, this.him.y - 30);
    place('elsie', this.player.x, this.player.y - 30);
    place('gate', this.gateMan.x, this.gateMan.y - 30);

    const secs = Math.ceil(this.clock / 1000);
    if (this.clockEl) {
      const counting = this.phase === 'walk' || this.phase === 'selfie';
      this.clockEl.classList.toggle('hidden', !counting);
      this.clockEl.classList.toggle('late', secs <= 30);
      const t = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
      if (this.clockEl.dataset.t !== t) {
        this.clockEl.dataset.t = t;
        this.clockEl.textContent = secs > 0 ? `⏰ Park closes in ${t}` : '⏰ Closing time!';
      }
    }
    Overlay.setObjective(
      this.phase === 'walk'
        ? `Find a whole alligator and take a selfie with it. Seen so far: ${this.partials} eyes and tails`
        : this.phase === 'selfie'
          ? 'Get close and take a selfie with the alligator!'
          : this.phase === 'back'
            ? 'Back to the gate.'
            : null,
    );
    if (!this.ready || Overlay.isOpen() || WorldManager.busy) {
      Overlay.setPrompt(null);
      return;
    }
    const near = nearestInteractable(this.interactables, this.player.x, this.player.y);
    Overlay.setPrompt(near ? near.label() : null);
    if (near && InputManager.consumeInteract()) void near.action();
  }
}
