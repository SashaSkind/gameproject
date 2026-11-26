import Phaser from 'phaser';

/** Makes trees in front of a character see-through, so she never disappears behind a canopy. */
export class TreeFader {
  private trees: Phaser.GameObjects.Image[] = [];

  add(img: Phaser.GameObjects.Image): Phaser.GameObjects.Image {
    this.trees.push(img);
    return img;
  }

  update(targets: Array<{ x: number; y: number }>): void {
    for (const t of this.trees) {
      const w = t.displayWidth * 0.45;
      const top = t.y - t.displayHeight * 0.95;
      let cover = false;
      for (const p of targets) {
        if (p.y < t.y && p.y > top - 4 && Math.abs(p.x - t.x) < w) {
          cover = true;
          break;
        }
      }
      const want = cover ? 0.35 : 1;
      if (t.alpha !== want) t.setAlpha(Phaser.Math.Linear(t.alpha, want, 0.2));
      if (Math.abs(t.alpha - want) < 0.02) t.setAlpha(want);
    }
  }
}
