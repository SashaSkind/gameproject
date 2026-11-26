import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { Player } from '../entities/Player';
import { type Interactable, nearestInteractable } from '../entities/Interactable';
import { InputManager } from '../systems/InputManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { showPhotos } from '../systems/Photos';
import { Overlay } from '../ui/Overlay';
import { bakeLayers } from '../systems/bake';
import { ThrowControl, facingVector, flyArc, landingSpot, throwDistance } from '../systems/Throwing';

/**
 * Bonus chapter: Boise. Buster the French Bulldog is the guide and never stops talking.
 * Answer the FaceTime call and make Buster "talk" to his brother, ending with the lightning strike.
 * Then a drive in the blue Kia Seltos to the range (paper targets), then burgers.
 */

const W = 420;
const H = 300;
const PHONE = { x: 210, y: 150 };
const BED = { x: 368, y: 232 };
const DOOR = { x: 70 };

interface BToy {
  kind: 'toy-rope' | 'toy-duck' | 'toy-chicken';
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
  held: boolean;
  buster: boolean;
  flying: boolean;
}

type Phase = 'arrive' | 'call' | 'drive' | 'done';

export class BoiseScene extends Phaser.Scene {
  private player!: Player;
  private buster!: Phaser.GameObjects.Image;
  private phase: Phase = 'arrive';
  private ready = false;
  private interactables: Interactable[] = [];
  private chatter = 4000;
  private step = 0;
  private stepT = 0;

  constructor() {
    super('Boise');
  }

  create(): void {
    this.phase = 'arrive';
    this.ready = false;
    this.interactables = [];
    this.cameras.main.setBackgroundColor('#2a2420');
    this.cameras.main.setBounds(0, 0, W, H);
    this.physics.world.setBounds(30, 60, W - 60, H - 90);
    const fit = () => this.cameras.main.setZoom(Math.max(WorldManager.zoomFor(this, 280), this.scale.width / W, this.scale.height / H));
    fit();
    this.scale.on('resize', fit);
    this.events.once('shutdown', () => this.scale.off('resize', fit));

    const g = this.add.graphics();
    g.fillStyle(0xc9a77c).fillRect(0, 0, W, H);
    g.lineStyle(1, 0xb8956a);
    for (let y = 8; y < H; y += 10) g.lineBetween(0, y, W, y);
    g.fillStyle(0xeee4d4).fillRect(0, 0, W, 50);
    g.fillStyle(0x8fb3c9).fillRect(60, 10, 70, 28).fillRect(290, 10, 70, 28);
    g.fillStyle(0x3a2a22).fillRect(W / 2 - 40, 44, 80, 6);
    g.fillStyle(0x222222).fillRect(W / 2 - 30, 20, 60, 22);
    g.fillStyle(0x9a6a5a).fillEllipse(W / 2, 170, 220, 110);
    g.fillStyle(0xb07c68).fillEllipse(W / 2, 170, 170, 80);
    g.fillStyle(0x6b4a33).fillRoundedRect(PHONE.x - 30, PHONE.y - 14, 60, 24, 4);
    bakeLayers(this, [g], W, H, -100);
    this.add.image(W / 2, 250, 'couch').setDepth(250);
    // the fireplace (Buster's photo with his Santa chicken is by the fireplace)
    const fp = this.add.graphics().setDepth(52);
    fp.fillStyle(0x8a7e72).fillRect(250, 12, 34, 40);
    fp.fillStyle(0xa39a8c).fillRect(248, 10, 38, 5);
    for (let y = 16; y < 50; y += 6) for (let x = 251 + ((y / 6) % 2) * 4; x < 283; x += 9) fp.fillStyle(0x7a6e62).fillRect(x, y, 7, 4);
    fp.fillStyle(0x1d1a19).fillRect(257, 26, 20, 24);
    const flame = this.add.graphics().setDepth(53);
    flame.fillStyle(0xf08a3a).fillTriangle(259, 49, 267, 32, 275, 49);
    flame.fillStyle(0xffd34d).fillTriangle(263, 49, 267, 38, 271, 49);
    this.tweens.add({ targets: flame, scaleY: 0.85, y: 7, duration: 180, yoyo: true, repeat: -1 });
    const fglow = this.add.image(267, 46, 'glow').setTint(0xffa040).setScale(2.2).setAlpha(0.35).setDepth(51).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: fglow, alpha: 0.2, duration: 300, yoyo: true, repeat: -1 });
    this.add.image(PHONE.x, PHONE.y - 3, 'phone').setDepth(PHONE.y + 1);
    this.add.text(W / 2, 4, 'Boise', { fontFamily: 'Baloo 2', fontSize: '22px', color: '#5a4a3a' }).setOrigin(0.5, 0).setScale(0.5).setDepth(10);

    this.player = new Player(this, 120, 200);
    this.buster = this.add.image(160, 210, 'buster-0').setOrigin(0.5, 0.9);
    this.setupBuster();
    this.interactables.push({
      x: PHONE.x,
      y: PHONE.y + 10,
      radius: 36,
      label: () => (this.phase === 'call' ? CONTENT.boise.phoneHint : null),
      action: () => this.faceTime(),
    });
    const b = this.buster;
    this.interactables.push({
      get x() {
        return b.x;
      },
      get y() {
        return b.y;
      },
      radius: 26,
      penalty: 10,
      label: () => 'Talk to Buster',
      action: () => Overlay.dialogue([Phaser.Utils.Array.GetRandom(CONTENT.boise.busterIdle) as string], 'Buster'),
    });

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.fadeIn(700, 0, 0, 0);
    Sfx.music('day');
    void this.intro();
  }

  private async intro(): Promise<void> {
    await Overlay.card({ title: CONTENT.boise.introCard.title, text: CONTENT.boise.introCard.text, button: 'Meet Buster' });
    await Overlay.dialogue(CONTENT.boise.busterGreeting, 'Buster');
    this.phase = 'call';
    this.ready = true;
    Sfx.knock();
    Overlay.toast('The phone is ringing...', 2500);
  }

  private sprite(key: string): string {
    const src = this.textures.get(key).getSourceImage() as HTMLCanvasElement;
    return src.toDataURL ? src.toDataURL() : '';
  }

  private async faceTime(): Promise<void> {
    this.ready = false;
    await Overlay.card({ title: CONTENT.boise.callTitle, text: CONTENT.boise.callIntro, button: 'Answer' });
    InputManager.enabled = false;
    const back = document.createElement('div');
    back.className = 'modal-backdrop';
    const ft = document.createElement('div');
    ft.className = 'facetime';
    // His end: him and his brother Maksim (9, smaller, lighter hair). Her end: Elsie and Buster.
    ft.innerHTML = `<div class="ft-title">${CONTENT.boise.callTitle}</div>
      <div class="tiles">
        <div class="tile" data-bro><div class="pair"><img alt="" src="${this.sprite('him-down-0')}" /><img alt="" class="kid" src="${this.sprite('maksim-down-0')}" /></div><div class="name"></div></div>
        <div class="tile" data-buster><div class="pair"><img alt="" src="${this.sprite('elsie-down-0')}" /><img alt="" class="dog" src="${this.sprite('buster-sit')}" /></div><div class="name"></div></div>
      </div>
      <div class="choices"></div>`;
    back.appendChild(ft);
    Overlay.root.appendChild(back);
    const bro = ft.querySelector('[data-bro]') as HTMLElement;
    const bus = ft.querySelector('[data-buster]') as HTMLElement;
    const choices = ft.querySelector('.choices') as HTMLElement;
    (bro.querySelector('.name') as HTMLElement).textContent = `${CONTENT.companionName} + ${CONTENT.boise.brother}`;
    (bus.querySelector('.name') as HTMLElement).textContent = `${CONTENT.playerName} + Buster (AI voice)`;
    const say = (tile: HTMLElement, text: string) => {
      tile.querySelector('.say')?.remove();
      const s = document.createElement('div');
      s.className = 'say';
      s.textContent = text;
      tile.appendChild(s);
    };
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    for (const step of CONTENT.boise.script) {
      say(bro, step.q);
      await wait(900);
      const pick = step.options[await Overlay.choiceButtons(choices, step.options)];
      choices.innerHTML = '';
      if (pick === CONTENT.boise.script[CONTENT.boise.script.length - 1].options[0]) break;
      say(bus, pick);
      Sfx.bark();
      await wait(1600);
    }
    // the lightning story
    const flash = document.createElement('div');
    flash.className = 'flash';
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 1300);
    Sfx.thunder();
    this.cameras.main.flash(600, 255, 255, 255);
    say(bus, CONTENT.boise.lightning);
    await wait(2600);
    if (CONTENT.boise.brotherAfter) {
      say(bro, CONTENT.boise.brotherAfter);
      await wait(1500);
    }
    back.remove();
    InputManager.enabled = true;
    this.phase = 'drive';
    await Overlay.card({ title: CONTENT.boise.driveCard.title, text: CONTENT.boise.driveCard.text, button: 'Drive' });
    await showPhotos('boise:kia');
    this.drive();
  }

  /** TEMP QA skip: answer the call, then drive. */
  qaSkip(): void {
    if (WorldManager.busy) return;
    if ((this.phase === 'arrive' || this.phase === 'call') && this.ready) void this.faceTime();
  }

  private drive(): void {
    // a quick drive: the blue Kia rolls across the screen
    const car = this.add.image(-40, H / 2, 'car-blue').setAngle(90).setDepth(5000).setScale(1.2);
    this.cameras.main.stopFollow();
    this.cameras.main.centerOn(W / 2, H / 2);
    this.tweens.add({
      targets: car,
      x: W + 60,
      duration: 1800,
      ease: 'Sine.easeIn',
      onComplete: () => {
        this.phase = 'done';
        WorldManager.go(this, 'Range', {}, 700);
      },
    });
  }

  // ---------- Buster: his bed and toys, the door, belly rubs ----------

  private bState: 'follow' | 'bed' | 'door' | 'out' | 'belly' | 'chase' | 'fetch' | 'carry' = 'follow';
  private bTimer = 0;
  private doorTimer = 26000;
  private bedTimer = 40000;
  private idleMs = 0;
  private bellyCheck = 4000;
  private nearHand = 0;
  private hand: BToy | null = null;
  private thrower = new ThrowControl();
  private bToys: BToy[] = [];
  private doorImg!: Phaser.GameObjects.Image;

  private setupBuster(): void {
    this.add.image(BED.x, BED.y, 'obj-dogbed').setDepth(BED.y - 10);
    this.doorImg = this.add.image(DOOR.x, 50, 'obj-door').setOrigin(0.5, 1).setDepth(49);
    for (const [kind, x, y] of [['toy-rope', BED.x - 26, BED.y + 14], ['toy-chicken', BED.x + 24, BED.y + 12]] as const) {
      const img = this.add.image(x, y, `obj-${kind}`).setOrigin(0.5, 0.8).setDepth(y);
      this.bToys.push({ kind, img, x, y, held: false, buster: false, flying: false });
    }
    const self = this;
    for (const t of this.bToys) {
      this.interactables.push({
        get x() {
          return t.x;
        },
        get y() {
          return t.y;
        },
        radius: 22,
        label: () => (!self.hand && !t.buster && !t.flying ? "Take Buster's toy" : null),
        action: () => self.takeToy(t),
      });
    }
    this.interactables.push({
      x: DOOR.x,
      y: 66,
      radius: 30,
      label: () => (this.bState === 'door' ? 'Let Buster out' : null),
      action: () => this.letOut(),
    });
    const b = this.buster;
    this.interactables.push({
      get x() {
        return b.x;
      },
      get y() {
        return b.y;
      },
      radius: 28,
      label: () => (this.bState === 'belly' ? "Rub Buster's belly" : null),
      action: () => this.bellyRub(),
    });
  }

  private busterSay(text: string, ms = 2000): void {
    Overlay.bubble('buster', text, 'say', ms);
  }

  private moveBuster(tx: number, ty: number, speed: number, dt: number): boolean {
    const dx = tx - this.buster.x;
    const dy = ty - this.buster.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) return true;
    const step = Math.min(d, (speed * dt) / 1000);
    this.buster.x += (dx / d) * step;
    this.buster.y += (dy / d) * step;
    this.stepT += dt;
    if (this.stepT > (speed > 90 ? 70 : 120)) {
      this.stepT = 0;
      this.step = this.step ? 0 : 1;
    }
    this.buster.setTexture(`buster-${this.step}`).setFlipX(dx < 0).setFlipY(false).setAngle(0);
    return false;
  }

  private takeToy(t: BToy): void {
    this.hand = t;
    t.held = true;
    this.thrower.reset();
    this.bState = 'chase';
    this.nearHand = 0;
    this.busterSay('MINE.', 1600);
    Sfx.bark();
  }

  private letOut(): void {
    this.bState = 'out';
    this.bTimer = 9000;
    this.doorImg.setTexture('obj-door-open');
    this.tweens.add({ targets: this.buster, y: 40, alpha: 0, duration: 500, onComplete: () => this.doorImg.setTexture('obj-door') });
    Overlay.toast('Buster trots outside.', 2000);
  }

  private bellyRub(): void {
    this.bTimer = Math.max(this.bTimer, 3500);
    this.buster.setAngle(-8);
    this.tweens.add({ targets: this.buster, angle: 8, duration: 120, yoyo: true, repeat: 4, onComplete: () => this.buster.setAngle(0) });
    this.busterSay('*happy snorts*', 1800);
    for (let i = 0; i < 4; i++) {
      const h = this.add.image(this.buster.x + Phaser.Math.Between(-6, 6), this.buster.y - 16, 'heart').setDepth(9000).setAlpha(0);
      this.tweens.add({ targets: h, y: h.y - 18, alpha: { from: 1, to: 0 }, delay: i * 150, duration: 900, onComplete: () => h.destroy() });
    }
  }

  private throwHeld(power: number): void {
    const t = this.hand;
    if (!t) return;
    this.hand = null;
    t.held = false;
    t.flying = true;
    const dir = facingVector(this.player.facing);
    const from = { x: this.player.x + dir.x * 8, y: this.player.y - 2 };
    const to = landingSpot(this, from, dir, throwDistance(power) * 0.7);
    t.img.setPosition(from.x, from.y - 14);
    flyArc(this, t.img, to, power, () => {
      t.flying = false;
      t.x = to.x;
      t.y = to.y;
      this.bState = 'fetch';
      this.busterSay('!!!', 900);
    });
  }

  private updateBuster(dt: number): void {
    const b = this.buster;
    const p = this.player;
    this.idleMs = p.moving ? 0 : this.idleMs + dt;
    const busy = Overlay.isOpen() || !this.ready;

    // hold E to throw his toy
    if (this.hand) {
      InputManager.clearInteract();
      const pw = this.thrower.update(dt, InputManager.isDown('KeyE') && !Overlay.isOpen(), (v) => Overlay.setPower(v));
      if (pw !== null) this.throwHeld(pw);
      Overlay.setHolding(this.hand?.kind ?? null, ' Hold E to throw');
    } else Overlay.setHolding(null);

    for (const t of this.bToys) {
      if (t.held) t.img.setPosition(p.x + 9, p.y - 10).setDepth(p.y + 1);
      else if (t.buster) {
        t.img.setPosition(b.x + (b.flipX ? -12 : 12), b.y - 8).setDepth(b.y + 1);
        t.x = b.x;
        t.y = b.y;
      } else if (!t.flying) t.img.setPosition(t.x, t.y).setDepth(t.y);
    }

    switch (this.bState) {
      case 'follow': {
        const arrived = this.moveBuster(p.x + 18, p.y + 4, 70, dt);
        if (arrived) b.setTexture('buster-sit');
        if (busy) break;
        this.doorTimer -= dt;
        this.bedTimer -= dt;
        this.bellyCheck -= dt;
        if (this.doorTimer <= 0) {
          this.doorTimer = Phaser.Math.Between(30000, 45000);
          this.bState = 'door';
          this.bTimer = 14000;
        } else if (this.bedTimer <= 0) {
          this.bedTimer = Phaser.Math.Between(35000, 55000);
          this.bState = 'bed';
          this.bTimer = 9000;
        } else if (this.bellyCheck <= 0) {
          this.bellyCheck = 4000;
          if (this.idleMs > 2500 && Math.hypot(b.x - p.x, b.y - p.y) < 40 && Math.random() < 0.45) {
            this.bState = 'belly';
            this.bTimer = 6000;
            this.busterSay('*flops over*', 1500);
          }
        }
        break;
      }
      case 'bed':
        if (this.moveBuster(BED.x, BED.y, 60, dt)) {
          b.setTexture('buster-sit');
          this.bTimer -= dt;
          if (this.bTimer <= 0) this.bState = 'follow';
        }
        break;
      case 'door':
        if (this.moveBuster(DOOR.x, 70, 70, dt)) {
          b.setFlipX(false);
          b.setTexture(Math.floor(this.time.now / 160) % 2 ? 'buster-0' : 'buster-1');
          this.bTimer -= dt;
          if (Math.floor(this.time.now / 1000) !== Math.floor((this.time.now - dt) / 1000)) {
            this.busterSay('*scratch scratch*', 900);
            Sfx.step(0.05);
          }
          if (this.bTimer <= 0) this.bState = 'follow';
        }
        break;
      case 'out':
        this.bTimer -= dt;
        if (this.bTimer <= 0) {
          b.setPosition(DOOR.x, 70);
          this.doorImg.setTexture('obj-door-open');
          this.tweens.add({ targets: b, alpha: 1, duration: 400, onComplete: () => this.doorImg.setTexture('obj-door') });
          this.busterSay('*happy snort*', 1500);
          this.bState = 'follow';
        }
        break;
      case 'belly':
        b.setTexture('buster-0').setFlipY(true);
        this.bTimer -= dt;
        if (this.bTimer <= 0 || p.moving) {
          b.setFlipY(false);
          this.bState = 'follow';
        }
        break;
      case 'chase': {
        // he wants it back: stays right on her heels, and grabs it if she stands still
        const close = this.moveBuster(p.x + (p.x < b.x ? 10 : -10), p.y + 6, 98, dt) || Math.hypot(b.x - p.x, b.y - p.y) < 16;
        if (close && this.hand) {
          this.nearHand += dt;
          if (this.nearHand > 1300) {
            const t = this.hand;
            this.hand = null;
            this.thrower.cancel((v) => Overlay.setPower(v));
            t.held = false;
            t.buster = true;
            this.busterSay('*got it back*', 1600);
            this.bState = 'carry';
          }
        } else this.nearHand = Math.max(0, this.nearHand - dt);
        if (!this.hand && this.bState === 'chase') this.bState = 'follow';
        break;
      }
      case 'fetch': {
        const t = this.bToys.find((x) => !x.held && !x.buster && !x.flying && Math.hypot(x.x - BED.x, x.y - BED.y) > 40);
        if (!t) {
          this.bState = 'follow';
          break;
        }
        if (this.moveBuster(t.x, t.y, 120, dt)) {
          t.buster = true;
          this.bState = 'carry';
        }
        break;
      }
      case 'carry': {
        // back to his bed it goes
        if (this.moveBuster(BED.x, BED.y, 85, dt)) {
          const t = this.bToys.find((x) => x.buster);
          if (t) {
            t.buster = false;
            t.x = BED.x + Phaser.Math.Between(-24, 24);
            t.y = BED.y + 12;
          }
          b.setTexture('buster-sit');
          this.bState = 'bed';
          this.bTimer = 4000;
        }
        break;
      }
    }
    b.setDepth(b.y);
  }

  update(_t: number, dt: number): void {
    if (!this.player) return;
    const move = this.ready && !Overlay.isOpen() ? InputManager.move() : { x: 0, y: 0 };
    this.player.drive(move, dt);

    this.updateBuster(dt);
    if (this.ready && this.bState === 'follow') {
      this.chatter -= dt;
      if (this.chatter <= 0) {
        this.chatter = Phaser.Math.Between(5000, 8000);
        Overlay.bubble('buster', Phaser.Utils.Array.GetRandom(CONTENT.boise.busterIdle) as string, 'say', 2600);
      }
    }
    const bp = WorldManager.toScreen(this, this.buster.x, this.buster.y - 22);
    Overlay.placeBubble('buster', bp.x, bp.y);

    Overlay.setObjective(this.phase === 'call' ? 'Answer the phone on the coffee table.' : null);
    if (!this.ready || Overlay.isOpen() || WorldManager.busy) {
      Overlay.setPrompt(null);
      return;
    }
    const it = nearestInteractable(this.interactables, this.player.x, this.player.y);
    Overlay.setPrompt(it ? it.label() : null);
    if (it && InputManager.consumeInteract()) void it.action();
  }
}
