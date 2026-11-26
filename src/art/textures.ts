import Phaser from 'phaser';
import { CONTENT } from '../config/content';

/**
 * All sprites are drawn in code (original art, no external assets).
 * Called once from the Boot scene.
 */

type G = Phaser.GameObjects.Graphics;

interface PersonStyle {
  skin: number;
  hair: number;
  hairLong: boolean;
  shirt: number;
  shirtDark: number;
  pants: number;
  shoes: number;
}

/** From her photo: long straight brown hair, oversized black hoodie, medium-blue jeans. */
const ELSIE: PersonStyle = {
  skin: 0xf6d3bb,
  hair: 0x5e3a26,
  hairLong: true,
  shirt: 0x3a3840,
  shirtDark: 0x28262d,
  pants: 0x5a7fb6,
  shoes: 0xf4f0e6,
};

const HIM: PersonStyle = {
  skin: 0xf0cdb0,
  hair: 0x3b2a20,
  hairLong: false,
  shirt: 0x4f7fb0,
  shirtDark: 0x3c6390,
  pants: 0x55504a,
  shoes: 0x2b2b2b,
};

/** Generic family characters for the river chapter (looks are not based on anyone; just distinct colors). */
const FAMILY: Record<string, PersonStyle> = {
  mom: { skin: 0xf2cdb2, hair: 0x8a6a4a, hairLong: true, shirt: 0x6fae8f, shirtDark: 0x568c72, pants: 0x4a4f63, shoes: 0xeeeeee },
  dad: { skin: 0xefc9ad, hair: 0x6b5a4a, hairLong: false, shirt: 0xd9a441, shirtDark: 0xb58630, pants: 0x5a5148, shoes: 0x333333 },
  arkhip: { skin: 0xf0cdb0, hair: 0xb08a50, hairLong: false, shirt: 0x3a8a6a, shirtDark: 0x2c6e54, pants: 0x2b2b33, shoes: 0x222222 },
  ranger: { skin: 0xe8c4a4, hair: 0x5a4a3a, hairLong: false, shirt: 0x8a8a5a, shirtDark: 0x6e6e46, pants: 0x4a5a3a, shoes: 0x3a2a1a },
  ruby: { skin: 0xf5d2b8, hair: 0x7a4a2a, hairLong: true, shirt: 0x8f7fd8, shirtDark: 0x7264b8, pants: 0x3e4a6b, shoes: 0xffffff },
};

const W = 20;
const H = 32;

function drawPerson(g: G, s: PersonStyle, dir: 'down' | 'up' | 'side', step: 0 | 1 | 2): void {
  const legA = step === 1 ? -2 : 0;
  const legB = step === 2 ? -2 : 0;
  const armA = step === 1 ? 1 : step === 2 ? -1 : 0;
  g.fillStyle(0x000000, 0.22).fillEllipse(10, 30, 14, 5);

  if (dir === 'side') {
    // legs
    g.fillStyle(s.pants).fillRect(8, 22, 3, 7 + legA).fillRect(10, 22, 3, 7 + legB);
    g.fillStyle(s.shoes).fillRect(8, 28 + legA, 4, 2).fillRect(10, 28 + legB, 4, 2);
    // body
    g.fillStyle(s.shirt).fillRoundedRect(6, 13, 9, 11, 3);
    // arm
    g.fillStyle(s.shirtDark).fillRoundedRect(9 + armA, 14, 3, 8, 1.5);
    g.fillStyle(s.skin).fillCircle(10.5 + armA, 22.5, 1.5);
    // head
    g.fillStyle(s.skin).fillCircle(11, 8, 6);
    g.fillStyle(s.hair);
    if (s.hairLong) {
      g.fillRoundedRect(4, 4, 7, 15, 3);
      g.slice(11, 7, 6.4, Math.PI, Math.PI * 1.95, false).fillPath();
      g.fillCircle(8, 6, 5);
    } else {
      g.slice(11, 7, 6.4, Math.PI * 0.95, Math.PI * 1.9, false).fillPath();
      g.fillCircle(8, 6, 4.5);
    }
    g.fillStyle(0x2b2118).fillCircle(14.2, 8.6, 0.9);
    g.fillStyle(0xf0a090, 0.6).fillCircle(13.6, 10.6, 1.1);
    return;
  }

  // legs
  g.fillStyle(s.pants).fillRect(6, 22, 3.5, 7 + legA).fillRect(10.5, 22, 3.5, 7 + legB);
  g.fillStyle(s.shoes).fillRect(5.5, 28 + legA, 4.5, 2).fillRect(10, 28 + legB, 4.5, 2);
  // arms
  g.fillStyle(s.shirtDark).fillRoundedRect(2.5, 14 + armA, 3, 8, 1.5).fillRoundedRect(14.5, 14 - armA, 3, 8, 1.5);
  g.fillStyle(s.skin).fillCircle(4, 22.5 + armA, 1.5).fillCircle(16, 22.5 - armA, 1.5);
  // body
  g.fillStyle(s.shirt).fillRoundedRect(4.5, 13, 11, 11, 3);

  if (dir === 'up') {
    if (s.hairLong) g.fillStyle(s.hair).fillRoundedRect(4, 6, 12, 13, 4);
    g.fillStyle(s.skin).fillCircle(10, 8, 6);
    g.fillStyle(s.hair).fillCircle(10, 7.5, 6.4);
    return;
  }

  // down
  if (s.hairLong) g.fillStyle(s.hair).fillRoundedRect(3.3, 6, 13.4, 12, 4);
  g.fillStyle(s.skin).fillCircle(10, 8, 6);
  g.fillStyle(s.hair);
  g.slice(10, 7.4, 6.5, Math.PI, Math.PI * 2, false).fillPath();
  if (s.hairLong) {
    g.fillTriangle(3.5, 6, 7, 6, 4, 11);
    g.fillTriangle(16.5, 6, 13, 6, 16, 11);
  }
  g.fillStyle(0x2b2118).fillCircle(7.8, 9, 0.9).fillCircle(12.2, 9, 0.9);
  g.fillStyle(0xf0a090, 0.6).fillCircle(6.6, 11, 1.1).fillCircle(13.4, 11, 1.1);
}

export interface DogStyle {
  body: number;
  ears: number;
  nose: number;
  muzzle: number;
  curly: boolean;
  longCoat?: boolean;
  eyePatch?: number;
  backPatch?: number;
  blaze?: number;
  chest?: number;
  paws?: number;
  noseSpots?: number;
  fringe?: number;
  beard?: number;
  puppy?: boolean;
}

export const DOG_STYLES: Record<string, DogStyle> = {
  // Small adult, long silky coat, white with black ears and black patches around the eyes, black nose.
  Marchello: { body: 0xf7f4ee, ears: 0x1f1d1d, nose: 0x111111, muzzle: 0xf7f4ee, curly: false, longCoat: true, eyePatch: 0x1f1d1d },
  // Fluffy black puppy, white blaze down the face, white chest and paws, pink-and-black spotted nose.
  Sonny: { body: 0x1e1c1f, ears: 0x1e1c1f, nose: 0xe9a3b0, noseSpots: 0x1a1a1a, muzzle: 0xf4f1ec, curly: true, blaze: 0xf4f1ec, chest: 0xf4f1ec, paws: 0xf4f1ec, puppy: true },
  // Tan curly coat, grayish ears and beard, shaggy fringe over the eyes.
  Nola: { body: 0xcfa36f, ears: 0x9a9690, nose: 0x2a2220, muzzle: 0xa8a49e, curly: true, beard: 0xa8a49e, fringe: 0xbf9361 },
  // White curly coat, chestnut ears and eye patches, one brown patch on the back.
  June: { body: 0xfbf7f0, ears: 0xa0522d, nose: 0x3a2a22, muzzle: 0xfbf7f0, curly: true, eyePatch: 0xa0522d, backPatch: 0x9a5a34 },
};

const DW = 30;
const DH = 22;

type DogPose = 'stand' | 'sit' | 'wag' | 'sniff' | 'lie';

function drawDog(g: G, d: DogStyle, step: 0 | 1, pose: DogPose = 'stand'): void {
  const sitting = pose === 'sit';
  const lying = pose === 'lie';
  const s = d.puppy ? 0.92 : 1;
  let hx = d.puppy ? 22.5 : 23;
  let hy = d.puppy ? 8 : 8.5;
  const hr = d.puppy ? 5.4 : 5;
  if (pose === 'sniff') {
    hx += 1.5;
    hy += 4;
  }
  if (lying) {
    hx += 0.5;
    hy += 5;
  }
  const bodyY = lying ? 15 : sitting ? 12 : 11;
  g.fillStyle(0x000000, 0.22).fillEllipse(15, 20, (lying ? 26 : 22) * s, 5);

  if (!sitting && !lying) {
    // legs
    const a = step === 1 ? 1 : 0;
    const b = step === 1 ? 0 : 1;
    g.fillStyle(d.body);
    g.fillRect(8 - a, 13, 3, 6).fillRect(11 + a, 13, 3, 6).fillRect(18 - b, 13, 3, 6).fillRect(21 + b, 13, 3, 6);
    if (d.paws) {
      g.fillStyle(d.paws);
      g.fillRect(8 - a, 17.5, 3, 1.8).fillRect(11 + a, 17.5, 3, 1.8).fillRect(18 - b, 17.5, 3, 1.8).fillRect(21 + b, 17.5, 3, 1.8);
    }
  }
  if (lying) {
    // front paws stretched out
    g.fillStyle(d.paws ?? d.body).fillRoundedRect(22, 17.5, 6, 2.5, 1).fillRoundedRect(21, 19, 6, 2, 1);
  }

  // tail (wag pose swings it the other way)
  g.fillStyle(d.body);
  const ty = lying ? 13 : 7;
  if (pose === 'wag') {
    if (d.curly) g.fillCircle(6, ty - 2, 3).fillCircle(5, ty - 5, 2.4);
    else g.fillEllipse(5, ty - 3, 5, 6).fillEllipse(4.5, ty - 6, 3.5, 4);
  } else if (d.curly) g.fillCircle(6, ty, 3).fillCircle(7.5, ty - 2, 2.4);
  else g.fillEllipse(5.5, ty, 6, 4).fillEllipse(4, ty + 2, 4, 5);

  // body
  if (sitting) {
    g.fillStyle(d.body).fillEllipse(14, 12, 14, 12);
    g.fillRect(17, 13, 3, 6).fillRect(20, 13, 3, 6);
    if (d.paws) g.fillStyle(d.paws).fillRect(17, 17.5, 3, 1.8).fillRect(20, 17.5, 3, 1.8);
  } else if (lying) {
    g.fillStyle(d.body).fillEllipse(15, bodyY, 20 * s, 8);
  } else {
    g.fillStyle(d.body).fillEllipse(15, 11, 19 * s, 10);
  }
  if (d.longCoat && !sitting) {
    const top = lying ? 14 : 11;
    g.fillStyle(d.body).fillRoundedRect(7, top, 17, lying ? 5 : 6, 2);
    g.lineStyle(1, 0xd8d2c6, 0.8);
    for (let x = 9; x < 23; x += 3) g.lineBetween(x, top + 1.5, x - 0.5, top + (lying ? 4.5 : 5.5));
  }
  if (d.curly) {
    g.fillStyle(d.body);
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      g.fillCircle(15 + Math.cos(ang) * 8.4 * s, bodyY + Math.sin(ang) * (lying ? 3.4 : 4.6), 2.2);
    }
    g.fillStyle(0x000000, 0.08);
    for (let i = 0; i < 7; i++) g.fillCircle(10 + i * 2, bodyY - 2 + (i % 2), 1.1);
  }
  if (d.backPatch) g.fillStyle(d.backPatch).fillEllipse(13, bodyY - 2.5, 7, 4);
  if (d.chest && !lying) g.fillStyle(d.chest).fillEllipse(20.5, 12.5, 5, 6);

  // head
  g.fillStyle(d.body).fillCircle(hx, hy, hr);
  if (d.curly) {
    g.fillCircle(hx - 2, hy - 4, 2.4).fillCircle(hx + 2, hy - 4, 2.4);
  }
  if (d.blaze) g.fillStyle(d.blaze).fillRect(hx + 0.4, hy - hr + 0.6, 2.2, hr + 2);
  // eye patch
  if (d.eyePatch) g.fillStyle(d.eyePatch).fillCircle(hx + 1.6, hy - 0.6, 2.3);
  // muzzle
  g.fillStyle(d.muzzle).fillEllipse(hx + 4.2, hy + 1.6, 5.4, 4);
  if (d.beard) g.fillStyle(d.beard).fillEllipse(hx + 3.4, hy + 3.4, 5, 4);
  // nose
  g.fillStyle(d.nose).fillCircle(hx + 6.4, hy + 0.9, 1.4);
  if (d.noseSpots) g.fillStyle(d.noseSpots).fillCircle(hx + 6.0, hy + 0.5, 0.55).fillCircle(hx + 6.9, hy + 1.3, 0.5);
  // eye (hidden under the fringe for Nola); closed when lying down
  if (d.fringe) {
    g.fillStyle(d.fringe);
    g.fillTriangle(hx - 3, hy - 4, hx + 4.5, hy - 3.5, hx + 3, hy + 0.8);
    g.fillTriangle(hx - 1, hy - 4.5, hx + 3.5, hy - 4.5, hx + 1.2, hy + 1.2);
  } else if (lying) {
    g.lineStyle(1, 0x161210).lineBetween(hx + 0.8, hy - 0.4, hx + 2.8, hy - 0.4);
  } else {
    g.fillStyle(0x161210).fillCircle(hx + 1.8, hy - 0.6, 1.05);
    g.fillStyle(0xffffff, 0.9).fillCircle(hx + 2.2, hy - 1, 0.35);
  }
  // tongue when wagging
  if (pose === 'wag') g.fillStyle(0xe9778a).fillEllipse(hx + 4.6, hy + 3.6, 1.8, 2.4);
  // ear (drop ear)
  g.fillStyle(d.ears);
  if (d.curly) {
    g.fillEllipse(hx - 2.6, hy + 1.6, 4.4, 7.6);
    g.fillCircle(hx - 3.4, hy + 4.6, 2);
  } else {
    g.fillEllipse(hx - 2.4, hy + 2.6, 4, 9);
  }
}

/** Add a 1px dark outline around the opaque pixels of a generated texture. */
function outline(scene: Phaser.Scene, key: string, rgb: [number, number, number] = [43, 33, 24]): void {
  const tex = scene.textures.get(key);
  const src = tex.getSourceImage() as HTMLCanvasElement | HTMLImageElement;
  const w = src.width;
  const h = src.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 140;
  const out = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] > 140) continue;
      // skip shadow pixels (semi-transparent black ellipse under feet)
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
        out[i] = rgb[0];
        out[i + 1] = rgb[1];
        out[i + 2] = rgb[2];
        out[i + 3] = 235;
      }
    }
  }
  img.data.set(out);
  ctx.putImageData(img, 0, 0);
  scene.textures.remove(key);
  scene.textures.addCanvas(key, canvas);
}

/** Pixel-art people and dogs (public/assets/sprites), loaded by the boot scene. */
export const PIXEL_PEOPLE = ['elsie', 'him', 'mom', 'dad', 'ruby', 'arkhip', 'ranger', 'maksim'];
const PIXEL_DOGS = ['Marchello', 'Sonny', 'Nola', 'June', 'Shep'];
const DOG_POSES = ['w0', 'w1', 'w2', 'w3', 'stand', 'wag', 'sit', 'lie', 'sniff'];

function slice(scene: Phaser.Scene, sheet: string, key: string, sx: number, sy: number, w: number, h: number): void {
  if (!scene.textures.exists(sheet) || scene.textures.exists(key)) return;
  const src = scene.textures.get(sheet).getSourceImage() as HTMLImageElement;
  const ct = scene.textures.createCanvas(key, w, h);
  if (!ct) return;
  ct.getContext().drawImage(src, sx, sy, w, h, 0, 0, w, h);
  ct.refresh();
}

/**
 * Cut the sheets into the texture names the game uses:
 * people `<name>-<down|up|side>-<0|1|2>` (0 = standing) plus walk frames `-w0..w3`;
 * dogs `dog-<Name>-<0|1|sit|wag|sniff|lie>` plus trot frames `-w0..w3`.
 */
function slicePixelSheets(scene: Phaser.Scene): void {
  for (const p of PIXEL_PEOPLE) {
    const sheet = `sheet-${p}`;
    ['down', 'up', 'side'].forEach((dir, row) => {
      for (let f = 0; f < 4; f++) slice(scene, sheet, `${p}-${dir}-w${f}`, f * 16, row * 24, 16, 24);
      slice(scene, sheet, `${p}-${dir}-0`, 16, row * 24, 16, 24);
      slice(scene, sheet, `${p}-${dir}-1`, 0, row * 24, 16, 24);
      slice(scene, sheet, `${p}-${dir}-2`, 32, row * 24, 16, 24);
    });
  }
  PIXEL_DOGS.forEach((d, row) => {
    DOG_POSES.forEach((pose, col) => slice(scene, 'sheet-dogs', `dog-${d}-${pose}`, col * 24, row * 18, 24, 18));
    slice(scene, 'sheet-dogs', `dog-${d}-0`, 4 * 24, row * 18, 24, 18);
    slice(scene, 'sheet-dogs', `dog-${d}-1`, 1 * 24, row * 18, 24, 18);
  });
}

function circleTex(scene: Phaser.Scene, key: string, size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void): void {
  const tex = scene.textures.createCanvas(key, size, size);
  if (!tex) return;
  draw(tex.getContext(), size);
  tex.refresh();
}

function gen(scene: Phaser.Scene, key: string, w: number, h: number, draw: (g: G) => void): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

function leafyCanopy(g: G, cx: number, cy: number, r: number, dark: number, mid: number, light: number, seed: number): void {
  const rnd = new Phaser.Math.RandomDataGenerator([String(seed)]);
  g.fillStyle(dark);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    g.fillCircle(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.45, r * 0.5);
  }
  g.fillCircle(cx, cy, r * 0.7);
  g.fillStyle(mid);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    g.fillCircle(cx + Math.cos(a) * r * 0.42 - r * 0.08, cy + Math.sin(a) * r * 0.34 - r * 0.12, r * 0.38);
  }
  g.fillStyle(light);
  for (let i = 0; i < 6; i++) {
    g.fillCircle(cx - r * 0.25 + rnd.between(-r * 0.3, r * 0.3), cy - r * 0.3 + rnd.between(-r * 0.2, r * 0.2), r * rnd.realInRange(0.12, 0.22));
  }
}

export function makeTextures(scene: Phaser.Scene): void {
  // People: 3 directions x 3 steps
  for (const [name, style] of [['elsie', ELSIE], ['him', HIM], ...Object.entries(FAMILY)] as Array<[string, PersonStyle]>) {
    if (scene.textures.exists(`sheet-${name}`)) continue; // pixel-art sheet replaces the drawn version
    for (const dir of ['down', 'up', 'side'] as const) {
      for (const step of [0, 1, 2] as const) {
        gen(scene, `${name}-${dir}-${step}`, W, H, (g) => drawPerson(g, style, dir, step));
      }
    }
  }

  // Dogs: walk frames + sitting
  for (const [name, style] of Object.entries(DOG_STYLES)) {
    if (scene.textures.exists('sheet-dogs')) continue;
    gen(scene, `dog-${name}-0`, DW, DH, (g) => drawDog(g, style, 0));
    gen(scene, `dog-${name}-1`, DW, DH, (g) => drawDog(g, style, 1));
    gen(scene, `dog-${name}-sit`, DW, DH, (g) => drawDog(g, style, 0, 'sit'));
    gen(scene, `dog-${name}-wag`, DW, DH, (g) => drawDog(g, style, 0, 'wag'));
    gen(scene, `dog-${name}-sniff`, DW, DH, (g) => drawDog(g, style, 0, 'sniff'));
    gen(scene, `dog-${name}-lie`, DW, DH, (g) => drawDog(g, style, 0, 'lie'));
  }

  // Outlines for characters and dogs drawn in code (the pixel sheets already have theirs)
  for (const key of scene.textures.getTextureKeys()) {
    if (/^(elsie|him|mom|dad|ruby|arkhip|ranger|maksim)-/.test(key) || /^(dog|buster)-/.test(key)) outline(scene, key);
  }
  slicePixelSheets(scene);

  // Soft light brush for the darkness mask
  circleTex(scene, 'light', 256, (ctx, s) => {
    const grd = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.55, 'rgba(255,255,255,0.95)');
    grd.addColorStop(0.8, 'rgba(255,255,255,0.45)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, s, s);
  });

  // Warm tint that sits on top of the lit circle
  circleTex(scene, 'warm', 256, (ctx, s) => {
    const grd = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, 'rgba(255,214,140,0.22)');
    grd.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, s, s);
  });

  // Glowing eyes
  circleTex(scene, 'glow', 32, (ctx, s) => {
    const grd = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, 'rgba(255,255,220,1)');
    grd.addColorStop(0.25, 'rgba(255,240,140,0.95)');
    grd.addColorStop(0.6, 'rgba(255,200,60,0.25)');
    grd.addColorStop(1, 'rgba(255,200,60,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, s, s);
  });

  // Star
  circleTex(scene, 'star', 32, (ctx, s) => {
    const grd = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.18, 'rgba(255,255,255,0.9)');
    grd.addColorStop(0.45, 'rgba(255,255,255,0.18)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, s, s);
  });

  // Big leafy tree (backyard)
  gen(scene, 'tree-big', 96, 104, (g) => {
    g.fillStyle(0x000000, 0.2).fillEllipse(50, 96, 70, 16);
    g.fillStyle(0x6b4a33).fillRect(44, 60, 10, 38);
    leafyCanopy(g, 48, 44, 42, 0x3f7a3a, 0x559447, 0x79b45d, 1);
  });
  gen(scene, 'tree-mid', 64, 72, (g) => {
    g.fillStyle(0x000000, 0.2).fillEllipse(33, 66, 46, 11);
    g.fillStyle(0x6b4a33).fillRect(29, 42, 7, 26);
    leafyCanopy(g, 32, 30, 28, 0x356e3a, 0x4c8a46, 0x6fa95a, 2);
  });
  gen(scene, 'bush', 30, 24, (g) => {
    g.fillStyle(0x000000, 0.18).fillEllipse(15, 20, 26, 6);
    leafyCanopy(g, 15, 12, 12, 0x3c7a3c, 0x55964b, 0x7ab65e, 3);
  });
  gen(scene, 'flowerbed', 40, 18, (g) => {
    leafyCanopy(g, 20, 9, 9, 0x3c7a3c, 0x55964b, 0x7ab65e, 4);
    const cols = [0xf4a3c0, 0xfff1a8, 0xe86a5a, 0xc6a0f0, 0xffffff];
    for (let i = 0; i < 9; i++) g.fillStyle(cols[i % cols.length]).fillCircle(6 + i * 3.6, 6 + ((i * 7) % 7), 1.6);
  });

  // Night forest trees (oak and redwood shapes, cool and dark)
  gen(scene, 'oak-night', 80, 86, (g) => {
    g.fillStyle(0x2c2219).fillRect(36, 50, 9, 34);
    leafyCanopy(g, 40, 36, 34, 0x1d3324, 0x274331, 0x34583f, 5);
  });
  gen(scene, 'pine-night', 56, 96, (g) => {
    g.fillStyle(0x2a1d16).fillRect(25, 74, 7, 20);
    const tiers = [[28, 6, 10, 26], [28, 18, 16, 40], [28, 32, 22, 56], [28, 48, 27, 76]];
    tiers.forEach(([cx, top, half, bottom], i) => {
      g.fillStyle(i % 2 ? 0x1e3a2a : 0x183223).fillTriangle(cx, top, cx - half, bottom, cx + half, bottom);
    });
    g.fillStyle(0x2b4d37, 0.8).fillTriangle(28, 20, 22, 38, 28, 36);
  });
  gen(scene, 'bush-night', 34, 26, (g) => {
    leafyCanopy(g, 17, 13, 13, 0x1a2e20, 0x223b2a, 0x2d4c36, 6);
  });
  // Daytime versions of the forest trees for the creek slope
  gen(scene, 'pine-day', 56, 96, (g) => {
    g.fillStyle(0x000000, 0.2).fillEllipse(28, 92, 40, 9);
    g.fillStyle(0x5b3e2b).fillRect(25, 74, 7, 20);
    const tiers = [[28, 6, 10, 26], [28, 18, 16, 40], [28, 32, 22, 56], [28, 48, 27, 76]];
    tiers.forEach(([cx, top, half, bottom], i) => {
      g.fillStyle(i % 2 ? 0x3d7a4c : 0x326a41).fillTriangle(cx, top, cx - half, bottom, cx + half, bottom);
    });
  });

  // Patio umbrella (white), seen from above at an angle
  gen(scene, 'umbrella', 60, 64, (g) => {
    g.fillStyle(0x000000, 0.16).fillEllipse(34, 58, 46, 12);
    g.fillStyle(0x8a8a8a).fillRect(29, 26, 2.5, 34);
    g.fillStyle(0xf7f7f2);
    g.fillPoints([
      { x: 30, y: 4 }, { x: 54, y: 16 }, { x: 56, y: 30 }, { x: 30, y: 36 }, { x: 4, y: 30 }, { x: 6, y: 16 },
    ], true);
    g.fillStyle(0xe2e2da);
    g.fillTriangle(30, 4, 54, 16, 56, 30);
    g.fillTriangle(30, 4, 4, 30, 6, 16);
    g.lineStyle(1, 0xcfcfc6).lineBetween(30, 4, 30, 36);
    g.fillStyle(0xbdbdb5).fillCircle(30, 5, 2);
  });
  gen(scene, 'lounger', 22, 44, (g) => {
    g.fillStyle(0x000000, 0.15).fillRoundedRect(3, 5, 18, 39, 4);
    g.fillStyle(0xb9b2a6).fillRoundedRect(1, 1, 18, 40, 4);
    g.fillStyle(0xfafaf6).fillRoundedRect(2.5, 2.5, 15, 37, 3);
    g.fillStyle(0xe9e7e0).fillRoundedRect(2.5, 2.5, 15, 11, 3);
  });
  gen(scene, 'patio-set', 60, 52, (g) => {
    g.fillStyle(0x000000, 0.15).fillEllipse(31, 30, 40, 22);
    const chair = (x: number, y: number) => {
      g.fillStyle(0x6d6258).fillRoundedRect(x - 7, y - 7, 14, 14, 3);
      g.fillStyle(0xd9d1c3).fillRoundedRect(x - 5.5, y - 5.5, 11, 11, 2);
    };
    chair(30, 8); chair(30, 44); chair(8, 26); chair(52, 26);
    g.fillStyle(0x7b6a58).fillCircle(30, 26, 14);
    g.fillStyle(0x93806b).fillCircle(30, 25, 12);
    g.fillStyle(0x6ea85c).fillCircle(30, 25, 3);
  });
  gen(scene, 'car', 40, 66, (g) => {
    g.fillStyle(0x000000, 0.22).fillRoundedRect(4, 6, 36, 60, 10);
    g.fillStyle(0x9aa3ad).fillRoundedRect(2, 2, 34, 60, 10);
    g.fillStyle(0x2f3a46).fillRoundedRect(6, 12, 26, 10, 3);
    g.fillStyle(0x2f3a46).fillRoundedRect(6, 42, 26, 8, 3);
    g.fillStyle(0xb7c0c9).fillRoundedRect(6, 23, 26, 18, 3);
    g.fillStyle(0xfff4c2).fillRect(6, 3, 6, 3).fillRect(26, 3, 6, 3);
    g.fillStyle(0xd65a4a).fillRect(6, 58, 6, 3).fillRect(26, 58, 6, 3);
  });
  gen(scene, 'shed', 44, 44, (g) => {
    g.fillStyle(0x000000, 0.2).fillRect(6, 10, 38, 34);
    g.fillStyle(0x8b6a4c).fillRect(2, 18, 36, 22);
    g.fillStyle(0x6e5038).fillRect(16, 26, 9, 14);
    g.fillStyle(0x5f6b74).fillRect(0, 4, 40, 16);
    g.fillStyle(0x76838d).fillRect(0, 4, 40, 6);
  });
  gen(scene, 'gate', 40, 30, (g) => {
    g.fillStyle(0x000000, 0.2).fillRect(2, 24, 38, 5);
    g.fillStyle(0x6b4a33).fillRect(0, 2, 5, 26).fillRect(35, 2, 5, 26);
    g.fillStyle(0x8f6a48);
    for (let x = 6; x < 34; x += 5) g.fillRect(x, 6, 3.5, 20);
    g.fillRect(5, 9, 30, 3).fillRect(5, 19, 30, 3);
    g.fillStyle(0xd8b04a).fillCircle(31, 15, 2);
  });
  gen(scene, 'gate-open', 40, 30, (g) => {
    g.fillStyle(0x6b4a33).fillRect(0, 2, 5, 26).fillRect(35, 2, 5, 26);
    g.fillStyle(0x8f6a48).fillRect(5, 4, 5, 24);
  });
  gen(scene, 'hay', 54, 34, (g) => {
    g.fillStyle(0x000000, 0.25).fillEllipse(27, 30, 50, 8);
    g.fillStyle(0xb79a4a).fillRoundedRect(2, 6, 50, 24, 5);
    g.fillStyle(0xd8bd63).fillRoundedRect(2, 4, 50, 14, 5);
    g.lineStyle(1, 0x8f7838);
    for (let x = 6; x < 50; x += 4) g.lineBetween(x, 6, x + 2, 28);
    g.lineStyle(2, 0x6d5a2a).lineBetween(16, 4, 16, 30).lineBetween(38, 4, 38, 30);
  });
  gen(scene, 'sign', 36, 34, (g) => {
    g.fillStyle(0x5a3f2c).fillRect(16, 14, 4, 20);
    g.fillStyle(0x8c6a4a).fillRoundedRect(1, 2, 34, 14, 3);
    g.fillStyle(0x6b4f37).fillRect(5, 7, 24, 2).fillRect(5, 11, 18, 2);
  });
  gen(scene, 'envelope', 22, 16, (g) => {
    g.fillStyle(0xfff3d6).fillRect(1, 1, 20, 14);
    g.lineStyle(1.2, 0xc9a35d).strokeRect(1, 1, 20, 14);
    g.lineBetween(1, 1, 11, 9).lineBetween(21, 1, 11, 9);
    g.fillStyle(0xd9534f).fillCircle(11, 9, 2.2);
  });

  gen(scene, 'heart', 10, 9, (g) => {
    g.fillStyle(0xff5a7a).fillCircle(3, 3, 2.6).fillCircle(7, 3, 2.6).fillTriangle(0.6, 4, 9.4, 4, 5, 8.6);
    g.fillStyle(0xffffff, 0.7).fillCircle(2.4, 2.2, 0.8);
  });
  gen(scene, 'butterfly-0', 8, 6, (g) => {
    g.fillStyle(0xffd34d).fillEllipse(2, 2.5, 4, 4.5).fillEllipse(6, 2.5, 4, 4.5);
    g.fillStyle(0x3a2a1a).fillRect(3.6, 1, 0.8, 4.5);
  });
  gen(scene, 'butterfly-1', 8, 6, (g) => {
    g.fillStyle(0xffd34d).fillEllipse(2.8, 2.5, 2, 4).fillEllipse(5.2, 2.5, 2, 4);
    g.fillStyle(0x3a2a1a).fillRect(3.6, 1, 0.8, 4.5);
  });
  gen(scene, 'leaf', 5, 4, (g) => {
    g.fillStyle(0x8fb35a).fillEllipse(2.5, 2, 5, 3);
  });
  gen(scene, 'bird', 9, 6, (g) => {
    g.fillStyle(0x6b5a4a).fillEllipse(4, 3.5, 7, 4);
    g.fillStyle(0x6b5a4a).fillCircle(7, 2.2, 1.8);
    g.fillStyle(0xe8b04a).fillTriangle(8.4, 2, 9, 2.6, 8.4, 3);
    g.fillStyle(0x111111).fillCircle(7.4, 1.8, 0.4);
  });

  // Chapter emblems for the portals (simple symbols)
  gen(scene, 'emblem-ucsc', 16, 16, (g) => {
    // a dorm door with a heart-shaped knocker
    g.fillStyle(0x8b5e3c).fillRoundedRect(3, 1, 10, 15, 2);
    g.fillStyle(0xa8754d).fillRect(5, 3, 6, 5).fillRect(5, 9, 6, 5);
    g.fillStyle(0xffd34d).fillCircle(11, 9, 1);
  });
  gen(scene, 'emblem-pogonip', 16, 16, (g) => {
    g.fillStyle(0xfff1a8);
    g.fillTriangle(8, 0, 10, 6, 6, 6).fillTriangle(8, 12, 10, 6, 6, 6).fillTriangle(2, 6, 8, 4.5, 8, 7.5).fillTriangle(14, 6, 8, 4.5, 8, 7.5);
    g.fillCircle(3, 13, 1).fillCircle(13, 12, 1.2);
  });
  gen(scene, 'emblem-river', 16, 16, (g) => {
    g.fillStyle(0xffffff).fillRoundedRect(2, 6, 12, 4, 2);
    g.fillStyle(0x4f7fd8).fillRect(3, 8, 10, 2);
    g.fillStyle(0x222222).fillRect(7, 2, 1.5, 5).fillRect(7, 2, 5, 1.5);
    g.lineStyle(1.5, 0x8fd3ff).beginPath();
    g.moveTo(0, 13);
    for (let x = 0; x <= 16; x += 2) g.lineTo(x, 13 + (x % 4 === 0 ? -1 : 1));
    g.strokePath();
  });
  gen(scene, 'emblem-oregon', 16, 16, (g) => {
    g.fillStyle(0x3d7a4c).fillTriangle(0, 15, 6, 4, 12, 15);
    g.fillStyle(0x6f8fa8).fillTriangle(5, 15, 11, 2, 16, 15);
    g.fillStyle(0xffffff).fillTriangle(9.3, 6, 11, 2, 12.7, 6);
  });
  gen(scene, 'emblem-boise', 16, 16, (g) => {
    // a lightning bolt
    g.fillStyle(0xffd34d).fillTriangle(9, 0, 3, 9, 8, 9).fillTriangle(7, 7, 13, 7, 6, 16);
  });
  gen(scene, 'emblem-sugarbowl', 16, 16, (g) => {
    g.lineStyle(1.6, 0xe8f4ff);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI;
      g.lineBetween(8 + Math.cos(a) * 7, 8 + Math.sin(a) * 7, 8 - Math.cos(a) * 7, 8 - Math.sin(a) * 7);
    }
    g.fillStyle(0xe8f4ff).fillCircle(8, 8, 1.6);
  });
  gen(scene, 'emblem-yosemite', 16, 16, (g) => {
    // a dome with its sheer face
    g.fillStyle(0xb8b0a4).slice(9, 15, 8, Math.PI, Math.PI * 1.5, false).fillPath();
    g.fillRect(9, 7, 1.5, 8);
    g.fillStyle(0x8a8276).fillRect(1, 14, 15, 2);
  });
  gen(scene, 'emblem-montenegro', 16, 16, (g) => {
    g.fillStyle(0x7d7f86).fillTriangle(0, 15, 8, 1, 16, 15);
    g.fillStyle(0xffffff).fillTriangle(5.6, 5.5, 8, 1, 10.4, 5.5);
    g.fillStyle(0xd94a3a).fillRect(8, 0, 4, 2.4);
    g.fillStyle(0x333333).fillRect(7.6, 0, 0.8, 4);
  });
  gen(scene, 'emblem-florida', 16, 16, (g) => {
    g.fillStyle(0xffc44d).fillCircle(11, 4, 3);
    g.fillStyle(0x8b5e3c).fillRect(5, 6, 1.6, 10);
    g.fillStyle(0x3d9a4c).fillEllipse(3, 6, 6, 2.4).fillEllipse(8.5, 6, 6, 2.4).fillEllipse(5.8, 4.5, 2.4, 5);
  });
  gen(scene, 'bowl', 12, 7, (g) => {
    g.fillStyle(0x000000, 0.18).fillEllipse(6.5, 5, 12, 4);
    g.fillStyle(0x4a7fc0).fillEllipse(6, 4, 11, 5);
    g.fillStyle(0x8fd3ff).fillEllipse(6, 3.4, 8, 2.6);
  });
  gen(scene, 'ball', 6, 6, (g) => {
    g.fillStyle(0x000000, 0.2).fillEllipse(3.5, 5, 5, 2);
    g.fillStyle(0xd4e84a).fillCircle(3, 3, 2.6);
    g.lineStyle(0.8, 0xffffff).beginPath().arc(3, 3, 2, 0.3, 2.6).strokePath();
  });
  gen(scene, 'pot', 14, 16, (g) => {
    g.fillStyle(0x000000, 0.18).fillEllipse(7.5, 15, 12, 3);
    g.fillStyle(0xc2643f).fillRect(3, 8, 8, 7);
    g.fillStyle(0xd9774f).fillRect(2, 7, 10, 2);
    leafyCanopy(g, 7, 5, 6, 0x3c7a3c, 0x55964b, 0x7ab65e, 9);
  });

  // Oregon chapter: pickup truck with a camper (top-down) and a map pin
  gen(scene, 'truck', 30, 56, (g) => {
    g.fillStyle(0x000000, 0.25).fillRoundedRect(3, 4, 28, 52, 6);
    g.fillStyle(0xe8e8e4).fillRoundedRect(1, 1, 26, 52, 6);
    g.fillStyle(0x2f3a46).fillRoundedRect(4, 8, 20, 7, 2);
    g.fillStyle(0xd8d8d2).fillRoundedRect(3, 18, 22, 32, 3);
    g.fillStyle(0xc9c4b8).fillRect(5, 20, 18, 28);
    g.fillStyle(0x8fb3c9).fillRect(7, 24, 4, 6).fillRect(17, 24, 4, 6);
    g.fillStyle(0x222222).fillRect(0, 10, 2, 8).fillRect(26, 10, 2, 8).fillRect(0, 38, 2, 8).fillRect(26, 38, 2, 8);
    g.fillStyle(0xfff4c2).fillRect(4, 1, 5, 2).fillRect(19, 1, 5, 2);
  });
  // Yosemite: the white F-150 with its pop-up camper popped up for the night (top-down, facing up)
  gen(scene, 'truck-popup', 40, 64, (g) => {
    g.fillStyle(0x000000, 0.25).fillRoundedRect(6, 6, 32, 56, 6);
    g.fillStyle(0xe8e8e4).fillRoundedRect(5, 2, 28, 56, 6);
    g.fillStyle(0x2f3a46).fillRoundedRect(8, 9, 22, 8, 2);
    g.fillStyle(0xfff4c2).fillRect(8, 2, 5, 2).fillRect(25, 2, 5, 2);
    g.fillStyle(0x222222).fillRect(3, 11, 2, 9).fillRect(33, 11, 2, 9).fillRect(3, 42, 2, 9).fillRect(33, 42, 2, 9);
    // the popped-up canvas sides, a bit wider than the bed, under the black roof
    g.fillStyle(0xc8b890).fillRoundedRect(2, 19, 34, 42, 3);
    g.fillStyle(0xb0a078);
    for (let y = 23; y < 60; y += 6) g.fillRect(2, y, 34, 1);
    g.fillStyle(0x2a2a2e).fillRoundedRect(5, 21, 28, 38, 3);
    g.fillStyle(0x3a3a40).fillRect(7, 23, 24, 2);
    g.fillStyle(0xffd88a).fillRect(3, 32, 2, 8).fillRect(33, 32, 2, 8);
  });
  gen(scene, 'pin', 14, 20, (g) => {
    g.fillStyle(0x000000, 0.25).fillEllipse(7, 19, 8, 3);
    g.fillStyle(0xe0503a).fillCircle(7, 6, 6).fillTriangle(2, 8, 12, 8, 7, 18);
    g.fillStyle(0xffffff).fillCircle(7, 6, 2.4);
  });
  gen(scene, 'pin-done', 14, 20, (g) => {
    g.fillStyle(0x000000, 0.25).fillEllipse(7, 19, 8, 3);
    g.fillStyle(0xe8b830).fillCircle(7, 6, 6).fillTriangle(2, 8, 12, 8, 7, 18);
    g.fillStyle(0xffffff).fillCircle(7, 6, 2.4);
  });

  // Boise chapter: Buster the French Bulldog (coat color from the config)
  const frenchie = (g: G, step: 0 | 1, sit: boolean) => {
    const c = CONTENT.boise.busterCoat;
    g.fillStyle(0x000000, 0.22).fillEllipse(15, 20, 22, 5);
    if (!sit) {
      g.fillStyle(c);
      const a = step ? 1 : 0;
      g.fillRect(8 - a, 13, 3.5, 6).fillRect(12 + a, 13, 3.5, 6).fillRect(18 - a, 13, 3.5, 6).fillRect(22 + a, 13, 3.5, 6);
      g.fillStyle(c).fillEllipse(16, 11, 20, 11);
    } else {
      g.fillStyle(c).fillEllipse(14, 12, 15, 13).fillRect(18, 13, 3.5, 6).fillRect(21.5, 13, 3.5, 6);
    }
    g.fillStyle(0xf3e6d6).fillEllipse(21, 13, 6, 6);
    // big square head, flat face
    g.fillStyle(c).fillRoundedRect(19, 2, 11, 11, 4);
    g.fillStyle(0x3a2a22).fillRoundedRect(25, 6, 5, 6, 2);
    g.fillStyle(0x111111).fillCircle(28.5, 7, 1.2);
    g.fillStyle(0x111111).fillCircle(23.5, 5.5, 1.1);
    g.fillStyle(0xffffff, 0.8).fillCircle(23.9, 5.1, 0.35);
    // big upright bat ears
    g.fillStyle(c).fillTriangle(18, 6, 19.5, -0.5, 24, 4).fillTriangle(23.5, 4, 27, -0.5, 29.5, 6);
    g.fillStyle(0xe8a8a0).fillTriangle(19.4, 4.8, 20.2, 1.4, 22.6, 4).fillTriangle(25, 4, 26.8, 1.4, 28.2, 4.8);
    // stubby tail
    g.fillStyle(c).fillCircle(6.5, 8, 1.8);
  };
  gen(scene, 'buster-0', DW, DH, (g) => frenchie(g, 0, false));
  gen(scene, 'buster-1', DW, DH, (g) => frenchie(g, 1, false));
  gen(scene, 'buster-sit', DW, DH, (g) => frenchie(g, 0, true));
  gen(scene, 'car-blue', 40, 66, (g) => {
    g.fillStyle(0x000000, 0.22).fillRoundedRect(4, 6, 36, 60, 10);
    g.fillStyle(0x2f5fb8).fillRoundedRect(2, 2, 34, 60, 10);
    g.fillStyle(0x1f2f46).fillRoundedRect(6, 12, 26, 10, 3).fillRoundedRect(6, 42, 26, 8, 3);
    g.fillStyle(0x3f73d0).fillRoundedRect(6, 23, 26, 18, 3);
    g.fillStyle(0x222222).fillRect(4, 24, 2, 16).fillRect(32, 24, 2, 16);
    g.fillStyle(0xfff4c2).fillRect(6, 3, 6, 3).fillRect(26, 3, 6, 3);
  });
  gen(scene, 'target', 34, 44, (g) => {
    g.fillStyle(0x000000, 0.15).fillRect(3, 3, 32, 41);
    g.fillStyle(0xf4f0e4).fillRect(0, 0, 32, 40);
    g.lineStyle(2, 0x2b2118);
    [13, 9, 5].forEach((r) => g.strokeCircle(16, 18, r));
    g.fillStyle(0xd9534f).fillCircle(16, 18, 2.4);
    g.fillStyle(0x8a6a4a).fillRect(14, 40, 4, 4);
  });
  gen(scene, 'couch', 70, 30, (g) => {
    g.fillStyle(0x000000, 0.18).fillRoundedRect(3, 5, 70, 26, 6);
    g.fillStyle(0x7a8fa8).fillRoundedRect(0, 0, 70, 26, 6);
    g.fillStyle(0x8fa6c0).fillRoundedRect(6, 8, 28, 14, 4).fillRoundedRect(36, 8, 28, 14, 4);
  });
  gen(scene, 'phone', 8, 12, (g) => {
    g.fillStyle(0x222222).fillRoundedRect(0, 0, 8, 12, 2);
    g.fillStyle(0x8fd3ff).fillRect(1, 1.5, 6, 8.5);
  });

  // Yosemite chapter
  gen(scene, 'tent', 44, 34, (g) => {
    g.fillStyle(0x000000, 0.25).fillEllipse(23, 31, 44, 8);
    g.fillStyle(0xe0763a).fillTriangle(2, 30, 22, 2, 42, 30);
    g.fillStyle(0xc85e2a).fillTriangle(22, 2, 42, 30, 30, 30);
    g.fillStyle(0x3a2a1a).fillTriangle(16, 30, 22, 14, 28, 30);
  });
  gen(scene, 'campfire', 20, 16, (g) => {
    g.fillStyle(0x6a6a6a).fillCircle(4, 12, 2.5).fillCircle(16, 12, 2.5).fillCircle(10, 14, 2.5).fillCircle(6, 8, 2).fillCircle(14, 8, 2);
    g.fillStyle(0x5a3a22).fillRect(5, 10, 10, 2).fillRect(7, 8, 6, 2);
    g.fillStyle(0xff8a2a).fillTriangle(6, 10, 10, 0, 14, 10);
    g.fillStyle(0xffd35a).fillTriangle(8, 10, 10, 3, 12, 10);
  });
  gen(scene, 'bearbox', 26, 16, (g) => {
    g.fillStyle(0x000000, 0.2).fillRect(2, 4, 26, 12);
    g.fillStyle(0x6b6f74).fillRect(0, 2, 24, 12);
    g.fillStyle(0x8a8f95).fillRect(0, 2, 24, 3);
    g.fillStyle(0x3a3d40).fillRect(10, 7, 4, 3);
  });
  gen(scene, 'table-picnic', 40, 28, (g) => {
    g.fillStyle(0x000000, 0.2).fillRect(3, 6, 38, 22);
    g.fillStyle(0x7a5a40).fillRect(0, 0, 38, 4).fillRect(0, 22, 38, 4);
    g.fillStyle(0x9a7450).fillRect(2, 7, 34, 12);
  });

  // Sugar Bowl chapter
  gen(scene, 'pine-snow', 40, 60, (g) => {
    g.fillStyle(0x9ab0c8, 0.5).fillEllipse(22, 56, 30, 8);
    g.fillStyle(0x5b3e2b).fillRect(18, 44, 5, 14);
    const tiers = [[20, 4, 8, 20], [20, 14, 13, 32], [20, 24, 18, 46]];
    tiers.forEach(([cx, top, half, bottom]) => {
      g.fillStyle(0x2f5f45).fillTriangle(cx, top, cx - half, bottom, cx + half, bottom);
      g.fillStyle(0xffffff).fillTriangle(cx, top, cx - half * 0.45, top + (bottom - top) * 0.45, cx + half * 0.45, top + (bottom - top) * 0.45);
      g.fillStyle(0xf2f7ff).fillRect(cx - half + 2, bottom - 3, half * 2 - 4, 2);
    });
  });
  gen(scene, 'skis', 16, 18, (g) => {
    g.fillStyle(0xe84a3a).fillRoundedRect(2, 0, 3, 18, 1.5).fillRoundedRect(11, 0, 3, 18, 1.5);
  });
  gen(scene, 'powder', 40, 16, (g) => {
    g.fillStyle(0xdfe8f5).fillEllipse(20, 10, 40, 12);
    g.fillStyle(0xffffff).fillEllipse(14, 7, 18, 9).fillEllipse(26, 8, 20, 9);
  });
  gen(scene, 'tissues', 18, 14, (g) => {
    g.fillStyle(0x8fc8e8).fillRoundedRect(0, 4, 18, 10, 2);
    g.fillStyle(0x6fa8c8).fillRect(0, 11, 18, 3);
    g.fillStyle(0xffffff).fillTriangle(5, 5, 13, 5, 9, 0).fillRect(6, 3, 6, 3);
  });
  gen(scene, 'lodge', 90, 60, (g) => {
    g.fillStyle(0x000000, 0.2).fillRect(6, 50, 84, 10);
    g.fillStyle(0x7a5a40).fillRect(5, 22, 80, 34);
    g.fillStyle(0x5a4030).fillTriangle(0, 24, 90, 24, 45, 0);
    g.fillStyle(0xffffff).fillTriangle(8, 22, 82, 22, 45, 3);
    g.fillStyle(0xffd27a).fillRect(15, 32, 12, 9).fillRect(63, 32, 12, 9);
    g.fillStyle(0x3a2a1a).fillRect(39, 36, 12, 20);
  });

  // River chapter
  const sparkle = (g: G, x: number, y: number, w: number, h: number, seed: number) => {
    const r = new Phaser.Math.RandomDataGenerator([String(seed)]);
    g.fillStyle(0x2f6fd8).fillRect(x, y, w, h);
    g.fillStyle(0x4f8ff0).fillRect(x, y, w, h / 2);
    for (let i = 0; i < (w * h) / 6; i++) g.fillStyle(r.pick([0xffffff, 0xbfe0ff, 0x8fc0ff]), r.realInRange(0.5, 1)).fillRect(x + r.between(0, w - 1), y + r.between(0, h - 1), 1, 1);
  };
  gen(scene, 'boat-top', 48, 110, (g) => {
    g.fillStyle(0x000000, 0.2).fillEllipse(26, 60, 46, 104);
    // hull: white with sparkly blue sides
    g.fillStyle(0x2f6fd8).fillRoundedRect(3, 10, 42, 96, { tl: 20, tr: 20, bl: 8, br: 8 });
    sparkle(g, 3, 30, 4, 70, 1);
    sparkle(g, 41, 30, 4, 70, 2);
    g.fillStyle(0xffffff).fillRoundedRect(7, 6, 34, 98, { tl: 17, tr: 17, bl: 6, br: 6 });
    g.fillStyle(0xe8ecf0).fillRoundedRect(11, 40, 26, 56, 4);
    // seats
    g.fillStyle(0xd9dde2).fillRect(12, 70, 24, 6).fillRect(12, 84, 24, 6);
    // windshield
    g.fillStyle(0x3a4f66).fillRoundedRect(10, 34, 28, 6, 3);
    // black tower
    g.fillStyle(0x111111).fillRect(8, 58, 32, 4).fillRect(8, 58, 3, 14).fillRect(37, 58, 3, 14);
    g.fillStyle(0x222222).fillCircle(24, 60, 3);
    // swim platform
    g.fillStyle(0xbfa57e).fillRect(9, 102, 30, 6);
  });
  gen(scene, 'boat-side', 130, 54, (g) => {
    // hull
    g.fillStyle(0xffffff).fillPoints([{ x: 4, y: 30 }, { x: 118, y: 30 }, { x: 128, y: 22 }, { x: 122, y: 44 }, { x: 12, y: 46 }], true);
    // sparkly blue side
    sparkle(g, 10, 34, 110, 8, 3);
    g.fillStyle(0xffffff).fillRect(10, 34, 110, 1.5);
    // windshield and seats
    g.fillStyle(0x3a4f66, 0.8).fillTriangle(80, 30, 92, 18, 96, 30);
    g.fillStyle(0xe8ecf0).fillRect(30, 24, 46, 6);
    // black tower
    g.lineStyle(3, 0x111111);
    g.lineBetween(44, 26, 54, 4).lineBetween(70, 26, 60, 4).lineBetween(52, 4, 62, 4);
    g.fillStyle(0x111111).fillRect(50, 2, 14, 4);
  });
  gen(scene, 'burger', 10, 8, (g) => {
    g.fillStyle(0xe0a050).fillEllipse(5, 2.6, 9, 4.4);
    g.fillStyle(0x5aa64a).fillRect(1, 4, 8, 1);
    g.fillStyle(0x6b3a22).fillRect(1, 5, 8, 1.4);
    g.fillStyle(0xd99040).fillRoundedRect(1, 6.2, 8, 1.6, 0.8);
  });
  gen(scene, 'reeds', 18, 22, (g) => {
    g.lineStyle(1.4, 0x6f8a3a);
    for (let i = 0; i < 7; i++) g.lineBetween(3 + i * 2, 22, 1 + i * 2.4, 4 + (i % 3) * 3);
    g.fillStyle(0x7a5a3a);
    for (let i = 0; i < 3; i++) g.fillEllipse(3 + i * 5, 6 + (i % 2) * 3, 2, 5);
  });

  // Dorm room furniture (UCSC chapter)
  gen(scene, 'bed-plain', 30, 50, (g) => {
    g.fillStyle(0x000000, 0.18).fillRect(3, 3, 28, 47);
    g.fillStyle(0x7a5a40).fillRect(0, 0, 28, 48);
    g.fillStyle(0xdedad2).fillRect(2, 2, 24, 44);
    g.lineStyle(1, 0xc6c1b6);
    for (let y = 8; y < 46; y += 6) g.lineBetween(3, y, 25, y);
  });
  gen(scene, 'bed-cozy', 30, 50, (g) => {
    g.fillStyle(0x000000, 0.18).fillRect(3, 3, 28, 47);
    g.fillStyle(0xb98a5e).fillRect(0, 0, 28, 48);
    g.fillStyle(0xffffff).fillRoundedRect(3, 2, 22, 9, 3);
    g.fillStyle(0xf2a7b8).fillRect(2, 12, 24, 34);
    const cols = [0xf7d08a, 0x9fd4c4, 0xc9a6ff, 0xffffff];
    for (let y = 14; y < 44; y += 6) for (let x = 4; x < 25; x += 6) g.fillStyle(cols[((x + y) / 6) % 4 | 0]).fillRect(x, y, 4, 4);
    g.fillStyle(0xe58fa5).fillRect(2, 12, 24, 3);
  });
  gen(scene, 'desk', 34, 22, (g) => {
    g.fillStyle(0x000000, 0.18).fillRect(2, 4, 34, 18);
    g.fillStyle(0x8f6a48).fillRect(0, 0, 32, 18);
    g.fillStyle(0xa8805a).fillRect(0, 0, 32, 4);
    g.fillStyle(0x5a4030).fillRect(2, 18, 3, 4).fillRect(27, 18, 3, 4);
  });
  gen(scene, 'boxes', 26, 22, (g) => {
    g.fillStyle(0x000000, 0.15).fillRect(2, 4, 24, 18);
    g.fillStyle(0xc49a62).fillRect(0, 6, 14, 14).fillRect(11, 0, 14, 14);
    g.lineStyle(1, 0x9a7444).strokeRect(0, 6, 14, 14).strokeRect(11, 0, 14, 14);
    g.fillStyle(0xd9b77e).fillRect(5, 6, 4, 14).fillRect(16, 0, 4, 14);
  });
  gen(scene, 'rug', 60, 40, (g) => {
    g.fillStyle(0xc96f5a).fillEllipse(30, 20, 60, 40);
    g.fillStyle(0xf2c98a).fillEllipse(30, 20, 46, 28);
    g.fillStyle(0x9fd4c4).fillEllipse(30, 20, 30, 16);
  });
  gen(scene, 'poster', 16, 20, (g) => {
    g.fillStyle(0xffffff).fillRect(0, 0, 16, 20);
    g.fillStyle(0x8fd3ff).fillRect(1, 1, 14, 12);
    g.fillStyle(0x3d7a4c).fillTriangle(1, 13, 6, 5, 11, 13);
    g.fillStyle(0x6f8fa8).fillTriangle(6, 13, 11, 3, 15, 13);
    g.fillStyle(0xffd34d).fillCircle(12, 4, 1.6);
    g.fillStyle(0x2b2118).fillRect(3, 15, 10, 1.5).fillRect(3, 17, 7, 1.5);
  });
  gen(scene, 'boots', 18, 14, (g) => {
    const boot = (x: number) => {
      g.fillStyle(0x7a4a2a).fillRoundedRect(x, 0, 6, 9, 1.5).fillRoundedRect(x, 6, 9, 5, 2);
      g.fillStyle(0x2b2118).fillRect(x, 11, 9, 2);
      g.fillStyle(0xe84a3a).fillRect(x + 1, 2, 4, 1).fillRect(x + 1, 4, 4, 1);
    };
    boot(0);
    boot(9);
  });
  gen(scene, 'door', 22, 30, (g) => {
    g.fillStyle(0x6b4a33).fillRect(0, 0, 22, 30);
    g.fillStyle(0x8f6a48).fillRect(2, 2, 18, 28);
    g.fillStyle(0xd8b04a).fillCircle(16, 16, 1.6);
  });
  gen(scene, 'door-open', 22, 30, (g) => {
    g.fillStyle(0x6b4a33).fillRect(0, 0, 22, 30);
    g.fillStyle(0x2b241e).fillRect(2, 2, 18, 28);
    g.fillStyle(0x8f6a48).fillRect(2, 2, 4, 28);
  });

  // Portal: stone ring (base) and swirl (rotated)
  gen(scene, 'portal-ring', 56, 40, (g) => {
    g.fillStyle(0x000000, 0.2).fillEllipse(28, 26, 54, 24);
    g.fillStyle(0x8e8a86).fillEllipse(28, 20, 54, 32);
    g.fillStyle(0xb2ada7).fillEllipse(28, 18, 50, 28);
    g.fillStyle(0x45434a).fillEllipse(28, 19, 38, 20);
  });
  circleTex(scene, 'portal-swirl', 64, (ctx, s) => {
    ctx.translate(s / 2, s / 2);
    for (let i = 0; i < 5; i++) {
      ctx.rotate((Math.PI * 2) / 5);
      const grd = ctx.createLinearGradient(0, 0, s / 2, 0);
      grd.addColorStop(0, 'rgba(255,255,255,0.95)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grd;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(s / 8, 0, s / 3, Math.PI * 0.9, Math.PI * 1.9);
      ctx.stroke();
    }
    const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, s / 2);
    grd.addColorStop(0, 'rgba(255,255,255,0.8)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(0, 0, s / 2, 0, Math.PI * 2);
    ctx.fill();
  });
  gen(scene, 'lock', 14, 16, (g) => {
    g.lineStyle(2.5, 0xd8d0c0).strokeCircle(7, 6, 4);
    g.fillStyle(0xd8b04a).fillRoundedRect(1, 6, 12, 9, 2);
    g.fillStyle(0x5a4a2a).fillCircle(7, 10, 1.5);
  });
}
