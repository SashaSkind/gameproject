import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { Player, Walker } from '../entities/Player';
import { type Interactable, nearestInteractable } from '../entities/Interactable';
import { InputManager } from '../systems/InputManager';
import { InventoryManager } from '../systems/InventoryManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { Overlay, type Line } from '../ui/Overlay';
import { bakeLayers } from '../systems/bake';

/**
 * Bonus chapter: UCSC move-in week. Two neighboring dorm rooms off one hallway.
 * Her room gets decorated; his next door stays plain. A knock, a short chat, and a pair of hiking boots.
 */

const W = 540;
const H = 330;
/** Her room is on the right, his on the left. */
const HER = { x: 280, y: 30, w: 230, h: 150, door: 395 };
const HIS = { x: 30, y: 30, w: 230, h: 150, door: 145 };
/** The rooms by position (walls are drawn left to right). */
const L = HER.x < HIS.x ? HER : HIS;
const R = HER.x < HIS.x ? HIS : HER;
const HALL_Y = 180;
const HALL_H = 66;
const WALL = 18;
const EXIT = { x: 522, y: HALL_Y + HALL_H / 2 };

type Phase = 'decorate' | 'knock' | 'peek' | 'exit' | 'done';

export class UcscScene extends Phaser.Scene {
  private player!: Player;
  private him!: Walker;
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private interactables: Interactable[] = [];
  private phase: Phase = 'decorate';
  private box: Phaser.GameObjects.Image | null = null;
  private decorated = 0;
  private decor: Phaser.GameObjects.GameObject[][] = [];
  private hisDoor!: Phaser.GameObjects.Image;
  private hisDoorBody!: Phaser.GameObjects.Zone;

  private ready = false;
  private sawHisRoom = false;

  constructor() {
    super('Ucsc');
  }

  create(): void {
    this.phase = 'decorate';
    this.decorated = 0;
    this.interactables = [];
    this.decor = [];
    this.ready = false;
    this.sawHisRoom = false;
    this.cameras.main.setBackgroundColor('#2a2420');
    this.cameras.main.setBounds(0, 0, W, H);
    this.physics.world.setBounds(0, 0, W, H);
    const fit = () => this.cameras.main.setZoom(Math.max(WorldManager.zoomFor(this, 330), this.scale.width / W));
    fit();
    this.scale.on('resize', fit);
    this.events.once('shutdown', () => this.scale.off('resize', fit));
    this.solids = this.physics.add.staticGroup();

    this.drawRooms();
    this.player = new Player(this, HER.x + 70, HER.y + 110);
    this.player.speed = 80;
    this.physics.add.collider(this.player, this.solids);
    this.him = new Walker(this, HIS.door, HALL_Y + 40, 'him');
    (this.him.body as Phaser.Physics.Arcade.Body).enable = false;
    this.him.setVisible(false);

    // the box of things to unpack
    const box = this.add.image(HER.x + 120, HER.y + 112, 'boxes').setOrigin(0.5, 0.9).setDepth(HER.y + 112);
    this.box = box;
    this.interactables.push({
      x: box.x,
      y: box.y,
      radius: 30,
      label: () => (this.phase === 'decorate' ? `Unpack: ${CONTENT.ucsc.decorate[this.decorated].item}` : null),
      action: () => this.unpack(box),
    });
    // answer the door
    this.interactables.push({
      x: HER.door,
      y: HALL_Y - 12,
      radius: 44,
      label: () => (this.phase === 'knock' ? 'Answer the door' : null),
      action: () => this.answer(),
    });
    // exit at the end of the hall
    this.interactables.push({
      x: EXIT.x - 8,
      y: EXIT.y,
      radius: 30,
      label: () => (this.phase === 'exit' || this.phase === 'peek' ? CONTENT.ucsc.exit : null),
      action: () => this.leave(),
    });

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.fadeIn(800, 0, 0, 0);
    Sfx.music('day');
    void this.intro();
  }

  private async intro(): Promise<void> {
    await Overlay.card({ title: CONTENT.ucsc.introCard.title, text: CONTENT.ucsc.introCard.text, button: 'Start unpacking' });
    this.ready = true;
  }

  private solid(x: number, y: number, w: number, h: number): Phaser.GameObjects.Zone {
    const z = this.add.zone(x + w / 2, y + h / 2, w, h);
    this.physics.add.existing(z, true);
    this.solids.add(z);
    return z;
  }

  private drawRooms(): void {
    const g = this.add.graphics();
    // hallway carpet
    g.fillStyle(0x7d6f62).fillRect(0, HALL_Y, W, HALL_H);
    g.fillStyle(0x8a7b6d);
    for (let x = 0; x < W; x += 16) g.fillRect(x, HALL_Y + 4, 8, HALL_H - 8);
    // rooms' floors
    g.fillStyle(0xb48a5e).fillRect(HER.x, HER.y, HER.w, HER.h);
    g.fillStyle(0xa77f55).fillRect(HIS.x, HIS.y, HIS.w, HIS.h);
    g.lineStyle(1, 0x9a7450, 0.6);
    for (let y = HER.y + 10; y < HER.y + HER.h; y += 10) {
      g.lineBetween(HER.x, y, HER.x + HER.w, y);
      g.lineBetween(HIS.x, y, HIS.x + HIS.w, y);
    }
    // back walls (2.5D faces)
    g.fillStyle(0xf3e9dc).fillRect(HER.x, HER.y - WALL, HER.w, WALL);
    g.fillStyle(0xe6e1d8).fillRect(HIS.x, HIS.y - WALL, HIS.w, WALL);
    // windows in the back walls
    g.fillStyle(0x31405e).fillRect(HER.x + 90, HER.y - 15, 40, 11).fillRect(HIS.x + 90, HIS.y - 15, 40, 11);
    g.fillStyle(0xa8c8e8, 0.5).fillRect(HER.x + 92, HER.y - 13, 16, 7).fillRect(HIS.x + 92, HIS.y - 13, 16, 7);
    // side and front walls (dark tops)
    g.fillStyle(0x4a3f36);
    g.fillRect(L.x - 6, L.y - WALL, 6, L.h + WALL + 6);
    g.fillRect(L.x + L.w, L.y - WALL, R.x - L.x - L.w, L.h + WALL + 6);
    g.fillRect(R.x + R.w, R.y - WALL, 6, R.h + WALL + 6);
    g.fillRect(L.x - 6, HALL_Y - 6, L.door - L.x - 14 + 6, 6);
    g.fillRect(L.door + 14, HALL_Y - 6, R.door - L.door - 28, 6);
    g.fillRect(R.door + 14, HALL_Y - 6, R.x + R.w + 6 - R.door - 14, 6);
    // the hallway's far wall with other doors
    g.fillStyle(0xf0e6d8).fillRect(0, HALL_Y + HALL_H, W, 18);
    g.fillStyle(0x4a3f36).fillRect(0, HALL_Y + HALL_H + 18, W, H);
    g.fillStyle(0x8f6a48);
    [70, 190, 310, 430].forEach((x) => g.fillRect(x, HALL_Y + HALL_H, 20, 18));
    // exit sign and stairs door
    g.fillStyle(0x2f6d3a).fillRect(W - 18, HALL_Y + 4, 16, HALL_H - 8);
    g.fillStyle(0x6fd47f).fillRect(W - 15, HALL_Y + 8, 10, 5);
    bakeLayers(this, [g], W, H, -100);

    this.add.text(W - 10, HALL_Y + 10, 'EXIT', { fontFamily: 'Baloo 2', fontSize: '20px', color: '#bff5c8' }).setScale(0.35).setOrigin(1, 0).setDepth(HALL_Y);
    this.add.text(HER.door, HALL_Y + HALL_H - 4, 'Cowell College · move-in week', { fontFamily: 'Baloo 2', fontSize: '22px', color: '#f3e3c0', stroke: '#2b2118', strokeThickness: 4 })
      .setScale(0.4).setOrigin(0.5, 1).setDepth(HALL_Y + HALL_H);

    // walls as colliders
    this.solid(0, 0, W, L.y);
    this.solid(L.x - 6, L.y, 6, L.h);
    this.solid(L.x + L.w, L.y, R.x - L.x - L.w, L.h);
    this.solid(R.x + R.w, R.y, 6, R.h);
    this.solid(0, L.y, L.x - 6, L.h);
    this.solid(R.x + R.w + 6, R.y, W, R.h);
    this.solid(L.x - 6, HALL_Y - 6, L.door - L.x - 14 + 6, 6);
    this.solid(L.door + 14, HALL_Y - 6, R.door - L.door - 28, 6);
    this.solid(R.door + 14, HALL_Y - 6, R.x + R.w + 6 - R.door - 14, 6);
    this.solid(0, HALL_Y + HALL_H, W, H);
    this.hisDoorBody = this.solid(HIS.door - 14, HALL_Y - 6, 28, 6);

    // doors
    this.add.image(HER.door, HALL_Y, 'door-open').setOrigin(0.5, 1).setDepth(HALL_Y - 7).setScale(1, 0.25);
    this.hisDoor = this.add.image(HIS.door, HALL_Y, 'door').setOrigin(0.5, 1).setDepth(HALL_Y - 7).setScale(1, 0.25);

    // her room: two beds, a rug, a desk (it gets decorated during the chapter)
    this.add.image(HER.x + 22, HER.y + 6, 'bed-cozy').setOrigin(0, 0).setDepth(HER.y + 50);
    this.add.image(HER.x + HER.w - 52, HER.y + 6, 'bed-cozy').setOrigin(0, 0).setDepth(HER.y + 50).setTint(0xc8dcff);
    this.solid(HER.x + 22, HER.y + 6, 28, 48);
    this.solid(HER.x + HER.w - 52, HER.y + 6, 28, 48);
    this.add.image(HER.x + 115, HER.y + 80, 'rug').setDepth(-50);
    this.add.image(HER.x + 70, HER.y + 2, 'desk').setOrigin(0, 0).setDepth(HER.y + 20);
    this.solid(HER.x + 70, HER.y + 2, 32, 16);

    // decorations, hidden until unpacked
    const lights = this.add.graphics().setDepth(HER.y + 1);
    lights.lineStyle(1, 0x3a3a3a).beginPath();
    lights.moveTo(HER.x + 2, HER.y - 14);
    for (let x = HER.x + 2; x <= HER.x + HER.w - 2; x += 10) lights.lineTo(x, HER.y - 14 + (((x - HER.x) / 10) % 2 ? 4 : 0));
    lights.strokePath();
    const bulbs: Phaser.GameObjects.Image[] = [];
    for (let x = HER.x + 7; x < HER.x + HER.w; x += 10) {
      const b = this.add.image(x, HER.y - 11 + (((x - HER.x - 5) / 10) % 2 ? 3 : 0), 'glow').setScale(0.22).setTint([0xffe08a, 0xff9ab0, 0x9fd4ff, 0xb8ffb0][Math.floor(x / 10) % 4]).setDepth(HER.y + 2);
      bulbs.push(b);
    }
    const warm = this.add.image(HER.x + HER.w / 2, HER.y + 50, 'glow').setScale(9, 5).setTint(0xffd9a0).setAlpha(0.18).setDepth(-40).setBlendMode(Phaser.BlendModes.ADD);
    const plant = this.add.image(HER.x + 98, HER.y + 8, 'pot').setOrigin(0.5, 0.9).setDepth(HER.y + 21);
    const p1 = this.add.image(HER.x + 40, HER.y - 9, 'poster').setDepth(HER.y + 1);
    const p2 = this.add.image(HER.x + 170, HER.y - 9, 'poster').setDepth(HER.y + 1).setTint(0xffd6e0);
    this.decor = [[lights, ...bulbs, warm], [plant], [p1, p2]];
    this.decor.flat().forEach((o) => (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(false));

    // his room: plain
    this.add.image(HIS.x + 22, HIS.y + 6, 'bed-plain').setOrigin(0, 0).setDepth(HIS.y + 50);
    this.solid(HIS.x + 22, HIS.y + 6, 28, 48);
    this.add.image(HIS.x + 160, HIS.y + 40, 'boxes').setOrigin(0.5, 0.9).setDepth(HIS.y + 40);
    this.add.image(HIS.x + 100, HIS.y + 2, 'desk').setOrigin(0, 0).setDepth(HIS.y + 20);
    this.solid(HIS.x + 100, HIS.y + 2, 32, 16);
  }

  // ---------- story ----------

  private async unpack(box: Phaser.GameObjects.Image): Promise<void> {
    const step = CONTENT.ucsc.decorate[this.decorated];
    const objs = this.decor[this.decorated];
    objs.forEach((o) => {
      const v = o as unknown as Phaser.GameObjects.Components.Visible & Phaser.GameObjects.Components.Alpha;
      v.setVisible(true);
      const target = v.alpha;
      v.setAlpha(0);
      this.tweens.add({ targets: o, alpha: target, duration: 500 });
    });
    Sfx.twinkle(1 + this.decorated * 0.2);
    Overlay.toast(step.done, 2200);
    this.decorated++;
    if (this.decorated >= CONTENT.ucsc.decorate.length) {
      box.setVisible(false);
      this.phase = 'knock';
      this.ready = false;
      this.time.delayedCall(1400, () => {
        Sfx.knock();
        Overlay.toast(CONTENT.ucsc.knock, 2500);
        this.him.setVisible(true).setPosition(HIS.door, HALL_Y + 40);
        this.tweens.add({
          targets: this.him,
          x: HER.door,
          y: HALL_Y + 18,
          duration: 1400,
          onUpdate: () => this.him.animate(-1, 0, 16),
          onComplete: () => {
            this.him.animate(0, -1, 16);
            this.him.setTexture('him-up-0');
          },
        });
        this.ready = true;
      });
    }
  }

  /** TEMP QA skip: do the current step. */
  qaSkip(): void {
    if (!this.ready || WorldManager.busy) return;
    if (this.phase === 'decorate' && this.box) void this.unpack(this.box);
    else if (this.phase === 'knock') void this.answer();
    else if (this.phase === 'peek' || this.phase === 'exit') void this.leave();
  }

  private async answer(): Promise<void> {
    this.phase = 'peek';
    const names: Record<string, string> = { him: CONTENT.companionName, elsie: CONTENT.playerName };
    const toLines = (l: Array<{ who: string; text: string }>): Line[] => l.map((x) => ({ speaker: names[x.who], text: x.text }));
    this.him.setTexture('him-up-0');
    await Overlay.dialogue(toLines(CONTENT.ucsc.meet));
    await Overlay.choice(CONTENT.ucsc.choiceQuestion, CONTENT.ucsc.choices);
    await Overlay.dialogue(toLines(CONTENT.ucsc.afterChoice));
    // hiking boots
    const boots = this.add.image(this.player.x, this.player.y - 30, 'boots').setDepth(5000).setScale(1.4);
    Sfx.chime();
    Overlay.confetti(40);
    this.tweens.add({ targets: boots, y: boots.y - 12, duration: 600, yoyo: true, onComplete: () => this.tweens.add({ targets: boots, alpha: 0, duration: 400 }) });
    InventoryManager.add('hiking-boots');
    Overlay.toast(CONTENT.ucsc.bootsToast, 3000);
    // he heads back and leaves his door open
    this.tweens.add({
      targets: this.him,
      x: HIS.door,
      y: HALL_Y + 30,
      duration: 1400,
      onUpdate: () => this.him.animate(1, 0, 16),
      onComplete: () => {
        this.him.animate(0, 0, 16);
        this.hisDoor.setTexture('door-open');
        (this.hisDoorBody.body as Phaser.Physics.Arcade.StaticBody).enable = false;
      },
    });
  }

  private async leave(): Promise<void> {
    this.phase = 'done';
    this.ready = false;
    await Overlay.card({ title: 'UCSC', text: CONTENT.ucsc.endCard, button: 'Back to the yard' });
    WorldManager.go(this, 'Backyard', { from: 'ucsc' }, 900);
  }

  update(_t: number, dt: number): void {
    if (!this.player) return;
    const move = this.ready && !Overlay.isOpen() ? InputManager.move() : { x: 0, y: 0 };
    this.player.drive(move, dt);
    this.him.setDepth(this.him.y);

    if (this.phase === 'peek' && !this.sawHisRoom && this.player.y < HALL_Y - 4 && this.player.x > HIS.x && this.player.x < HIS.x + HIS.w) {
      this.sawHisRoom = true;
      Overlay.bubble('elsie', CONTENT.ucsc.hisRoom, 'thought', 3800);
      this.phase = 'exit';
    }
    const ep = WorldManager.toScreen(this, this.player.x, this.player.y - 30);
    Overlay.placeBubble('elsie', ep.x, ep.y);

    Overlay.setObjective(
      this.phase === 'decorate'
        ? 'Unpack the box and decorate the room.'
        : this.phase === 'knock'
          ? 'Someone is at the door!'
          : this.phase === 'peek'
            ? CONTENT.ucsc.peek
            : this.phase === 'exit'
              ? 'Head out through the exit at the end of the hall.'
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
