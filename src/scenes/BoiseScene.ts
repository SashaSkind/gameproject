import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { Player } from '../entities/Player';
import { type Interactable, nearestInteractable } from '../entities/Interactable';
import { InputManager } from '../systems/InputManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { Overlay } from '../ui/Overlay';
import { bakeLayers } from '../systems/bake';

/**
 * Bonus chapter: Boise. Buster the French Bulldog is the guide and never stops talking.
 * Answer the FaceTime call and make Buster "talk" to his brother, ending with the lightning strike.
 * Then a drive in the blue Kia Seltos to the range (paper targets), then burgers.
 */

const W = 420;
const H = 300;
const PHONE = { x: 210, y: 150 };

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
    this.add.image(PHONE.x, PHONE.y - 3, 'phone').setDepth(PHONE.y + 1);
    this.add.text(W / 2, 4, 'Boise', { fontFamily: 'Baloo 2', fontSize: '22px', color: '#5a4a3a' }).setOrigin(0.5, 0).setScale(0.5).setDepth(10);

    this.player = new Player(this, 120, 200);
    this.buster = this.add.image(160, 210, 'buster-0').setOrigin(0.5, 0.9);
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
    ft.innerHTML = `<div class="ft-title">${CONTENT.boise.callTitle}</div>
      <div class="tiles">
        <div class="tile" data-bro><div class="who"></div><div class="name">${CONTENT.boise.brother}</div></div>
        <div class="tile" data-buster><img alt="" src="${this.sprite('buster-sit')}" /><div class="name">Buster</div></div>
      </div>
      <div class="choices"></div>`;
    back.appendChild(ft);
    Overlay.root.appendChild(back);
    const bro = ft.querySelector('[data-bro]') as HTMLElement;
    const bus = ft.querySelector('[data-buster]') as HTMLElement;
    const choices = ft.querySelector('.choices') as HTMLElement;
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
      const pick = await new Promise<string>((resolve) => {
        choices.innerHTML = '';
        step.options.forEach((o) => {
          const b = document.createElement('button');
          b.className = 'btn secondary';
          b.textContent = o;
          b.addEventListener('click', () => resolve(o));
          choices.appendChild(b);
        });
      });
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
    say(bro, CONTENT.boise.brotherAfter);
    await wait(1500);
    back.remove();
    InputManager.enabled = true;
    this.phase = 'drive';
    await Overlay.card({ title: CONTENT.boise.driveCard.title, text: CONTENT.boise.driveCard.text, button: 'Drive' });
    this.drive();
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

  update(_t: number, dt: number): void {
    if (!this.player) return;
    const move = this.ready && !Overlay.isOpen() ? InputManager.move() : { x: 0, y: 0 };
    this.player.drive(move, dt);

    // Buster trots after her and keeps talking
    const dx = this.player.x + 18 - this.buster.x;
    const dy = this.player.y + 4 - this.buster.y;
    const d = Math.hypot(dx, dy);
    if (d > 10) {
      this.buster.x += (dx / d) * Math.min(d, (70 * dt) / 1000);
      this.buster.y += (dy / d) * Math.min(d, (70 * dt) / 1000);
      this.stepT += dt;
      if (this.stepT > 120) {
        this.stepT = 0;
        this.step = this.step ? 0 : 1;
      }
      this.buster.setTexture(`buster-${this.step}`).setFlipX(dx < 0);
    } else this.buster.setTexture('buster-sit');
    this.buster.setDepth(this.buster.y);
    if (this.ready) {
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
