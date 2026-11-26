import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { Player, Walker } from '../entities/Player';
import { Companion } from '../entities/Companion';
import { type Interactable, nearestInteractable } from '../entities/Interactable';
import { InputManager } from '../systems/InputManager';
import { WorldManager } from '../systems/WorldManager';
import { InventoryManager } from '../systems/InventoryManager';
import { Sfx } from '../systems/Sfx';
import { showPhotos } from '../systems/Photos';
import { Overlay } from '../ui/Overlay';
import { MomentRunner } from './oregon/moments';

/**
 * Bonus chapter: Bobotov Kuk, Montenegro. Start at the parking lot at dawn, where a dog is waiting. He leads the way
 * up (running ahead and coming back), chases off mountain goats and hops across the rope section; the top is in fog,
 * there's a summit box covered in stickers, and about halfway down he goes off with another group.
 * Ground art: design/pixel/montenegro.py (PATH matches it). Confirmed facts vs game-written parts: see content.ts.
 */

const W = 480;
const H = 1500;
const PATH: Array<[number, number]> = [
  [240, 1440], [240, 1360], [150, 1290], [330, 1210], [140, 1130], [320, 1050], [180, 980], [300, 900],
  [200, 820], [290, 740], [210, 660], [260, 590], [240, 520], [240, 400], [230, 330], [250, 250], [240, 172],
];
const ROPE_START = 12;
const ANCHORS = [520, 480, 440, 400];
const LOT = { x: 12, y: 1404, w: W - 24, h: 86 };
const BOX = { x: 266, y: 170 };
const GOATS: Array<[number, number]> = [[318, 884], [196, 646], [268, 300]];
/** Half way down (by distance along the trail): where the dog goes off with another group. */
const HALFWAY_INDEX = 7;
const PATH_HALF_WIDTH = 15;

type Phase = 'lot' | 'up' | 'rope' | 'summit' | 'down' | 'done';
type DogMode = 'wait' | 'lead' | 'chase' | 'rope' | 'sit' | 'leave';

export class MontenegroScene extends Phaser.Scene {
  private player!: Player;
  private him!: Companion;
  private dog!: Phaser.GameObjects.Sprite;
  private phase: Phase = 'lot';
  private ready = false;
  private interactables: Interactable[] = [];
  private cum: number[] = [];
  private total = 0;
  private dogMode: DogMode = 'wait';
  private dogS = 0;
  private dogTrot = 0;
  private dogStepT = 0;
  private aheadTimer = 6000;
  private runningAhead = 0;
  private goats: Array<{ img: Phaser.GameObjects.Image; gone: boolean }> = [];
  private ropeIdx = 0;
  private climbing = false;
  private fog!: Phaser.GameObjects.Rectangle;
  private fogPuffs: Phaser.GameObjects.Image[] = [];
  private fogParted = false;
  private dawn!: Phaser.GameObjects.Rectangle;
  private bestS = 0;
  private dogGone = false;
  private moments!: MomentRunner;

  constructor() {
    super('Montenegro');
  }

  create(): void {
    this.phase = 'lot';
    this.ready = false;
    this.interactables = [];
    this.goats = [];
    this.fogPuffs = [];
    this.fogParted = false;
    this.dogMode = 'wait';
    this.ropeIdx = 0;
    this.climbing = false;
    this.bestS = 0;
    this.dogGone = false;
    this.moments = new MomentRunner(this);
    this.cum = [0];
    for (let i = 1; i < PATH.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]));
    this.total = this.cum[this.cum.length - 1];

    this.cameras.main.setBackgroundColor('#c9c4b8');
    this.cameras.main.setBounds(0, 0, W, H);
    this.physics.world.setBounds(0, 0, W, H);
    // narrow map: zoom in enough that it always fills the width of the screen
    const fit = () => this.cameras.main.setZoom(Math.max(WorldManager.zoomFor(this, 300), this.scale.width / W));
    fit();
    this.scale.on('resize', fit);
    this.events.once('shutdown', () => this.scale.off('resize', fit));
    this.add.image(0, 0, 'mne-ground').setOrigin(0).setDepth(-100);

    this.player = new Player(this, 214, 1462);
    this.him = new Companion(this, 196, 1470);
    this.dog = this.add.sprite(262, 1414, 'dog-Shep-sit').setOrigin(0.5, 0.9).setScale(1.45).setFlipX(true);

    GOATS.forEach(([x, y]) => this.goats.push({ img: this.add.image(x, y, 'mne-goat').setOrigin(0.5, 0.9).setDepth(y).setFlipX(x > 240), gone: false }));
    this.add.image(BOX.x, BOX.y, 'mne-summit-box').setOrigin(0.5, 1).setDepth(BOX.y).setScale(1.2);

    const dog = this.dog;
    this.interactables.push({
      get x() {
        return dog.x;
      },
      get y() {
        return dog.y;
      },
      radius: 30,
      label: () => (this.phase === 'lot' ? `Say hi to ${CONTENT.montenegro.dogLabel}` : null),
      action: () => this.meetDog(),
    });
    this.interactables.push({
      get x() {
        return dog.x;
      },
      get y() {
        return dog.y;
      },
      radius: 26,
      penalty: 20,
      label: () => (this.phase !== 'lot' && !this.dogGone && this.dogMode !== 'leave' ? `Pet ${CONTENT.montenegro.dogLabel}` : null),
      action: () => {
        this.hearts(this.dog.x, this.dog.y - 20);
        this.dog.setTexture('dog-Shep-wag');
      },
    });
    this.interactables.push({
      get x() {
        return 240;
      },
      get y() {
        return ANCHORS[0];
      },
      radius: 30,
      label: () => (this.phase === 'rope' && !this.climbing ? CONTENT.montenegro.ropeGrab : null),
      action: () => this.climb(),
    });
    this.interactables.push({
      x: BOX.x,
      y: BOX.y + 8,
      radius: 32,
      label: () => (this.phase === 'summit' ? CONTENT.montenegro.summitBox : null),
      action: () => this.summitBox(),
    });

    // fog for the top, and a dawn tint that lifts as the morning goes on
    this.fog = this.add.rectangle(0, 0, 4000, 4000, 0xf2f5f8, 0).setOrigin(0).setScrollFactor(0).setDepth(5000);
    for (let i = 0; i < 7; i++) {
      const p = this.add.image(Phaser.Math.Between(0, W), Phaser.Math.Between(60, 520), 'glow').setTint(0xffffff).setScale(Phaser.Math.FloatBetween(5, 9), Phaser.Math.FloatBetween(2.5, 4)).setAlpha(0).setDepth(4900);
      this.tweens.add({ targets: p, x: p.x + Phaser.Math.Between(-80, 80), duration: Phaser.Math.Between(6000, 11000), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.fogPuffs.push(p);
    }
    this.dawn = this.add.rectangle(0, 0, 4000, 4000, 0x6a5aa8, 0.32).setOrigin(0).setScrollFactor(0).setDepth(4800);
    this.dawn.setBlendMode(Phaser.BlendModes.MULTIPLY);

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.fadeIn(800, 0, 0, 0);
    Sfx.music('day');
    void this.intro();
  }

  private async intro(): Promise<void> {
    const m = CONTENT.montenegro;
    await Overlay.card({ title: m.nightCard.title, text: m.nightCard.text, button: 'Next', night: true });
    await Overlay.card({ title: m.dawnCard.title, text: m.dawnCard.text, button: 'Start hiking' });
    await showPhotos('mne:fog');
    Overlay.toast(InventoryManager.has('hiking-boots') ? `${m.dogHint} ${CONTENT.bootsOn}` : m.dogHint, 3600);
    this.ready = true;
  }

  // ---------- the trail ----------

  /** Point at distance s along the trail. */
  private at(s: number): { x: number; y: number } {
    s = Phaser.Math.Clamp(s, 0, this.total);
    let i = 1;
    while (i < this.cum.length - 1 && this.cum[i] < s) i++;
    const t = (s - this.cum[i - 1]) / (this.cum[i] - this.cum[i - 1] || 1);
    return { x: PATH[i - 1][0] + (PATH[i][0] - PATH[i - 1][0]) * t, y: PATH[i - 1][1] + (PATH[i][1] - PATH[i - 1][1]) * t };
  }

  /** Nearest point on the trail: position, distance along it, and distance from it. */
  private nearest(x: number, y: number): { x: number; y: number; s: number; d: number } {
    let best = { x: PATH[0][0], y: PATH[0][1], s: 0, d: Infinity };
    for (let i = 1; i < PATH.length; i++) {
      const [x0, y0] = PATH[i - 1];
      const [x1, y1] = PATH[i];
      const vx = x1 - x0;
      const vy = y1 - y0;
      const L = vx * vx + vy * vy || 1;
      const t = Phaser.Math.Clamp(((x - x0) * vx + (y - y0) * vy) / L, 0, 1);
      const px = x0 + vx * t;
      const py = y0 + vy * t;
      const d = Math.hypot(x - px, y - py);
      if (d < best.d) best = { x: px, y: py, s: this.cum[i - 1] + Math.sqrt(L) * t, d };
    }
    return best;
  }

  private keepOnTrail(): void {
    const p = this.player;
    if (p.x > LOT.x && p.x < LOT.x + LOT.w && p.y > LOT.y && p.y < LOT.y + LOT.h) return;
    const n = this.nearest(p.x, p.y);
    // the rope section is climbed with the rope, not walked
    const ropeY0 = ANCHORS[ANCHORS.length - 1];
    if (this.phase === 'rope' || (this.phase === 'up' && n.s > this.cum[ROPE_START] - 2)) {
      if (this.phase === 'up') void this.startRope();
      if (!this.climbing) p.setPosition(240, Math.max(p.y, ANCHORS[this.ropeIdx]));
      return;
    }
    if (this.phase === 'down' && p.y > ropeY0 - 6 && p.y < ANCHORS[0] + 4) {
      // going down the ropes is quick: just slide to the bottom
      p.setPosition(240, ANCHORS[0] + 8);
      return;
    }
    if (this.phase === 'summit' && p.y > ropeY0 - 4) p.setPosition(p.x, ropeY0 - 4);
    if (n.d > PATH_HALF_WIDTH) {
      const k = PATH_HALF_WIDTH / n.d;
      p.setPosition(n.x + (p.x - n.x) * k, n.y + (p.y - n.y) * k);
    }
  }

  // ---------- story ----------

  private async meetDog(): Promise<void> {
    if (this.phase !== 'lot') return;
    this.ready = false;
    this.dog.setTexture('dog-Shep-wag').setFlipX(this.player.x < this.dog.x);
    Sfx.bark();
    this.hearts(this.dog.x, this.dog.y - 20);
    await Overlay.dialogue(CONTENT.montenegro.meetDog);
    await showPhotos('mne:dog');
    Overlay.toast(CONTENT.montenegro.pawPatrol, 3200);
    this.phase = 'up';
    this.dogMode = 'lead';
    this.dogS = this.nearest(this.dog.x, this.dog.y).s;
    this.ready = true;
    this.time.delayedCall(4000, () => Overlay.toast(CONTENT.montenegro.dogLeads, 3000));
  }

  private async startRope(): Promise<void> {
    if (this.phase !== 'up') return;
    this.phase = 'rope';
    this.ropeIdx = 0;
    this.player.setVelocity(0, 0).setPosition(240, ANCHORS[0] + 6);
    Overlay.toast(CONTENT.montenegro.ropeIntro, 3000);
    // the dog doesn't need ropes
    this.dogMode = 'rope';
    const hops = [ANCHORS[0] - 6, 476, 446, 418, ANCHORS[ANCHORS.length - 1] - 14];
    hops.forEach((y, i) =>
      this.time.delayedCall(700 + i * 330, () => {
        this.tweens.add({ targets: this.dog, x: 240 + (i % 2 ? 12 : -10), y, duration: 260, ease: 'Quad.easeOut' });
        this.tweens.add({ targets: this.dog, scaleY: 1.6, duration: 130, yoyo: true });
        this.dog.setTexture(`dog-Shep-w${i % 4}`);
      }),
    );
    this.time.delayedCall(700 + hops.length * 330 + 200, () => {
      Overlay.toast(CONTENT.montenegro.ropeDogHop, 2800);
      this.dog.setTexture('dog-Shep-sit').setFlipX(false);
    });
  }

  /** Pull up the rope to the next anchor. */
  private climb(): void {
    if (this.phase !== 'rope' || this.climbing) return;
    this.climbing = true;
    const next = ANCHORS[Math.min(this.ropeIdx + 1, ANCHORS.length - 1)];
    Sfx.step(0.1);
    this.tweens.add({
      targets: this.player,
      y: next,
      x: 240,
      duration: 1100,
      ease: 'Sine.easeInOut',
      onUpdate: () => this.player.animate(0, -1, 16),
      onComplete: () => {
        this.player.animate(0, 0, 16);
        this.ropeIdx++;
        this.climbing = false;
        if (this.ropeIdx >= ANCHORS.length - 1) {
          this.phase = 'summit';
          this.player.setPosition(240, ANCHORS[ANCHORS.length - 1] - 8);
          this.him.warp(232, ANCHORS[ANCHORS.length - 1] + 2);
          this.dogMode = 'lead';
          this.dogS = this.nearest(this.dog.x, this.dog.y).s;
          this.time.delayedCall(600, () => Overlay.toast(CONTENT.montenegro.fogToast, 3000));
        }
      },
    });
  }

  private async summitBox(): Promise<void> {
    if (this.phase !== 'summit') return;
    this.ready = false;
    this.player.setVelocity(0, 0);
    const m = CONTENT.montenegro;
    await Overlay.dialogue(m.summitLines);
    await Overlay.card({ title: m.summitBox, text: 'Add one more sticker to the box?', button: m.stickerButton });
    const st = this.add.rectangle(BOX.x + 4, BOX.y - 26, 3, 3, 0xe0684b).setDepth(BOX.y + 1);
    this.tweens.add({ targets: st, scale: { from: 3, to: 1 }, duration: 400, ease: 'Back.easeOut' });
    Sfx.chime();
    Overlay.confetti(50);
    InventoryManager.add('summit-sticker');
    // the fog lifts: a sea of clouds below
    this.fogParted = true;
    this.tweens.add({ targets: this.fog, fillAlpha: 0.04, duration: 2600 });
    this.tweens.add({ targets: this.fogPuffs, alpha: 0, duration: 2600 });
    Sfx.twinkle(1.2);
    this.time.delayedCall(1200, () => Overlay.toast(m.fogParts, 3500));
    this.cameras.main.pan(BOX.x, BOX.y + 40, 1500, 'Sine.easeInOut');
    await new Promise((r) => this.time.delayedCall(4200, r));
    await showPhotos('mne:summit');
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.phase = 'down';
    this.dogS = this.nearest(this.dog.x, this.dog.y).s;
    Overlay.toast(m.headDown, 2600);
    this.ready = true;
  }

  /** About halfway down: another group is coming up, and the dog goes with them. */
  private dogLeaves(): void {
    if (this.dogMode === 'leave' || this.dogGone) return;
    this.dogMode = 'leave';
    const start = this.at(this.cum[HALFWAY_INDEX] - 140);
    const hikers = ['dad', 'mom', 'ranger'].map((k, i) => {
      const w = new Walker(this, start.x + i * 8, start.y + i * 14, k).setTint(0x9ab0d0 + i * 0x101010);
      (w.body as Phaser.Physics.Arcade.Body).enable = false;
      return w;
    });
    Sfx.bark();
    // the hikers walk up the trail; the dog trots over and goes up with them
    const path = { s: this.cum[HALFWAY_INDEX] - 140 };
    this.tweens.add({
      targets: path,
      s: this.cum[HALFWAY_INDEX] + 260,
      duration: 9000,
      onUpdate: () => {
        hikers.forEach((h, i) => {
          const p = this.at(path.s - i * 14);
          h.animate(p.x - h.x, p.y - h.y, 16);
          h.setPosition(p.x + (i - 1) * 6, p.y).setDepth(p.y);
        });
        const lead = this.at(path.s + 20);
        this.moveDogTo(lead.x, lead.y, 150, 16);
      },
      onComplete: () => {
        hikers.forEach((h) => h.destroy());
        this.dog.setVisible(false);
        this.dogGone = true;
      },
    });
    this.tweens.add({ targets: [...hikers], alpha: 0, delay: 7000, duration: 2000 });
    this.tweens.add({ targets: this.dog, alpha: 0, delay: 7400, duration: 1600 });
    this.time.delayedCall(1800, () => Overlay.toast(CONTENT.montenegro.dogLeaves, 4200));
    // wave goodbye
    this.time.delayedCall(2600, () => {
      this.player.setTexture('elsie-up-0');
      Overlay.bubble('elsie', '*waves goodbye*', 'say', 2600);
      this.tweens.add({ targets: this.player, angle: { from: -6, to: 6 }, duration: 160, yoyo: true, repeat: 5, onComplete: () => this.player.setAngle(0) });
    });
  }

  private async finish(): Promise<void> {
    this.phase = 'done';
    Overlay.clearBubbles();
    this.ready = false;
    this.player.setVelocity(0, 0);
    Sfx.chime();
    await Overlay.card({ title: 'Bobotov Kuk', text: CONTENT.montenegro.endCard, button: CONTENT.montenegro.tripTitle });
    await showPhotos('mne:sign');
    // a bit of everything else from the trip
    Overlay.clearBubbles();
    for (const m of CONTENT.montenegro.trip) {
      await this.moments.run({ title: m.title, caption: m.caption, spec: m.spec, labels: { skip: 'skip', done: 'Next', next: 'Next' } });
      await showPhotos(m.photos);
    }
    WorldManager.go(this, 'Backyard', { from: 'montenegro' }, 900);
  }

  /** TEMP QA skip: jump ahead one task. */
  qaSkip(): void {
    if (this.moments?.open) {
      this.moments.finish();
      return;
    }
    if (!this.ready || WorldManager.busy || this.climbing) return;
    if (this.phase === 'lot') void this.meetDog();
    else if (this.phase === 'up') {
      const p = this.at(this.cum[ROPE_START] - 20);
      this.player.setPosition(p.x, p.y);
      this.him.warp(p.x - 8, p.y + 14);
      this.dog.setPosition(p.x + 10, p.y - 30);
      this.dogS = this.cum[ROPE_START] - 10;
      this.goats.forEach((g) => {
        if (g.img.y > p.y) {
          g.gone = true;
          g.img.setVisible(false);
        }
      });
      void this.startRope();
    } else if (this.phase === 'rope') this.climb();
    else if (this.phase === 'summit') {
      this.player.setPosition(BOX.x - 16, BOX.y + 14);
      void this.summitBox();
    } else if (this.phase === 'down') {
      if (this.dogMode !== 'leave' && !this.dogGone) {
        const p = this.at(this.cum[HALFWAY_INDEX] - 30);
        this.player.setPosition(p.x, p.y);
        this.him.warp(p.x, p.y - 14);
      } else {
        this.player.setPosition(240, 1440);
        this.him.warp(232, 1430);
      }
    }
  }

  // ---------- the dog ----------

  private moveDogTo(x: number, y: number, speed: number, dt: number): boolean {
    const dx = x - this.dog.x;
    const dy = y - this.dog.y;
    const d = Math.hypot(dx, dy);
    if (d < 3) return true;
    const step = Math.min(d, (speed * dt) / 1000);
    this.dog.x += (dx / d) * step;
    this.dog.y += (dy / d) * step;
    this.dogStepT += dt;
    if (this.dogStepT > (speed > 100 ? 55 : 90)) {
      this.dogStepT = 0;
      this.dogTrot = (this.dogTrot + 1) % 4;
    }
    this.dog.setTexture(`dog-Shep-w${this.dogTrot}`);
    if (Math.abs(dx) > 1) this.dog.setFlipX(dx < 0);
    return false;
  }

  private updateDog(dt: number, playerS: number): void {
    this.dog.setDepth(this.dog.y);
    if (this.dogMode === 'wait' || this.dogMode === 'rope' || this.dogMode === 'leave' || this.dogGone) return;
    if (this.dogMode === 'chase') return;
    const goingDown = this.phase === 'down';
    // a goat on the trail ahead? go get it
    if (!goingDown) {
      for (const g of this.goats) {
        if (g.gone) continue;
        if (Math.abs(g.img.y - this.player.y) < 150 && g.img.y < this.player.y + 20) {
          this.chaseGoat(g);
          return;
        }
      }
    }
    // runs ahead now and then, then comes back to check on everyone
    this.aheadTimer -= dt;
    if (this.aheadTimer <= 0 && this.runningAhead <= 0) {
      this.runningAhead = 2600;
      this.aheadTimer = Phaser.Math.Between(7000, 11000);
    }
    let lead = 60;
    let speed = 95;
    if (this.runningAhead > 0) {
      this.runningAhead -= dt;
      lead = this.runningAhead > 1300 ? 220 : 40;
      speed = 160;
    }
    const target = goingDown ? playerS - lead : playerS + lead;
    const limit = this.phase === 'up' ? this.cum[ROPE_START] - 6 : this.total - 10;
    const lo = this.phase === 'summit' ? this.cum[ROPE_START + 1] + 4 : 0;
    const ts = Phaser.Math.Clamp(target, lo, limit);
    // follow the trail, not a straight line
    this.dogS += Phaser.Math.Clamp(ts - this.dogS, (-speed * dt) / 1000, (speed * dt) / 1000);
    const p = this.at(this.dogS);
    const arrived = this.moveDogTo(p.x + 8, p.y - 2, speed * 1.4, dt);
    if (arrived) {
      this.dog.setTexture(Math.abs(ts - this.dogS) < 2 ? (Math.floor(this.time.now / 140) % 2 ? 'dog-Shep-wag' : 'dog-Shep-stand') : this.dog.texture.key);
      // at the top he lies down in the rocks
      if (this.phase === 'summit' && Math.abs(this.dogS - this.total) < 30) this.dog.setTexture('dog-Shep-lie');
    }
  }

  private chaseGoat(g: { img: Phaser.GameObjects.Image; gone: boolean }): void {
    g.gone = true;
    this.dogMode = 'chase';
    Overlay.toast(CONTENT.montenegro.goats, 2200);
    Sfx.bark();
    const run = this.time.addEvent({
      delay: 16,
      loop: true,
      callback: () => {
        if (this.moveDogTo(g.img.x - (g.img.flipX ? -12 : 12), g.img.y, 190, 16)) run.remove();
      },
    });
    this.time.delayedCall(700, () => {
      Sfx.bark();
      const away = g.img.x < 240 ? -1 : 1;
      g.img.setFlipX(away < 0);
      for (let i = 0; i < 5; i++) {
        this.time.delayedCall(i * 220, () => this.tweens.add({ targets: g.img, y: g.img.y - 8, duration: 110, yoyo: true }));
      }
      this.tweens.add({ targets: g.img, x: g.img.x + away * 260, y: g.img.y - 60, duration: 1300, ease: 'Quad.easeIn', onComplete: () => g.img.setVisible(false) });
    });
    this.time.delayedCall(1900, () => {
      run.remove();
      Overlay.toast(CONTENT.montenegro.goatsGone, 2200);
      this.hearts(this.dog.x, this.dog.y - 20);
      this.dogS = this.nearest(this.dog.x, this.dog.y).s;
      this.dogMode = 'lead';
    });
  }

  private hearts(x: number, y: number): void {
    for (let i = 0; i < 3; i++) {
      const h = this.add.image(x + Phaser.Math.Between(-8, 8), y, 'heart').setDepth(6000).setScale(0.6);
      this.tweens.add({ targets: h, y: y - 20, alpha: 0, duration: 900, delay: i * 150, onComplete: () => h.destroy() });
    }
  }

  update(_t: number, dt: number): void {
    if (!this.player) return;
    const canMove = this.ready && !Overlay.isOpen() && this.phase !== 'rope' && !this.climbing;
    this.player.drive(canMove ? InputManager.move() : { x: 0, y: 0 }, dt);
    if (this.phase !== 'rope' || !this.climbing) this.keepOnTrail();
    this.him.follow(this.player, dt);
    const n = this.nearest(this.player.x, this.player.y);
    this.bestS = Math.max(this.bestS, n.s);
    this.updateDog(dt, n.s);
    for (const g of this.goats) {
      if (!g.gone && Math.random() < 0.01) g.img.setFlipX(!g.img.flipX);
    }

    const ep = WorldManager.toScreen(this, this.player.x, this.player.y - 30);
    Overlay.placeBubble('elsie', ep.x, ep.y);

    // dawn lifts as they climb; fog thickens near the top until it parts
    this.dawn.setAlpha(Phaser.Math.Clamp(0.32 * (1 - this.bestS / (this.total * 0.6)), 0, 0.32));
    if (!this.fogParted) {
      const f = Phaser.Math.Clamp((600 - this.player.y) / 260, 0, 1);
      this.fog.setFillStyle(0xf2f5f8, 0.8 * f);
      this.fogPuffs.forEach((p) => p.setAlpha(0.6 * f));
    }

    if (this.phase === 'down' && this.ready && !this.dogGone && this.dogMode !== 'leave' && n.s < this.cum[HALFWAY_INDEX]) this.dogLeaves();
    if (this.phase === 'down' && this.ready && this.player.y > LOT.y + 10) void this.finish();

    Overlay.setObjective(
      this.phase === 'lot'
        ? 'Meet the dog at the parking lot.'
        : this.phase === 'up'
          ? 'Hike up. Follow the dog.'
          : this.phase === 'rope'
            ? 'Climb the rope section (E at the rope).'
            : this.phase === 'summit'
              ? 'Find the summit box in the fog.'
              : this.phase === 'down'
                ? 'Head back down to the parking lot.'
                : null,
    );
    if (!this.ready || Overlay.isOpen() || WorldManager.busy) {
      Overlay.setPrompt(null);
      return;
    }
    const near = this.phase === 'rope' ? (this.climbing ? null : this.interactables[2]) : nearestInteractable(this.interactables, this.player.x, this.player.y - 4);
    Overlay.setPrompt(near ? near.label() : null);
    if (near && InputManager.consumeInteract()) void near.action();
  }
}
