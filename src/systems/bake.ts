import Phaser from 'phaser';

/**
 * Render static Graphics layers once into a single texture, so big maps cost one quad per frame
 * instead of re-tessellating thousands of shapes. The graphics are destroyed afterwards.
 */
export function bakeLayers(scene: Phaser.Scene, layers: Phaser.GameObjects.Graphics[], width: number, height: number, depth: number): Phaser.GameObjects.RenderTexture {
  const rt = scene.add.renderTexture(0, 0, Math.ceil(width), Math.ceil(height)).setOrigin(0, 0).setDepth(depth);
  for (const g of layers) rt.draw(g);
  layers.forEach((g) => g.destroy());
  return rt;
}
