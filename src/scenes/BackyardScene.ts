import Phaser from 'phaser';
import { CONTENT, type DogName } from '../config/content';
import { Player } from '../entities/Player';
import { DogNPC } from '../entities/DogNPC';
import { type Interactable, nearestInteractable } from '../entities/Interactable';
import { InputManager } from '../systems/InputManager';
import { QuestManager } from '../systems/QuestManager';
import { PortalManager } from '../systems/PortalManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { Overlay } from '../ui/Overlay';
import { showTitle } from './BootScene';
import { ObjectManager } from '../systems/ObjectManager';
import { DOG_TREAT_LINES } from '../config/objects';
import { InventoryManager } from '../systems/InventoryManager';

/**
 * The hub: a corner lot drawn from the layout in the brief (north is up).
 * North and east edges are streets, the house fills the west and center,
 * patio east of the house, pool south-east, low wall and steps down to the creek in the south.
 */

const WORLD_W = 960;
const WORLD_H = 820;

const HOUSE = { x: 60, y: 170, w: 580, h: 260, wall: 32 };
const PATIO = { x: 640, y: 300, w: 240, h: 170 };
const DRIVE = { x: 700, y: 170, w: 214, h: 92 };
const POOL = { x: 650, y: 500, w: 180, h: 110 };
const WALL_Y = 650;
const GATE_X = 762;

const PORTALS: Record<string, { x: number; y: number }> = {
  pogonip: { x: 850, y: 340 },
  ucsc: { x: 690, y: 330 },
  river: { x: 555, y: 592 },
  oregon: { x: 470, y: 545 },
  boise: { x: 385, y: 592 },
  sugarbowl: { x: 300, y: 545 },
  yosemite: { x: 215, y: 592 },
  montenegro: { x: 130, y: 545 },
  florida: { x: 865, y: 450 },
};

const SPAWNS: Record<string, { x: number; y: number }> = {
  start: { x: 700, y: 446 },
  pogonip: { x: 832, y: 372 },
  finale: { x: GATE_X, y: 626 },
  ucsc: { x: 690, y: 362 },
  river: { x: 555, y: 622 },
  sugarbowl: { x: 300, y: 575 },
  yosemite: { x: 215, y: 622 },
  boise: { x: 385, y: 622 },
  oregon: { x: 470, y: 575 },
};

export class BackyardScene extends Phaser.Scene {
  private player!: Player;
  private dogs: DogNPC[] = [];
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private interactables: Interactable[] = [];
  private portals!: PortalManager;
  private gate!: Phaser.GameObjects.Image;
  private gateBody!: Phaser.GameObjects.Zone;
  private envelope!: Phaser.GameObjects.Image;
  private talkingTo: DogNPC | null = null;
  private ready = false;
  private bigTree!: Phaser.GameObjects.Image;
  private objects!: ObjectManager;
  private birds: Array<{ img: Phaser.GameObjects.Image; flying: boolean }> = [];

  constructor() {
    super('Backyard');
  }

  create(data: { title?: boolean; hasProgress?: boolean; from?: string }): void {
    this.ready = false;
    this.dogs = [];
    this.interactables = [];
    this.physics.world.setBounds(28, 60, 870, WALL_Y - 60 + 4);
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    WorldManager.bindZoom(this, 340);

    this.solids = this.physics.add.staticGroup();
    this.drawGround();
    this.drawHouse();
    this.drawPool();
    this.placeProps();
    this.drawSlope();

    this.portals = new PortalManager(this, PORTALS, () => this.player);
    this.interactables.push(...this.portals.interactables());

    const spawn = SPAWNS[data.from ?? 'start'] ?? SPAWNS.start;
    this.player = new Player(this, spawn.x, spawn.y);
    this.physics.add.collider(this.player, this.solids);

    this.spawnDogs();
    this.addFlavor();
    this.objects = new ObjectManager(this, 'Backyard', this.player, this.solids);
    this.interactables.push(...this.objects.interactables());
    this.addAmbientLife();

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.fadeIn(600, 0, 0, 0);

    void this.start(data);
  }

  private async start(data: { title?: boolean; hasProgress?: boolean; from?: string }): Promise<void> {
    if (data.title) await showTitle(!!data.hasProgress);
    const qr = QuestManager.applyPendingCode();
    if (qr) {
      Sfx.chime();
      Overlay.confetti();
      Overlay.toast(qr, 4500);
      this.portals.refresh();
      if (QuestManager.has('code2')) this.gate.setTexture('gate-open');
    }
    Sfx.loop('day', 0.6);
    Sfx.music('day');
    if (!QuestManager.has('introSeen')) {
      await Overlay.dialogue(CONTENT.intro);
      QuestManager.set('introSeen');
    } else if (data.from === 'pogonip' && QuestManager.has('pogonipDone') && !QuestManager.has('code2')) {
      Overlay.toast(CONTENT.riddle2.after, 5000);
    } else if (QuestManager.has('finished')) {
      Overlay.toast(CONTENT.finale.finalCall, 5000);
      if (!QuestManager.has('bonusAnnounced')) {
        QuestManager.set('bonusAnnounced');
        this.portals.refresh();
        const open = this.portals.portals.filter((p) => p.state === 'open' && p.chapterId !== 'pogonip').map((p) => CONTENT.chapters.find((c) => c.id === p.chapterId)?.title);
        if (open.length) {
          this.time.delayedCall(5500, () => void Overlay.dialogue([`Psst... new portals just opened: ${open.join(', ')}.`, 'Go to the real fence first. They will be here later!']));
        }
      }
    } else if (data.title) {
      Overlay.toast(QuestManager.objective(), 5000);
    }
    this.ready = true;
  }

  // ---------- world building ----------

  private solid(x: number, y: number, w: number, h: number): Phaser.GameObjects.Zone {
    const z = this.add.zone(x + w / 2, y + h / 2, w, h);
    this.physics.add.existing(z, true);
    this.solids.add(z);
    return z;
  }

  private drawGround(): void {
    const g = this.add.graphics().setDepth(-100);
    // grass
    g.fillStyle(0x7fb35e).fillRect(0, 0, WORLD_W, WORLD_H);
    // mowing stripes
    g.fillStyle(0x88bb66, 0.6);
    for (let y = 60; y < WALL_Y; y += 24) g.fillRect(28, y, 870, 12);
    // grass texture: tufts, darker patches and a few tiny flowers
    const rnd = new Phaser.Math.RandomDataGenerator(['lawn']);
    for (let i = 0; i < 90; i++) g.fillStyle(0x76a957, 0.5).fillEllipse(rnd.between(30, 890), rnd.between(60, WALL_Y), rnd.between(14, 40), rnd.between(8, 18));
    for (let i = 0; i < 900; i++) {
      const x = rnd.between(30, 895);
      const y = rnd.between(60, WALL_Y);
      g.fillStyle(rnd.frac() < 0.5 ? 0x6c9e4f : 0x98c977, 0.9).fillRect(x, y, 1, 3);
    }
    for (let i = 0; i < 60; i++) {
      g.fillStyle(rnd.pick([0xffffff, 0xfff1a8, 0xf6c1d9]), 1).fillCircle(rnd.between(30, 640), rnd.between(470, WALL_Y - 6), 1.1);
    }

    // streets (north and east)
    g.fillStyle(0x4b4d52).fillRect(0, 0, WORLD_W, 46).fillRect(914, 0, 46, WORLD_H);
    g.fillStyle(0xd8d4c8).fillRect(0, 46, 914, 12).fillRect(902, 46, 12, WORLD_H);
    g.fillStyle(0xb9b5a9).fillRect(0, 57, 902, 2).fillRect(901, 58, 2, WORLD_H);
    g.fillStyle(0xf2e6a6);
    for (let x = 10; x < 900; x += 40) g.fillRect(x, 22, 20, 3);
    for (let y = 60; y < WORLD_H; y += 40) g.fillRect(936, y, 3, 20);

    // curved front lawn at the corner: a sweeping garden bed edge
    g.fillStyle(0x6a4a33);
    const bed = new Phaser.Curves.CubicBezier(new Phaser.Math.Vector2(660, 64), new Phaser.Math.Vector2(780, 70), new Phaser.Math.Vector2(880, 110), new Phaser.Math.Vector2(894, 166));
    bed.getPoints(40).forEach((p) => g.fillCircle(p.x, p.y, 8));
    // front garden beds along the house
    g.fillRect(HOUSE.x + 10, HOUSE.y - 18, 230, 14).fillRect(HOUSE.x + 330, HOUSE.y - 18, 230, 14);

    // winding path from the sidewalk to the front door
    const path = new Phaser.Curves.CubicBezier(
      new Phaser.Math.Vector2(470, 58),
      new Phaser.Math.Vector2(520, 100),
      new Phaser.Math.Vector2(330, 120),
      new Phaser.Math.Vector2(352, HOUSE.y),
    );
    const pts = path.getPoints(60);
    g.fillStyle(0xcfc2a8);
    pts.forEach((p) => g.fillCircle(p.x, p.y, 10));
    g.fillStyle(0xddd2bb);
    pts.forEach((p, i) => {
      if (i % 4 === 0) g.fillEllipse(p.x, p.y, 13, 9);
    });

    // driveway
    g.fillStyle(0xb8b2a6).fillRect(DRIVE.x, DRIVE.y, DRIVE.w, DRIVE.h);
    g.lineStyle(1, 0xa29c90);
    for (let x = DRIVE.x + 30; x < DRIVE.x + DRIVE.w; x += 40) g.lineBetween(x, DRIVE.y, x, DRIVE.y + DRIVE.h);

    // patio pavers
    g.fillStyle(0xd9cdb6).fillRect(PATIO.x, PATIO.y, PATIO.w, PATIO.h);
    g.lineStyle(1, 0xc2b59c);
    for (let y = PATIO.y; y <= PATIO.y + PATIO.h; y += 20) g.lineBetween(PATIO.x, y, PATIO.x + PATIO.w, y);
    for (let y = PATIO.y, row = 0; y < PATIO.y + PATIO.h; y += 20, row++) {
      for (let x = PATIO.x + (row % 2 ? 15 : 0); x < PATIO.x + PATIO.w; x += 30) g.lineBetween(x, y, x, y + 20);
    }
    // pool deck around the pool
    g.fillStyle(0xd9cdb6).fillRect(POOL.x - 14, POOL.y - 14, POOL.w + 28, POOL.h + 28);
    // patio connects down to the pool deck
    g.fillRect(PATIO.x + 40, PATIO.y + PATIO.h - 2, 160, 34);

    // stepping stones from patio to the gate
    g.fillStyle(0xcfc2a8);
    for (let y = POOL.y + POOL.h + 22; y < WALL_Y; y += 12) g.fillEllipse(GATE_X + ((y / 12) % 2 ? -3 : 3), y, 14, 8);

    // little details: potted plants on the patio, a water bowl and a ball for the dogs
    [[PATIO.x + 8, PATIO.y + 10], [PATIO.x + PATIO.w - 10, PATIO.y + 12], [PATIO.x + 8, PATIO.y + 150]].forEach(([px, py]) => {
      this.add.image(px, py, 'pot').setOrigin(0.5, 0.9).setDepth(py);
    });
    this.add.image(PATIO.x + 28, PATIO.y + 160, 'bowl').setDepth(PATIO.y + 160);
    this.add.image(300, 610, 'ball').setDepth(610);

    // west hedge strip
    g.fillStyle(0x2f5f31).fillRect(0, 58, 28, WORLD_H - 58);
  }

  private drawHouse(): void {
    const { x, y, w, h, wall } = HOUSE;
    const g = this.add.graphics().setDepth(y + h + wall);
    // south wall (2.5D face)
    g.fillStyle(0xe9e1d2).fillRect(x, y + h, w, wall);
    g.fillStyle(0xd6ccba).fillRect(x, y + h + wall - 4, w, 4);
    // windows and back door
    g.fillStyle(0x8fb3c9);
    [x + 40, x + 120, x + 300, x + 380, x + 440].forEach((wx) => g.fillRect(wx, y + h + 8, 30, 16));
    g.lineStyle(2, 0xffffff);
    [x + 40, x + 120, x + 300, x + 380, x + 440].forEach((wx) => g.strokeRect(wx, y + h + 8, 30, 16));
    g.fillStyle(0x7a5a40).fillRect(x + 486, y + h + 4, 22, wall - 4);
    g.fillStyle(0xd8b04a).fillCircle(x + 503, y + h + 18, 1.5);
    // sliding door to the patio
    g.fillStyle(0x8fb3c9).fillRect(x + w - 56, y + h + 4, 44, wall - 6);
    g.lineStyle(2, 0xffffff).strokeRect(x + w - 56, y + h + 4, 44, wall - 6).lineBetween(x + w - 34, y + h + 4, x + w - 34, y + h + wall - 2);

    // gray hip roof
    g.fillStyle(0x6c7177).fillRect(x - 6, y - 6, w + 12, h + 10);
    g.fillStyle(0x7d838a).fillTriangle(x - 6, y - 6, x + w + 6, y - 6, x + w / 2, y + h / 2);
    g.fillStyle(0x5d6268).fillTriangle(x - 6, y + h + 4, x + w + 6, y + h + 4, x + w / 2, y + h / 2);
    g.fillStyle(0x666b71).fillTriangle(x - 6, y - 6, x - 6, y + h + 4, x + 120, y + h / 2);
    g.fillTriangle(x + w + 6, y - 6, x + w + 6, y + h + 4, x + w - 120, y + h / 2);
    g.fillStyle(0x7d838a).fillRect(x + 120, y + h / 2 - 3, w - 240, 6);
    g.lineStyle(1, 0x585d62, 0.6);
    for (let ry = y + 6; ry < y + h; ry += 10) g.lineBetween(x - 4, ry, x + w + 4, ry);

    // solar panels on the south slope
    g.fillStyle(0x1f2f52);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 9; col++) {
        const px = x + 140 + col * 34;
        const py = y + h / 2 + 18 + row * 24;
        g.fillRect(px, py, 30, 20);
      }
    }
    g.lineStyle(1, 0x5e7bb5, 0.7);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 9; col++) {
        const px = x + 140 + col * 34;
        const py = y + h / 2 + 18 + row * 24;
        g.strokeRect(px, py, 30, 20);
        g.lineBetween(px + 15, py, px + 15, py + 20);
      }
    }
    // chimney
    g.fillStyle(0x9a7b66).fillRect(x + 90, y + 40, 22, 22);
    g.fillStyle(0x6d5546).fillRect(x + 92, y + 42, 18, 6);
    // front door on the north side
    g.fillStyle(0x7a5a40).fillRect(342, y - 6, 22, 6);

    this.solid(x, y, w, h + wall - 4);
  }

  private drawPool(): void {
    const { x, y, w, h } = POOL;
    const g = this.add.graphics().setDepth(-50);
    g.fillStyle(0xf0ece4).fillRoundedRect(x - 6, y - 6, w + 12, h + 12, 4);
    g.fillStyle(0x2e9fcf).fillRect(x, y, w, h);
    g.fillStyle(0x4fb9e3).fillRect(x + 4, y + 4, w - 8, h - 8);
    g.fillStyle(0x2e9fcf).fillRect(x, y, w, 8);
    // steps in the corner
    g.fillStyle(0x7fd0ef).fillRect(x + w - 30, y + 4, 26, 6).fillRect(x + w - 30, y + 12, 26, 6);
    // shimmer lines
    const shimmer = this.add.graphics().setDepth(-49);
    let t = 0;
    this.time.addEvent({
      delay: 120,
      loop: true,
      callback: () => {
        t += 0.25;
        shimmer.clear();
        shimmer.lineStyle(1.5, 0xc9f1ff, 0.55);
        for (let i = 0; i < 9; i++) {
          const ly = y + 14 + i * 11;
          const ox = Math.sin(t + i) * 10;
          shimmer.lineBetween(x + 16 + ox + (i % 3) * 30, ly, x + 46 + ox + (i % 3) * 30, ly + Math.sin(t * 1.3 + i) * 2);
          shimmer.lineBetween(x + 100 - ox + (i % 2) * 24, ly + 4, x + 124 - ox + (i % 2) * 24, ly + 4);
        }
      },
    });
    this.solid(x - 2, y - 2, w + 4, h + 4);
  }

  private placeProps(): void {
    // big tree between the house and the pool
    this.bigTree = this.add.image(604, 548, 'tree-big').setOrigin(0.52, 0.93).setDepth(548);
    this.solid(596, 538, 16, 10);

    // two white umbrellas at the pool's north-west corner
    this.add.image(POOL.x - 4, POOL.y - 2, 'umbrella').setOrigin(0.5, 0.92).setDepth(POOL.y - 2);
    this.add.image(POOL.x + 46, POOL.y - 10, 'umbrella').setOrigin(0.5, 0.92).setDepth(POOL.y - 10);
    this.solid(POOL.x - 7, POOL.y - 8, 6, 6);
    this.solid(POOL.x + 43, POOL.y - 16, 6, 6);

    // white lounge cushions by the edge
    [POOL.x + 90, POOL.x + 118, POOL.x + 146].forEach((lx) => {
      this.add.image(lx, POOL.y - 14, 'lounger').setOrigin(0.5, 1).setDepth(POOL.y - 14);
      this.solid(lx - 9, POOL.y - 54, 18, 38);
    });

    // patio furniture
    this.add.image(770, 400, 'patio-set').setOrigin(0.5, 0.75).setDepth(400);
    this.solid(752, 380, 36, 28);

    // parked car on the driveway (east side)
    this.add.image(818, 216, 'car').setAngle(90).setDepth(232);
    this.solid(786, 198, 64, 36);

    // small shed in the south-east corner
    this.add.image(870, 636, 'shed').setOrigin(0.5, 1).setDepth(636);
    this.solid(850, 604, 40, 30);

    // front garden flowers and bushes
    for (let i = 0; i < 6; i++) this.add.image(HOUSE.x + 30 + i * 38, HOUSE.y - 10, 'flowerbed').setDepth(HOUSE.y - 10);
    for (let i = 0; i < 6; i++) this.add.image(HOUSE.x + 350 + i * 38, HOUSE.y - 10, 'flowerbed').setDepth(HOUSE.y - 10);
    [[690, 90], [760, 96], [830, 120], [870, 150], [140, 100], [600, 120]].forEach(([bx, by]) => {
      this.add.image(bx, by, 'bush').setOrigin(0.5, 0.85).setDepth(by);
    });
    this.add.image(250, 110, 'tree-mid').setOrigin(0.5, 0.93).setDepth(110);
    this.solid(244, 102, 12, 8);
    this.add.image(800, 130, 'tree-mid').setOrigin(0.5, 0.93).setDepth(130);
    this.solid(794, 122, 12, 8);

    // west hedge
    for (let y = 70; y < 820; y += 22) this.add.image(14, y, 'bush').setOrigin(0.5, 0.85).setDepth(y).setScale(1.1);
    this.solid(0, 58, 28, WORLD_H);

    // east fence along the second street (gap for the driveway)
    const f = this.add.graphics().setDepth(5);
    f.fillStyle(0x8f6a48);
    for (let y = 62; y < WORLD_H; y += 8) {
      if (y > DRIVE.y - 4 && y < DRIVE.y + DRIVE.h + 4) continue;
      f.fillRect(895, y, 5, 6);
    }
    f.fillRect(897, 62, 2, DRIVE.y - 66).fillRect(897, DRIVE.y + DRIVE.h + 4, 2, WORLD_H);
    this.solid(896, 58, 8, DRIVE.y - 58);
    this.solid(896, DRIVE.y + DRIVE.h, 8, WORLD_H);
  }

  private drawSlope(): void {
    // low planter wall south of the pool, with the gate in it
    const g = this.add.graphics().setDepth(WALL_Y + 14);
    g.fillStyle(0x9b9284).fillRect(28, WALL_Y, 870, 14);
    g.fillStyle(0xb7ad9c).fillRect(28, WALL_Y, 870, 5);
    g.fillStyle(0x5e9a4a);
    for (let x = 34; x < 896; x += 14) {
      if (Math.abs(x - GATE_X) < 26) continue;
      g.fillCircle(x, WALL_Y + 1, 5);
    }
    g.lineStyle(1, 0x857c6f);
    for (let x = 40; x < 896; x += 28) g.lineBetween(x, WALL_Y + 6, x, WALL_Y + 14);
    // clear the wall where the gate is
    g.fillStyle(0x6a5a44).fillRect(GATE_X - 20, WALL_Y, 40, 14);

    // slope below the wall: dark soil and dense trees
    const s = this.add.graphics().setDepth(-90);
    s.fillStyle(0x3d5a34).fillRect(0, WALL_Y + 14, WORLD_W - 46, WORLD_H - WALL_Y);
    s.fillStyle(0x34502e);
    for (let y = WALL_Y + 20; y < WORLD_H; y += 10) s.fillRect(0, y, WORLD_W - 46, 4);
    // steps going down into the trees
    s.fillStyle(0x8a7a62);
    for (let i = 0; i < 9; i++) {
      const sy = WALL_Y + 18 + i * 12;
      s.fillRect(GATE_X - 14 + (i % 3) * 2, sy, 28, 7);
    }
    // creek fence at the very bottom and a glimpse of water
    s.fillStyle(0x3d7fa6).fillRect(0, WORLD_H - 10, WORLD_W - 46, 10);
    s.fillStyle(0x7a5a40);
    for (let x = 4; x < WORLD_W - 46; x += 10) s.fillRect(x, WORLD_H - 26, 4, 14);
    s.fillRect(0, WORLD_H - 22, WORLD_W - 46, 3);

    const rnd = new Phaser.Math.RandomDataGenerator(['slope']);
    // shrubs just below the wall, then the dense trees further down the slope
    for (let x = 40; x < 890; x += 26) {
      if (Math.abs(x - GATE_X) < 34) continue;
      this.add.image(x + rnd.between(-6, 6), WALL_Y + 34 + rnd.between(-4, 6), 'bush').setOrigin(0.5, 0.85).setDepth(WALL_Y + 34).setScale(1.2);
    }
    for (let y = WALL_Y + 96; y < WORLD_H + 30; y += 26) {
      for (let x = 30; x < 900; x += 34) {
        const tx = x + rnd.between(-12, 12);
        const ty = y + rnd.between(-8, 8);
        if (Math.abs(tx - GATE_X) < 30 && ty < WALL_Y + 130) continue;
        const key = rnd.frac() < 0.5 ? 'pine-day' : 'tree-mid';
        this.add.image(tx, ty, key).setOrigin(0.5, 0.93).setDepth(ty);
      }
    }

    // gate at the top of the steps
    const open = QuestManager.has('code2');
    this.gate = this.add.image(GATE_X, WALL_Y + 14, open ? 'gate-open' : 'gate').setOrigin(0.5, 1).setDepth(WALL_Y + 15);
    this.gateBody = this.solid(GATE_X - 20, WALL_Y, 40, 14);
    this.solid(28, WALL_Y, 870, 14);
  }

  private spawnDogs(): void {
    const lawn = new Phaser.Geom.Rectangle(60, 480, 500, 150);
    const patio = new Phaser.Geom.Rectangle(650, 300, 200, 160);
    const defs: Array<[DogName, number, number, Phaser.Geom.Rectangle]> = [
      ['Marchello', 612, 470, patio],
      ['Sonny', 330, 520, lawn],
      ['Nola', 180, 580, lawn],
      ['June', 720, 330, patio],
    ];
    for (const [name, x, y, area] of defs) {
      const d = new DogNPC(this, x, y, name, area);
      this.physics.add.collider(d, this.solids);
      this.dogs.push(d);
    }
    for (const d of this.dogs) {
      const it: Interactable = {
        get x() {
          return d.x;
        },
        get y() {
          return d.y;
        },
        radius: 24,
        penalty: 16,
        label: () => `Talk to ${d.dogName}`,
        action: () => this.talkToDog(d),
      };
      this.interactables.push(it);
    }

    // Envelope 1 on Marchello's collar until code 1 is used.
    this.envelope = this.add.image(0, 0, 'envelope').setScale(0.45).setVisible(!QuestManager.has('code1'));
  }

  private addFlavor(): void {
    const flavor = (x: number, y: number, r: number, label: string, lines: string[]) =>
      this.interactables.push({ x, y, radius: r, label: () => label, action: () => Overlay.dialogue(lines) });
    flavor(POOL.x + POOL.w / 2, POOL.y + POOL.h + 16, 30, 'Look at the pool', ['The pool is sparkling. A bit cold for a swim this morning.']);
    flavor(818, 248, 30, 'Look at the car', ['The car is parked in the driveway.']);
    flavor(870, 646, 26, 'Look at the shed', ['A little shed in the corner of the yard.']);

    // The gate at the top of the steps down to the creek.
    this.interactables.push({
      x: GATE_X,
      y: WALL_Y - 6,
      radius: 28,
      label: () => {
        if (QuestManager.has('code2')) return 'Go down the steps';
        if (QuestManager.has('pogonipDone')) return 'Unlock the gate';
        return 'Look at the gate';
      },
      action: () => this.useGate(),
    });
  }

  /** Butterflies, birds, falling leaves and drifting cloud shadows: a sunny morning. */
  private addAmbientLife(): void {
    // cloud shadows
    for (let i = 0; i < 3; i++) {
      const c = this.add.graphics().setDepth(4000).setAlpha(0.07);
      c.fillStyle(0x1b2a3a);
      c.fillEllipse(0, 0, 220, 90).fillEllipse(70, -20, 160, 80).fillEllipse(-80, 10, 140, 70);
      c.setPosition(Phaser.Math.Between(-200, WORLD_W), Phaser.Math.Between(80, WORLD_H - 100));
      this.tweens.add({
        targets: c,
        x: c.x + WORLD_W + 400,
        duration: Phaser.Math.Between(70000, 110000),
        repeat: -1,
        onRepeat: () => c.setPosition(-300, Phaser.Math.Between(80, WORLD_H - 100)),
      });
    }

    // butterflies around the flower beds and the lawn
    const spots = [[200, 150], [520, 150], [400, 560], [150, 600], [700, 460]];
    spots.forEach(([bx, by], i) => {
      const b = this.add.sprite(bx, by, 'butterfly-0').setDepth(3000);
      this.time.addEvent({ delay: 110 + i * 7, loop: true, callback: () => b.setTexture(b.texture.key === 'butterfly-0' ? 'butterfly-1' : 'butterfly-0') });
      const wander = () => {
        this.tweens.add({
          targets: b,
          x: bx + Phaser.Math.Between(-50, 50),
          y: by + Phaser.Math.Between(-30, 30),
          duration: Phaser.Math.Between(1800, 3200),
          ease: 'Sine.easeInOut',
          onComplete: wander,
        });
      };
      wander();
    });

    // little birds hopping on the lawn, they fly off when Elsie gets close
    this.birds = [];
    for (let i = 0; i < 4; i++) {
      const b = this.add.image(Phaser.Math.Between(80, 520), Phaser.Math.Between(490, 630), 'bird').setDepth(600);
      this.birds.push({ img: b, flying: false });
      this.time.addEvent({
        delay: Phaser.Math.Between(700, 1400),
        loop: true,
        callback: () => {
          const bd = this.birds.find((x) => x.img === b);
          if (!bd || bd.flying) return;
          if (Math.random() < 0.5) {
            b.setFlipX(Math.random() < 0.5);
            this.tweens.add({ targets: b, y: b.y - 2, x: b.x + (b.flipX ? -3 : 3), duration: 90, yoyo: true });
          }
        },
      });
    }

    // leaves drifting down from the big tree
    this.time.addEvent({
      delay: 1600,
      loop: true,
      callback: () => {
        const l = this.add.image(this.bigTree.x + Phaser.Math.Between(-36, 36), this.bigTree.y - Phaser.Math.Between(60, 90), 'leaf').setDepth(this.bigTree.y + 1);
        this.tweens.add({ targets: l, y: l.y + Phaser.Math.Between(50, 80), x: l.x + Phaser.Math.Between(-20, 20), angle: Phaser.Math.Between(-180, 180), duration: 3200, ease: 'Sine.easeIn' });
        this.tweens.add({ targets: l, alpha: 0, delay: 2600, duration: 1600, onComplete: () => l.destroy() });
      },
    });
  }

  private updateBirds(): void {
    for (const b of this.birds) {
      if (b.flying) continue;
      if (Phaser.Math.Distance.Between(b.img.x, b.img.y, this.player.x, this.player.y) < 40) {
        b.flying = true;
        const dir = b.img.x < this.player.x ? -1 : 1;
        b.img.setFlipX(dir < 0).setDepth(4500);
        this.tweens.add({
          targets: b.img,
          x: b.img.x + dir * 260,
          y: b.img.y - 220,
          duration: 1600,
          ease: 'Quad.easeIn',
          onComplete: () => {
            // land somewhere else on the lawn later
            this.time.delayedCall(Phaser.Math.Between(3000, 8000), () => {
              b.img.setPosition(Phaser.Math.Between(80, 520), Phaser.Math.Between(490, 630)).setDepth(600);
              b.flying = false;
            });
          },
        });
      }
    }
  }

  private async useGate(): Promise<void> {
    if (QuestManager.has('code2')) {
      if (!QuestManager.has('finished')) await Overlay.dialogue(CONTENT.gate.open);
      WorldManager.go(this, 'CreekFinale', {}, 900);
      return;
    }
    if (!QuestManager.has('pogonipDone')) {
      await Overlay.dialogue(CONTENT.gate.lockedEarly);
      return;
    }
    const ok = await Overlay.codeEntry({
      title: CONTENT.code2Screen.title,
      prompt: CONTENT.code2Screen.prompt,
      clue: CONTENT.riddle2.text,
      check: (c) => QuestManager.checkCode('code2', c),
    });
    if (!ok) return;
    QuestManager.set('code2');
    Sfx.chime();
    this.gate.setTexture('gate-open');
    (this.gateBody.body as Phaser.Physics.Arcade.StaticBody).enable = false;
    await Overlay.dialogue(CONTENT.gate.open);
    WorldManager.go(this, 'CreekFinale', {}, 900);
  }

  private async talkToDog(d: DogNPC): Promise<void> {
    this.talkingTo = d;
    d.faceToward(this.player.x);
    d.hop();
    d.hearts();
    Sfx.bark();
    let lines: string[];
    if (d.dogName === 'Marchello') {
      if (!QuestManager.has('code1')) {
        lines = CONTENT.marchello.first;
        QuestManager.set('talkedMarchello');
      } else if (!QuestManager.has('pogonipDone')) lines = CONTENT.marchello.afterCode1;
      else if (!QuestManager.has('finished')) lines = CONTENT.marchello.afterPogonip;
      else lines = CONTENT.marchello.done;
    } else if (InventoryManager.has('treat') && DOG_TREAT_LINES[d.dogName]) {
      InventoryManager.remove('treat');
      d.hearts(5);
      lines = [DOG_TREAT_LINES[d.dogName]];
    } else {
      const h = CONTENT.dogHints;
      const hint = !QuestManager.has('talkedMarchello') && !QuestManager.has('code1')
        ? h.start
        : !QuestManager.has('code1')
          ? h.needCode1
          : !QuestManager.has('pogonipDone')
            ? h.goPogonip
            : !QuestManager.has('code2')
              ? h.needCode2
              : !QuestManager.has('finished')
                ? h.goFinale
                : h.done;
      lines = [Phaser.Utils.Array.GetRandom(CONTENT.dogs[d.dogName]) as string, hint];
    }
    await Overlay.dialogue(lines, d.dogName);
    this.talkingTo = null;
  }

  update(_t: number, dt: number): void {
    if (!this.player) return;
    const move = this.ready ? InputManager.move() : { x: 0, y: 0 };
    this.player.drive(move, dt);

    for (const d of this.dogs) {
      d.update(dt, d === this.talkingTo, this.player);
      d.showLabel(Phaser.Math.Distance.Between(d.x, d.y, this.player.x, this.player.y) < 50);
    }
    this.updateBirds();
    this.objects.update(dt);

    // See-through canopy when Elsie walks behind the big tree.
    const behind = this.bigTree.getBounds().contains(this.player.x, this.player.y - 10) && this.player.y < this.bigTree.y;
    this.bigTree.setAlpha(Phaser.Math.Linear(this.bigTree.alpha, behind ? 0.45 : 1, 0.15));

    const m = this.dogs.find((d) => d.dogName === 'Marchello');
    if (m && this.envelope.visible) {
      this.envelope.setPosition(m.x + (m.flipX ? -5 : 5), m.y - 8).setDepth(m.y + 1);
      this.envelope.setVisible(!QuestManager.has('code1'));
    }

    if (this.ready) Overlay.setObjective(QuestManager.objective());
    if (!this.ready || Overlay.isOpen() || WorldManager.busy) {
      Overlay.setPrompt(null);
      return;
    }
    const near = nearestInteractable(this.interactables, this.player.x, this.player.y - 6);
    Overlay.setPrompt(near ? near.label() : null);
    if (near && InputManager.consumeInteract()) {
      this.player.setVelocity(0, 0);
      void near.action();
    }
  }
}
