import { PHOTOS } from '../config/photos';
import { LETTERS } from '../config/objects';
import { Overlay } from '../ui/Overlay';
import { InventoryManager } from './InventoryManager';
import { Sfx } from './Sfx';

// every photo can be re-read from the bag like a letter
for (const list of Object.values(PHOTOS)) {
  for (const p of list) LETTERS[p.id] = { title: p.title, text: '', style: 'photo', image: p.file, caption: p.caption };
}

/** Show the real photos for a moment (if any), one after another, and keep them in the bag. */
export async function showPhotos(key: string): Promise<void> {
  const list = PHOTOS[key];
  if (!list) return;
  for (const p of list) {
    InventoryManager.addLetter(p.id);
    Sfx.twinkle(1.4);
    await Overlay.reader(LETTERS[p.id]);
  }
}
