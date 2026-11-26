import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { Player, Walker } from '../entities/Player';
import { Companion } from '../entities/Companion';
import { type Interactable, nearestInteractable } from '../entities/Interactable';
import { DarkOverlay, type Light } from '../lighting/DarkOverlay';
import { InputManager } from '../systems/InputManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { Overlay } from '../ui/Overlay';
import { bakeLayers } from '../systems/bake';

/**
 * Bonus chapter, part 1: Upper Pines Campground at night. A ranger warns about a bear ~100 feet away,
 * and the whole campground shouts "hey bear". A bear counter sits in the corner (the truck bear counts).
 */

const W = 560;
const H = 420;
const SITE = { x: 280, y: 220 };
const NEIGHBORS = [
  { x: 70, y: 90 },
  { x: 480, y: 80 },
  { x: 60, y: 350 },
  { x: 500, y: 340 },
];

type Phase = 'arrive' | 'warned' | 'shouting' | 'sleep' | 'done';

export class YosemiteScene extends Phaser.Scene {
  private player!: Player;
  private him!: Companion;
  private ranger!: Walker;
  private dark!: DarkOverlay;
  private phase: Phase = 'arrive';
  private ready = false;
  private shouts = 0;
  private hud!: HTMLElement;
  private heyBtn!: HTMLButtonElement;
  private interactables: Interactable[] = [];
  private campLights: Light[] = [];
  private fire!: Phaser.GameObjects.Image;

  constructor() {
    super('Yosemite');
  }

  create(): void {
    this.phase = 'arrive';
    this.ready = false;
    this.shouts = 0;
    this.interactables = [];
    this.campLights = [];
    this.cameras.main.setBackgroundColor('#0d140f');
    this.cameras.main.setBounds(0, 0, W, H);
    this.physics.world.setBounds(20, 30, W - 40, H - 50);
    WorldManager.bindZoom(this, 280);

    this.drawCamp();
    this.player = new Player(this, SITE.x - 30, SITE.y + 40);
    (this.player.body as Phaser.Physics.Arcade.Body).setCollideWorldBounds(true);
    this.him = new Companion(this, SITE.x - 44, SITE.y + 44);
    this.ranger = new Walker(this, -20, SITE.y + 10, 'ranger');
    (this.ranger.body as Phaser.Physics.Arcade.Body).enable = false;
    this.dark = new DarkOverlay(this);
    this.dark.alpha = 0.9;

    this.buildHud();
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH' && !e.repeat && this.ready && !Overlay.isOpen()) this.heyBear();
    };
    window.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    const ranger = this.ranger;
    this.interactables.push({
      get x() {
        return ranger.x;
      },
      get y() {
        return ranger.y;
      },
      radius: 30,
      label: () => (this.phase === 'arrive' && ranger.x > 40 ? `Talk to the ${CONTENT.yosemite.ranger.toLowerCase()}` : null),
      action: () => this.warn(),
    });
    this.interactables.push({
      x: SITE.x + 60,
      y: SITE.y - 50,
      radius: 32,
      label: () => (this.phase === 'sleep' ? CONTENT.yosemite.sleep : null),
      action: () => this.sleep(),
    });

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.fadeIn(800, 0, 0, 0);
    Sfx.loop('night', 0.45);
    void this.intro();
  }

  private async intro(): Promise<void> {
    await Overlay.card({ title: CONTENT.yosemite.introCard.title, text: CONTENT.yosemite.introCard.text, button: 'Next' });
    await Overlay.card({ title: '🐻 +1', text: CONTENT.yosemite.truckBear, button: 'Set up camp' });
    this.ready = true;
    // the ranger walks in from the road
    this.time.delayedCall(2500, () => {
      this.tweens.add({
        targets: this.ranger,
        x: SITE.x - 90,
        duration: 3000,
        onUpdate: () => this.ranger.animate(1, 0, 16),
        onComplete: () => {
          this.ranger.animate(0, 0, 16);
          Overlay.toast('A ranger is walking over...', 2500);
        },
      });
    });
  }

  private buildHud(): void {
    this.hud = document.createElement('div');
    this.hud.className = 'bear-hud';
    this.hud.innerHTML = `🐻 ${CONTENT.yosemite.bearCounter}: <b>1</b><span>*</span>`;
    this.hud.title = 'The one in the ranger truck counts.';
    Overlay.root.appendChild(this.hud);
    this.heyBtn = document.createElement('button');
    this.heyBtn.className = 'btn hey-bear hidden';
    this.heyBtn.textContent = 'Hey bear!';
    this.heyBtn.addEventListener('click', () => this.heyBear());
    Overlay.root.appendChild(this.heyBtn);
    this.events.once('shutdown', () => {
      this.hud.remove();
      this.heyBtn.remove();
    });
  }

  private drawCamp(): void {
    const rnd = new Phaser.Math.RandomDataGenerator(['upperpines']);
    const g = this.add.graphics();
    g.fillStyle(0x2a3a26).fillRect(0, 0, W, H);
    g.fillStyle(0x34472e);
    for (let i = 0; i < 300; i++) g.fillCircle(rnd.between(0, W), rnd.between(0, H), rnd.between(2, 6));
    // campground loop road
    g.lineStyle(26, 0x4a4640).strokeEllipse(W / 2, H / 2, W - 120, H - 110);
    g.lineStyle(22, 0x5a554e).strokeEllipse(W / 2, H / 2, W - 120, H - 110);
    // site pads
    g.fillStyle(0x7a6a52).fillEllipse(SITE.x, SITE.y, 150, 96);
    NEIGHBORS.forEach((n) => g.fillStyle(0x6a5c48).fillEllipse(n.x, n.y, 90, 60));
    bakeLayers(this, [g], W, H, -100);

    this.add.text(W / 2, 22, 'Upper Pines Campground', { fontFamily: 'Baloo 2', fontSize: '24px', color: '#d8c8a0', stroke: '#111', strokeThickness: 4 }).setOrigin(0.5).setScale(0.45).setDepth(50);

    // our site: tent, table, bear box, campfire
    this.add.image(SITE.x + 60, SITE.y - 30, 'tent').setOrigin(0.5, 0.9).setDepth(SITE.y - 30);
    this.add.image(SITE.x - 45, SITE.y - 34, 'table-picnic').setDepth(SITE.y - 34);
    this.add.image(SITE.x + 20, SITE.y + 38, 'bearbox').setDepth(SITE.y + 38);
    this.fire = this.add.image(SITE.x, SITE.y, 'campfire').setDepth(SITE.y);
    this.tweens.add({ targets: this.fire, scaleY: 1.12, duration: 160, yoyo: true, repeat: -1 });
    this.campLights.push({ x: SITE.x, y: SITE.y - 4, r: 90 });
    // other campers' tents and lanterns
    NEIGHBORS.forEach((n, i) => {
      this.add.image(n.x, n.y - 6, 'tent').setOrigin(0.5, 0.9).setDepth(n.y - 6).setTint([0x7fb0e0, 0xe0d070, 0x90d090, 0xd090c0][i]);
      const lamp = this.add.image(n.x + 22, n.y + 4, 'glow').setScale(0.3).setTint(0xfff0b0).setDepth(6000);
      void lamp;
      this.campLights.push({ x: n.x + 22, y: n.y + 4, r: 44 });
    });
    // pines all around
    for (let i = 0; i < 70; i++) {
      const x = rnd.between(0, W);
      const y = rnd.between(0, H);
      if (Math.hypot(x - SITE.x, y - SITE.y) < 100) continue;
      if (NEIGHBORS.some((n) => Math.hypot(x - n.x, y - n.y) < 50)) continue;
      this.add.image(x, y, 'pine-night').setOrigin(0.5, 0.95).setDepth(y).setScale(rnd.realInRange(0.7, 1));
    }
  }

  // ---------- story ----------

  private async warn(): Promise<void> {
    this.phase = 'warned';
    await Overlay.dialogue(CONTENT.yosemite.rangerLines, CONTENT.yosemite.ranger);
    this.tweens.add({ targets: this.ranger, x: -30, duration: 3000, onUpdate: () => this.ranger.animate(-1, 0, 16) });
    this.phase = 'shouting';
    this.heyBtn.classList.remove('hidden');
    Overlay.toast(CONTENT.yosemite.heyBearHint, 4000);
    // the campground starts shouting
    this.time.delayedCall(1500, () => this.campersShout());
  }

  /** TEMP QA skip: ranger, shouting, bed. */
  qaSkip(): void {
    if (WorldManager.busy) return;
    if (this.phase === 'arrive' && this.ready) void this.warn();
    else if (this.phase === 'shouting' || this.phase === 'sleep') this.sleep();
  }

  private campersShout(): void {
    NEIGHBORS.forEach((_n, i) => {
      this.time.delayedCall(i * 500 + Math.random() * 400, () => {
        Overlay.bubble(`camper${i}`, Phaser.Utils.Array.GetRandom(CONTENT.yosemite.campers) as string, 'say', 2000);
      });
    });
  }

  private heyBear(): void {
    if (this.phase !== 'shouting' && this.phase !== 'sleep') return;
    Overlay.bubble('elsie', CONTENT.yosemite.heyBear, 'say', 1600);
    Sfx.bark();
    this.shouts++;
    this.time.delayedCall(700, () => this.campersShout());
    if (this.shouts >= 3 && this.phase === 'shouting') {
      this.phase = 'sleep';
      this.time.delayedCall(2500, () => Overlay.toast('Still no bear. Time for bed.', 3000));
    }
  }

  private sleep(): void {
    this.phase = 'done';
    this.ready = false;
    this.heyBtn.classList.add('hidden');
    Overlay.clearBubbles();
    this.cameras.main.fadeOut(1200, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      Sfx.stopAll();
      this.scene.start('Cables');
    });
  }

  update(_t: number, dt: number): void {
    if (!this.player) return;
    const move = this.ready && !Overlay.isOpen() ? InputManager.move() : { x: 0, y: 0 };
    this.player.drive(move, dt);
    this.him.follow(this.player, dt);
    this.ranger.setDepth(this.ranger.y);
    this.fire.setDepth(SITE.y);


    const flick = 0.92 + Math.random() * 0.08;
    this.dark.update([{ x: this.player.x, y: this.player.y - 10, r: 60 }, ...this.campLights.map((l, i) => (i === 0 ? { ...l, r: l.r * flick } : l))]);

    const ep = WorldManager.toScreen(this, this.player.x, this.player.y - 30);
    Overlay.placeBubble('elsie', ep.x, ep.y);
    NEIGHBORS.forEach((n, i) => {
      const p = WorldManager.toScreen(this, n.x, n.y - 30);
      Overlay.placeBubble(`camper${i}`, p.x, p.y);
    });

    Overlay.setObjective(
      this.phase === 'arrive'
        ? 'Hang out by the campfire.'
        : this.phase === 'shouting'
          ? 'Shout "hey bear!" with everyone (H).'
          : this.phase === 'sleep'
            ? 'Crawl into the tent.'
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
