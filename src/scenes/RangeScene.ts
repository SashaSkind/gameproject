import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { InputManager } from '../systems/InputManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { Overlay } from '../ui/Overlay';
import { InventoryManager } from '../systems/InventoryManager';

/** Boise, part 2: target practice with paper targets only. Then burgers. */

const GOAL = 10;

export class RangeScene extends Phaser.Scene {
  private hits = 0;
  private done = false;
  private targets: Phaser.GameObjects.Image[] = [];
  private spawnTimer = 0;
  private ready = false;

  constructor() {
    super('Range');
  }

  create(): void {
    this.hits = 0;
    this.done = false;
    this.ready = false;
    this.targets = [];
    this.cameras.main.setBackgroundColor('#cdb892');
    InputManager.touchSuppressed = true;
    InputManager.setTouchVisible(false);
    this.events.once('shutdown', () => {
      InputManager.touchSuppressed = false;
      InputManager.setTouchVisible(true);
    });
    const w = this.scale.width;
    const h = this.scale.height;
    const g = this.add.graphics();
    g.fillStyle(0xa8c8e0).fillRect(0, 0, w, h * 0.35);
    g.fillStyle(0x8a7a60).fillRect(0, h * 0.35, w, 30);
    g.fillStyle(0xcdb892).fillRect(0, h * 0.35 + 30, w, h);
    g.fillStyle(0x6b5a42);
    for (let x = 0; x < w; x += w / 8) g.fillRect(x, h * 0.35 + 30, 3, h);
    g.fillStyle(0x5a4a3a).fillRect(0, h - 70, w, 70);
    g.fillStyle(0x7a6a52).fillRect(0, h - 70, w, 8);
    this.updateScore();
    this.input.on('gameobjectdown', (_p: Phaser.Input.Pointer, obj: Phaser.GameObjects.Image) => this.hit(obj));
    this.input.setDefaultCursor('crosshair');
    this.events.once('shutdown', () => this.input.setDefaultCursor('default'));
    this.cameras.main.fadeIn(600, 0, 0, 0);
    void this.intro();
  }

  private async intro(): Promise<void> {
    await Overlay.card({ title: 'The range', text: CONTENT.boise.rangeIntro, button: 'Ready' });
    this.ready = true;
  }

  private updateScore(): void {
    Overlay.setObjective(`Hit the paper targets: ${this.hits} / ${GOAL}`);
  }

  private spawn(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const s = Math.max(2, Math.round(h / 240));
    const x = Phaser.Math.Between(60, w - 60);
    const y = Phaser.Math.Between(h * 0.42, h - 110);
    const t = this.add.image(x, y + 30, 'target').setScale(s, 0).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });
    this.targets.push(t);
    this.tweens.add({ targets: t, scaleY: s, y, duration: 220, ease: 'Back.easeOut' });
    // targets flip away after a while
    this.time.delayedCall(Phaser.Math.Between(1800, 2600), () => {
      if (!t.active) return;
      this.tweens.add({ targets: t, scaleY: 0, duration: 160, onComplete: () => t.destroy() });
    });
  }

  private hit(t: Phaser.GameObjects.Image): void {
    if (!this.ready || this.done || !t.input?.enabled) return;
    t.disableInteractive();
    Sfx.pop();
    this.hits++;
    this.updateScore();
    const hole = this.add.circle(this.input.activePointer.x, this.input.activePointer.y, 3, 0x2b2118);
    this.tweens.add({ targets: [t, hole], angle: 0, alpha: 0, scaleY: 0, duration: 300, delay: 150, onComplete: () => { t.destroy(); hole.destroy(); } });
    if (this.hits >= GOAL) void this.finish();
  }

  /** TEMP QA skip: hit all the targets. */
  qaSkip(): void {
    if (this.done || !this.ready) return;
    this.hits = GOAL;
    this.updateScore();
    void this.finish();
  }

  private async finish(): Promise<void> {
    this.done = true;
    Sfx.chime();
    Overlay.confetti(50);
    Overlay.toast(CONTENT.boise.rangeDone, 2500);
    await new Promise((r) => this.time.delayedCall(1500, r));
    await Overlay.card({ title: 'Burgers!', text: CONTENT.boise.burgers, button: 'Yum' });
    InventoryManager.add('lightning-bolt');
    await Overlay.card({ title: 'Boise', text: CONTENT.boise.endCard, button: 'Back to the yard' });
    WorldManager.go(this, 'Backyard', { from: 'boise' }, 900);
  }

  update(_t: number, dt: number): void {
    if (!this.ready || this.done) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Phaser.Math.Between(600, 1100);
      this.spawn();
    }
  }
}
