import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { BackyardScene } from './scenes/BackyardScene';
import { PogonipScene } from './scenes/PogonipScene';
import { SkyScene } from './scenes/SkyScene';
import { CreekFinaleScene } from './scenes/CreekFinaleScene';
import { UcscScene } from './scenes/UcscScene';
import { RiverScene } from './scenes/RiverScene';
import { WakesurfScene } from './scenes/WakesurfScene';
import { SugarBowlScene } from './scenes/SugarBowlScene';
import { YosemiteScene } from './scenes/YosemiteScene';
import { CablesScene } from './scenes/CablesScene';
import { BoiseScene } from './scenes/BoiseScene';
import { RangeScene } from './scenes/RangeScene';
import { OregonScene } from './scenes/OregonScene';
import { MontenegroScene } from './scenes/MontenegroScene';
import { FloridaScene } from './scenes/FloridaScene';
import { ManateeScene } from './scenes/ManateeScene';
import { Overlay } from './ui/Overlay';
import { InputManager } from './systems/InputManager';
import { SaveManager } from './systems/SaveManager';
import { Sfx } from './systems/Sfx';
import { CONTENT } from './config/content';
import { startUpdateCheck } from './systems/UpdateCheck';

const ui = document.getElementById('ui')!;
// Open the game with ?reset to wipe progress (handy for test runs).
if (new URLSearchParams(location.search).has('reset')) {
  SaveManager.reset();
  history.replaceState(null, '', location.pathname);
}
SaveManager.load();
// A QR link from an envelope: ?code=XXXX. Remember it and apply it when the story is ready.
{
  const code = new URLSearchParams(location.search).get('code');
  if (code) {
    try {
      sessionStorage.setItem('elsie-hunt-pending-code', code);
    } catch {
      /* ignore */
    }
    history.replaceState(null, '', location.pathname);
  }
}
InputManager.init(ui);
Overlay.init(ui);
startUpdateCheck();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#1b2a1f',
  pixelArt: true,
  roundPixels: false,
  scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
  physics: { default: 'arcade', arcade: { debug: false } },
  scene: [BootScene, BackyardScene, PogonipScene, SkyScene, CreekFinaleScene, UcscScene, RiverScene, WakesurfScene, SugarBowlScene, YosemiteScene, CablesScene, BoiseScene, RangeScene, OregonScene, MontenegroScene, FloridaScene, ManateeScene],
});

Overlay.onReset = () => {
  SaveManager.reset();
  window.location.reload();
};

// TEMP QA skip: the top-most running scene that knows how to jump ahead one task does it.
Overlay.onQaSkip = () => {
  const scenes = game.scene.getScenes(true) as Array<Phaser.Scene & { qaSkip?: () => void }>;
  for (let i = scenes.length - 1; i >= 0; i--) {
    if (typeof scenes[i].qaSkip === 'function') {
      scenes[i].qaSkip!();
      return;
    }
  }
};

// Hidden override: leave whatever chapter is running (and any mini-game on top of it) and go back to the yard.
Overlay.onGoHome = () => {
  const running = game.scene.getScenes(false).filter((s) => s.scene.isActive() || s.scene.isPaused());
  if (running.length === 1 && running[0].scene.key === 'Backyard') return;
  Overlay.clearBubbles();
  Overlay.setObjective(null);
  Overlay.setPrompt(null);
  Overlay.setPower(null);
  Sfx.stopAll();
  running.forEach((s) => game.scene.stop(s.scene.key));
  game.scene.start('Backyard', { from: 'stuck' });
};

// The star shop asks the running scene for its hint / treats / skip.
type ShopScene = Phaser.Scene & { starHint?: () => Promise<boolean> | boolean; starTreats?: () => boolean; qaSkip?: () => void };
const topScene = (): ShopScene | null => {
  const scenes = game.scene.getScenes(true) as ShopScene[];
  return scenes[scenes.length - 1] ?? null;
};
Overlay.shopHooks = {
  inYard: () => topScene()?.scene.key === 'Backyard',
  hint: async () => {
    const s = topScene();
    if (!s) return false;
    if (s.starHint) return s.starHint();
    const tip = CONTENT.starShop.tips[s.scene.key];
    if (!tip) return false;
    await Overlay.card({ title: CONTENT.starShop.hint.name, text: tip, button: 'OK' });
    return true;
  },
  treats: () => topScene()?.starTreats?.() ?? false,
  skip: () => {
    const s = topScene();
    if (!s?.qaSkip) return false;
    s.qaSkip();
    return true;
  },
};

// Handy for testing in the browser console.
(window as unknown as { game: Phaser.Game; input: typeof InputManager }).game = game;
(window as unknown as { input: typeof InputManager }).input = InputManager;
// for test runs from the console: the same 'skip ahead' as the hidden menu override (no button on screen)
(window as unknown as { qa: () => void }).qa = () => Overlay.qaSkip();
