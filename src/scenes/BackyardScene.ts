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
import { YardDogs } from '../systems/YardDogs';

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
/** The little bridge crosses the pool's west end. */
const BRIDGE_X = 666;
/** The house's wing that runs south along the west side, next to the pool. */
const WING = { x: 60, y: 430, w: 130, h: 196 };
/** The garage on the east end of the house: side door on the south wall, big door open onto the driveway. */
const GARAGE = { x: 640, y: 166, w: 84, h: 128 };
/** The sink is right inside the side door; the washing machine is in the far corner. */
const GARAGE_SINK = { x: 676, y: 280 };

/** Portals in date order: the main story on the patio, the bonus chapters on the lawn left to right, top row then bottom. */
const PORTALS: Record<string, { x: number; y: number }> = {
  ucsc: { x: 690, y: 330 },
  pogonip: { x: 850, y: 340 },
  river: { x: 240, y: 520 },
  oregon: { x: 350, y: 520 },
  boise: { x: 460, y: 520 },
  yosemite: { x: 240, y: 612 },
  sugarbowl: { x: 350, y: 612 },
  montenegro: { x: 460, y: 612 },
  florida: { x: 570, y: 612 },
};

const SPAWNS: Record<string, { x: number; y: number }> = {
  start: { x: 700, y: 446 },
  pogonip: { x: 832, y: 372 },
  finale: { x: GATE_X, y: 626 },
  ucsc: { x: 690, y: 362 },
  ...Object.fromEntries(['river', 'oregon', 'boise', 'yosemite', 'sugarbowl', 'montenegro', 'florida'].map((id) => [id, { x: PORTALS[id].x + 34, y: PORTALS[id].y + 4 }])),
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
  private garageRoof!: Phaser.GameObjects.Image;
  private garageSign!: Phaser.GameObjects.Text;
  private objects!: ObjectManager;
  private yardDogs!: YardDogs;
  private returning = false;
  private birds: Array<{ img: Phaser.GameObjects.Image; flying: boolean }> = [];

  constructor() {
    super('Backyard');
  }

  create(data: { title?: boolean; hasProgress?: boolean; from?: string }): void {
    this.ready = false;
    this.returning = !!data.from;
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
    this.yardDogs = new YardDogs(this, this.dogs, this.player, {
      playPoints: [
        [230, 500], [300, 640], [420, 510], [560, 628], [640, 640], [700, 634], [790, 634], [858, 600], [858, 520],
        [790, 488], [BRIDGE_X, 488], [BRIDGE_X, 628], [BRIDGE_X, 556], [620, 490], [500, 570],
      ],
      lawn: new Phaser.Geom.Rectangle(210, 480, 380, 150),
      treatBox: { x: 612, y: 476 },
      sink: GARAGE_SINK,
      toys: [
        { kind: 'ball', x: 300, y: 610 },
        { kind: 'ball', x: 760, y: 352 },
        { kind: 'toy-rope', x: 202, y: 640 },
        { kind: 'toy-duck', x: 415, y: 632 },
      ],
      returning: this.returning,
    });
    this.interactables.push(...this.yardDogs.interactables());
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
      if (QuestManager.has('code2')) this.gate.setTexture('yard-gate-open');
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

  /** The pixel-art ground (house, patio, pool, streets, slope) is one image drawn to this layout. */
  private drawGround(): void {
    this.add.image(0, 0, 'yard-ground').setOrigin(0, 0).setDepth(-100);
  }

  private drawHouse(): void {
    const { x, y, w, h, wall } = HOUSE;
    this.solid(x, y, w, h + wall - 4);
    this.solid(WING.x, WING.y, WING.w, WING.h - 4);
  }

  /** The pool, with a little wooden bridge across the middle that the dogs love to run over. */
  private drawPool(): void {
    const { x, y, w, h } = POOL;
    this.add.image(BRIDGE_X, y + h / 2, 'obj-bridge').setDepth(-40);
    this.solid(x - 2, y - 2, BRIDGE_X - 14 - (x - 2), h + 4);
    this.solid(BRIDGE_X + 14, y - 2, x + w + 2 - (BRIDGE_X + 14), h + 4);
  }

  private placeProps(): void {
    // big tree between the house and the pool
    this.bigTree = this.add.image(604, 548, 'yard-tree-big').setOrigin(0.5, 0.93).setDepth(548);
    this.solid(596, 538, 16, 10);

    // two white umbrellas at the pool's north-west corner
    this.add.image(POOL.x - 4, POOL.y + 6, 'yard-umbrella').setOrigin(0.5, 0.85).setDepth(POOL.y - 2);
    this.add.image(POOL.x + 46, POOL.y - 2, 'yard-umbrella').setOrigin(0.5, 0.85).setDepth(POOL.y - 10);
    this.solid(POOL.x - 7, POOL.y - 8, 6, 6);
    this.solid(POOL.x + 43, POOL.y - 16, 6, 6);

    // white lounge cushions by the edge
    [POOL.x + 90, POOL.x + 118, POOL.x + 146].forEach((lx) => {
      this.add.image(lx, POOL.y - 14, 'yard-lounger').setOrigin(0.5, 1).setDepth(POOL.y - 14);
      this.solid(lx - 9, POOL.y - 54, 18, 38);
    });

    // patio furniture, the shed in the south-east corner
    this.add.image(770, 400, 'yard-patio-set').setOrigin(0.5, 0.75).setDepth(400);
    this.solid(752, 380, 36, 28);
    // the blue Kia is parked on the street in front of the house (the driveway is empty)
    this.add.image(330, 33, 'yard-kia').setDepth(40);
    this.add.image(870, 636, 'yard-shed').setOrigin(0.5, 1).setDepth(636);
    this.solid(850, 604, 40, 30);

    // potted plants on the patio, a water bowl and a ball for the dogs
    [[PATIO.x + 8, PATIO.y + 10], [PATIO.x + PATIO.w - 10, PATIO.y + 12], [PATIO.x + 8, PATIO.y + 150]].forEach(([px, py]) => {
      this.add.image(px, py, 'obj-pot').setOrigin(0.5, 0.9).setDepth(py);
    });
    this.add.image(PATIO.x + 28, PATIO.y + 160, 'yard-bowl').setDepth(PATIO.y + 160);

    // front yard bushes and trees
    [[690, 90], [760, 96], [830, 120], [870, 150], [140, 100], [600, 120]].forEach(([bx, by]) => {
      this.add.image(bx, by, 'yard-bush').setOrigin(0.5, 0.85).setDepth(by);
    });
    this.add.image(250, 110, 'yard-tree-mid').setOrigin(0.5, 0.93).setDepth(110);
    this.solid(244, 102, 12, 8);
    this.add.image(800, 130, 'yard-tree-mid').setOrigin(0.5, 0.93).setDepth(130);
    this.solid(794, 122, 12, 8);

    this.buildGarage();

    // west hedge and east fence (drawn in the ground image)
    this.solid(0, 58, 28, WORLD_H);
    this.solid(896, 58, 8, DRIVE.y - 58);
    this.solid(896, DRIVE.y + DRIVE.h, 8, WORLD_H);
  }

  /** Inside: floor, washing machine, shelves, workbench, the sink by the door. On top: a roof that fades when Elsie walks in. */
  private buildGarage(): void {
    const { x, y, w, h } = GARAGE;
    this.add.image(x, y, 'yard-garage-floor').setOrigin(0).setDepth(-60);
    this.garageRoof = this.add.image(x - 3, y - 3, 'yard-garage-roof').setOrigin(0).setDepth(7000);
    this.garageSign = this.add
      .text(x + w / 2, y + 40, 'Garage', { fontFamily: 'Pixelify Sans', fontSize: '20px', color: '#ffffff', stroke: '#2b2118', strokeThickness: 5 })
      .setOrigin(0.5)
      .setScale(0.4)
      .setDepth(7001);
    // walls (side door gap x 694..717 on the south wall, big door gap y 186..254 on the east wall)
    this.solid(x, y, 5, h);
    this.solid(x, y, w, 6);
    this.solid(x, y + h - 6, 54, 6);
    this.solid(x + 77, y + h - 6, w - 77, 6);
    this.solid(x + w - 5, y, 5, 20);
    this.solid(x + w - 5, y + 89, 5, h - 89);
    // washing machine, shelves, workbench
    this.solid(x + 6, y + 6, 23, 23);
    this.solid(x + 5, y + 30, 12, 91);
    this.solid(x + 32, y + 6, 45, 14);
  }

  private drawSlope(): void {
    // the gate at the top of the steps, in the low wall south of the pool
    const open = QuestManager.has('code2');
    this.gate = this.add.image(GATE_X, WALL_Y + 16, open ? 'yard-gate-open' : 'yard-gate').setOrigin(0.5, 1).setDepth(WALL_Y + 15);
    this.gateBody = this.solid(GATE_X - 20, WALL_Y, 40, 14);
    this.solid(28, WALL_Y, 870, 14);
  }

  private spawnDogs(): void {
    const lawn = new Phaser.Geom.Rectangle(210, 480, 370, 150);
    const patio = new Phaser.Geom.Rectangle(650, 300, 200, 160);
    const defs: Array<[DogName, number, number, Phaser.Geom.Rectangle]> = [
      ['Marchello', 612, 470, patio],
      ['Sonny', 330, 520, lawn],
      ['Nola', 260, 570, lawn],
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
        label: () => this.yardDogs?.dogLabel(d) ?? `Talk to ${d.dogName}`,
        action: () => (this.yardDogs?.dogLabel(d) ? this.yardDogs.dogAction(d) : this.talkToDog(d)),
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
    flavor(330, 66, 26, 'Look at the car', ['The blue Kia, parked on the street in front of the house.']);
    flavor(GARAGE.x + 56, GARAGE.y + 22, 22, 'Look at the workbench', ['The workbench: hammer, tape measure, toolbox.']);
    flavor(GARAGE.x + 18, GARAGE.y + 34, 20, 'Look at the washing machine', ['The washing machine. Not for dogs. The sink is for dogs.']);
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
    this.gate.setTexture('yard-gate-open');
    (this.gateBody.body as Phaser.Physics.Arcade.StaticBody).enable = false;
    await Overlay.dialogue(CONTENT.gate.open);
    WorldManager.go(this, 'CreekFinale', {}, 900);
  }

  /** TEMP QA skip: do the next story step from the yard. */
  qaSkip(): void {
    if (!this.ready || WorldManager.busy) return;
    if (!QuestManager.has('talkedMarchello') && !QuestManager.has('code1')) {
      QuestManager.set('talkedMarchello');
      Overlay.toast('QA: talked to Marchello.', 1800);
    } else if (!QuestManager.has('code1')) {
      QuestManager.set('code1');
      this.envelope.setVisible(false);
      this.portals.refresh();
      Overlay.toast('QA: code 1 used. Pogonip portal is open.', 1800);
    } else if (!QuestManager.has('pogonipDone')) {
      WorldManager.go(this, 'Pogonip', {}, 500);
    } else if (!QuestManager.has('code2')) {
      QuestManager.set('code2');
      this.gate.setTexture('yard-gate-open');
      (this.gateBody.body as Phaser.Physics.Arcade.StaticBody).enable = false;
      Overlay.toast('QA: code 2 used. The gate is open.', 1800);
    } else if (!QuestManager.has('finished')) {
      WorldManager.go(this, 'CreekFinale', {}, 500);
    } else {
      // main story done: into the next bonus chapter not played yet (then round again)
      const keepsake: Record<string, string> = { ucsc: 'hiking-boots', river: 'river-burger', sugarbowl: 'sick-day-tissues', yosemite: 'bear-technically', boise: 'lightning-bolt', oregon: 'oregon-pin', montenegro: 'summit-sticker', florida: 'everglades-gator' };
      const open = this.portals.portals.filter((p) => p.state === 'open' && keepsake[p.chapterId]);
      const next = open.find((p) => !InventoryManager.has(keepsake[p.chapterId])) ?? open[this.qaBonus++ % Math.max(1, open.length)];
      if (next) void this.portals.use(next);
      else Overlay.toast('QA: nothing left to skip here.', 1800);
    }
  }

  private qaBonus = 0;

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
    this.yardDogs.update(dt);

    // The garage roof lifts away while she is inside.
    const g = GARAGE;
    const inGarage = this.player.x > g.x + 3 && this.player.x < g.x + g.w - 3 && this.player.y > g.y + 4 && this.player.y < g.y + g.h - 1;
    const ra = Phaser.Math.Linear(this.garageRoof.alpha, inGarage ? 0 : 1, 0.18);
    this.garageRoof.setAlpha(ra);
    this.garageSign.setAlpha(ra);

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
    const poop = this.yardDogs.poopInteractable(this.player.x, this.player.y);
    const near = nearestInteractable(poop ? [poop, ...this.interactables] : this.interactables, this.player.x, this.player.y - 6);
    Overlay.setPrompt(near ? near.label() : null);
    if (near && InputManager.consumeInteract()) {
      this.player.setVelocity(0, 0);
      void near.action();
    }
  }
}
