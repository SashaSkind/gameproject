import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { InputManager } from '../systems/InputManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { showPhotos, showPhotoWall } from '../systems/Photos';
import { MomentRunner } from './oregon/moments';
import { Overlay } from '../ui/Overlay';
import { bakeLayers } from '../systems/bake';
import { InventoryManager } from '../systems/InventoryManager';

/**
 * Bonus chapter, part 2: the Half Dome cables. Alternate left and right to pull up the cables,
 * rest on the wooden boards to get your grip back, and try not to look down.
 */

const W = 360;
const H = 1300;
const TOP = 110;
const START = H - 120;
const BOARD_GAP = 95;
const CABLE_L = W / 2 - 26;
const CABLE_R = W / 2 + 26;

export class CablesScene extends Phaser.Scene {
  private climber!: Phaser.GameObjects.Image;
  private him!: Phaser.GameObjects.Image;
  private y = START;
  private grip = 100;
  private lastKey = 0;
  private ready = false;
  private done = false;
  private lookTimer = 7000;
  private looking = false;
  private gripBar!: Phaser.GameObjects.Graphics;
  private hud!: HTMLElement;

  constructor() {
    super('Cables');
  }

  create(): void {
    this.y = START;
    this.grip = 100;
    this.lastKey = 0;
    this.ready = false;
    this.done = false;
    this.looking = false;
    this.lookTimer = 7000;
    this.cameras.main.setBackgroundColor('#bcd8ee');
    this.cameras.main.setBounds(0, 0, W, H);
    const fit = () => this.cameras.main.setZoom(Math.max(WorldManager.zoomFor(this, 300), this.scale.width / W));
    fit();
    this.scale.on('resize', fit);
    this.events.once('shutdown', () => this.scale.off('resize', fit));
    InputManager.touchSuppressed = true;
    InputManager.setTouchVisible(false);
    this.events.once('shutdown', () => {
      InputManager.touchSuppressed = false;
      InputManager.setTouchVisible(true);
    });

    this.drawDome();
    this.him = this.add.image(W / 2 + 8, START + 70, 'him-up-0').setOrigin(0.5, 0.94).setDepth(20).setScale(1.25);
    this.climber = this.add.image(W / 2, START, 'elsie-up-0').setOrigin(0.5, 0.94).setDepth(21).setScale(1.25);
    this.gripBar = this.add.graphics().setScrollFactor(0).setDepth(100);

    this.hud = document.createElement('div');
    this.hud.className = 'bear-hud';
    this.hud.innerHTML = `🐻 ${CONTENT.yosemite.bearCounter}: <b>1</b><span>*</span>`;
    Overlay.root.appendChild(this.hud);
    this.events.once('shutdown', () => this.hud.remove());

    // key presses as events, so quick taps are never missed
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.pull(-1);
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this.pull(1);
    };
    window.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.pull(p.x < this.scale.width / 2 ? -1 : 1));
    this.cameras.main.startFollow(this.climber, true, 0.1, 0.1);
    this.cameras.main.fadeIn(1200, 255, 240, 210);
    void this.intro();
  }

  private async intro(): Promise<void> {
    await Overlay.card({ title: 'Half Dome', text: CONTENT.yosemite.morning, button: 'Next' });
    await showPhotos('yosemite:mist');
    await Overlay.card({ title: 'The cables', text: CONTENT.yosemite.cablesIntro, button: 'Grab the cables' });
    if (InventoryManager.has('hiking-boots')) Overlay.toast(CONTENT.bootsOn, 2500);
    this.ready = true;
  }

  private drawDome(): void {
    const rnd = new Phaser.Math.RandomDataGenerator(['halfdome']);
    const g = this.add.graphics();
    // sky and the valley far below
    g.fillStyle(0xbcd8ee).fillRect(0, 0, W, H);
    g.fillStyle(0x7fa0b8).fillRect(0, H - 60, W, 60);
    g.fillStyle(0x5f8a6a).fillRect(0, H - 30, W, 30);
    // the granite slope, widening toward the bottom
    g.fillStyle(0xa8a39a);
    g.fillPoints([{ x: W * 0.22, y: TOP - 40 }, { x: W * 0.78, y: TOP - 40 }, { x: W, y: H - 60 }, { x: 0, y: H - 60 }], true);
    g.fillStyle(0xbab5ac);
    g.fillPoints([{ x: W * 0.3, y: TOP - 40 }, { x: W * 0.62, y: TOP - 40 }, { x: W * 0.7, y: H - 60 }, { x: W * 0.2, y: H - 60 }], true);
    g.lineStyle(1, 0x8c877e, 0.8);
    for (let i = 0; i < 70; i++) {
      const x = rnd.between(10, W - 10);
      const y = rnd.between(TOP, H - 80);
      g.lineBetween(x, y, x + rnd.between(-14, 14), y + rnd.between(6, 22));
    }
    // summit dome top
    g.fillStyle(0xc6c1b8).fillEllipse(W / 2, TOP - 40, W * 0.6, 60);
    // boards and posts
    for (let y = START; y > TOP; y -= BOARD_GAP) {
      g.fillStyle(0x8a6440).fillRect(CABLE_L - 4, y - 2, CABLE_R - CABLE_L + 8, 6);
      g.fillStyle(0x3a3a3a).fillRect(CABLE_L - 3, y - 18, 3, 20).fillRect(CABLE_R, y - 18, 3, 20);
    }
    // the two cables
    g.lineStyle(2, 0x2a2a2a);
    g.lineBetween(CABLE_L - 2, TOP - 10, CABLE_L - 2, H - 60).lineBetween(CABLE_R + 1, TOP - 10, CABLE_R + 1, H - 60);
    bakeLayers(this, [g], W, H, -100);
    this.add.text(W / 2, TOP - 56, 'Half Dome summit', { fontFamily: 'Baloo 2', fontSize: '24px', color: '#2b2118' }).setOrigin(0.5).setScale(0.5).setDepth(5);
  }

  /** One hand over the other: -1 = left, 1 = right. */
  private pull(side: number): void {
    if (!this.ready || this.done || Overlay.isOpen() || this.looking) return;
    if (side === this.lastKey) {
      // same hand twice: a little slip
      this.y = Math.min(START, this.y + 4);
      this.cameras.main.shake(80, 0.002);
      return;
    }
    this.lastKey = side;
    if (this.grip <= 0) return;
    this.y -= 13;
    this.climber.setFlipX(side < 0);
    Sfx.step(0.06);
  }

  update(_t: number, dt: number): void {
    if (!this.climber) return;
    const sec = dt / 1000;

    // grip drains between boards and comes back while standing on one
    const nearestBoard = START - Math.round((START - this.y) / BOARD_GAP) * BOARD_GAP;
    const onBoard = Math.abs(this.y - nearestBoard) < 7;
    if (this.ready && !this.done) {
      this.grip = Phaser.Math.Clamp(this.grip + (onBoard ? 35 : -11) * sec, 0, 100);
      if (this.grip <= 0 && !onBoard) {
        // slide back to the board below
        const below = START - Math.floor((START - this.y) / BOARD_GAP) * BOARD_GAP;
        this.y = Math.min(START, this.y + 60 * sec);
        if (this.y >= below - 1) this.grip = 15;
        if (!Overlay.hasBubble('elsie')) Overlay.bubble('elsie', 'whoa whoa whoa', 'thought', 1500);
      }
      // now and then she looks down
      this.lookTimer -= dt;
      if (this.lookTimer <= 0 && !onBoard && this.y < START - 200) {
        this.lookTimer = Phaser.Math.Between(9000, 14000);
        this.looking = true;
        Overlay.bubble('elsie', CONTENT.yosemite.lookDown, 'thought', 2200);
        this.cameras.main.stopFollow();
        this.cameras.main.pan(W / 2, Math.min(H - 150, this.y + 380), 700, 'Sine.easeInOut', false, (_c, p) => {
          if (p === 1) {
            this.time.delayedCall(500, () => {
              this.cameras.main.pan(W / 2, this.y, 600, 'Sine.easeInOut', false, (_c2, p2) => {
                if (p2 === 1) {
                  this.cameras.main.startFollow(this.climber, true, 0.1, 0.1);
                  this.looking = false;
                }
              });
            });
          }
        });
      }
    }
    this.climber.y = Phaser.Math.Linear(this.climber.y, this.y, 0.3);
    this.him.y = Phaser.Math.Linear(this.him.y, Math.min(START + 70, this.y + 70), 0.05);
    this.climber.setTexture(onBoard ? 'elsie-up-0' : this.lastKey < 0 ? 'elsie-up-1' : 'elsie-up-2');

    const ep = WorldManager.toScreen(this, this.climber.x, this.climber.y - 34);
    Overlay.placeBubble('elsie', ep.x, ep.y);

    // grip meter
    this.gripBar.clear();
    const z = this.cameras.main.zoom;
    const bw = 140 / z;
    const bx = (this.scale.width / 2 - 70) / z + (this.scale.width / 2) * (1 - 1 / z);
    const by = (this.scale.height - 40) / z + (this.scale.height / 2) * (1 - 1 / z);
    this.gripBar.fillStyle(0x000000, 0.4).fillRoundedRect(bx - 4 / z, by - 4 / z, bw + 8 / z, 16 / z, 6 / z);
    this.gripBar.fillStyle(this.grip > 35 ? 0x5aa66b : 0xe86a5a).fillRect(bx, by, (bw * this.grip) / 100, 8 / z);
    Overlay.setObjective(this.done ? null : `Climb the cables. Grip: ${Math.round(this.grip)}%. Rest on the boards.`);

    if (!this.done && this.y <= TOP) void this.summit();
  }

  /** TEMP QA skip: to the top. */
  private moments: MomentRunner | null = null;

  qaSkip(): void {
    if (this.moments?.open) {
      this.moments.finish();
      return;
    }
    if (!this.done) void this.summit();
  }

  private async summit(): Promise<void> {
    this.done = true;
    Overlay.clearBubbles();
    Sfx.chime();
    Overlay.confetti(80);
    this.tweens.add({ targets: this.cameras.main, zoom: this.cameras.main.zoom * 0.7, duration: 1500 });
    await new Promise((r) => this.time.delayedCall(1500, r));
    InventoryManager.add('bear-technically');
    await showPhotos('yosemite:cables');
    await showPhotos('yosemite:summit');
    await Overlay.card({ title: CONTENT.yosemite.summit, text: CONTENT.yosemite.endCard, button: 'Next' });
    // the payoff for the bear joke
    await Overlay.card({ title: CONTENT.yosemite.bearHats.title, text: CONTENT.yosemite.bearHats.text, button: 'Show me' });
    await showPhotos('yosemite:bearhat');
    await Overlay.card({ title: CONTENT.yosemite.tripTitle, text: 'A bit more from the trip.', button: 'Next' });
    this.moments = new MomentRunner(this);
    for (const m of CONTENT.yosemite.trip) {
      await this.moments.run({ title: m.title, caption: m.caption, spec: m.spec, labels: { skip: 'skip', done: 'Next', next: 'Next' } });
      await showPhotos(m.photos);
    }
    this.moments = null;
    await showPhotoWall('yosemite');
    WorldManager.go(this, 'Backyard', { from: 'yosemite' }, 900);
  }
}
