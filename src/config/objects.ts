/**
 * Things to find around the world. Everything here is data: add, move or rewrite freely.
 *
 * Kinds of objects (what pressing E does):
 *  - read     a sign, plaque or note you read in place (opens the full-screen reader)
 *  - photo    a photo you look at full screen (caption + a frame for a real photo later)
 *  - pickup   an item you take: adds `gives` to the bag, and opens `letter` if it has one
 *  - lift     a rock, flower pot or door mat you lift; whatever is hidden under it appears
 *  - search   a leaf pile or bush you rummage through; hidden things appear
 *  - dig      a patch of loose dirt; needs the `requires` item (a shovel)
 *  - chest    a treasure chest; may need a key (`requires`); gives items and/or a letter
 *  - lockbox  a combination lock (`code`, digits); opens to items and/or a letter
 *  - mailbox  open it to find a letter
 *  - door     a locked door; needs a key; opening it reveals what's inside
 *  - lever    pull it; whatever is hidden behind it appears
 *  - crate    a heavy crate you push by walking into it (it moves one step at a time)
 *  - plate    a pressure plate; push a crate onto it to reveal what's hidden under it
 *
 * `hiddenUnder`: the object only appears once that other object is done (lifted, opened, dug...).
 * `x`,`y` are world positions. In scenes with generated maps use `at` (a named anchor) plus an offset.
 * Text marked PLACEHOLDER is waiting for real content.
 */

export interface ItemDef {
  name: string;
  /** Sprite name in public/assets/obj (without .png). */
  icon: string;
  text: string;
  /** Collectibles stack and show a counter. */
  collectible?: boolean;
}

export const ITEMS: Record<string, ItemDef> = {
  'key-silver': { name: 'Silver key', icon: 'key-silver', text: 'A small silver key. PLACEHOLDER: what it opens.' },
  'key-gold': { name: 'Golden key', icon: 'key', text: 'A golden key with a heart-shaped bow. PLACEHOLDER.' },
  shovel: { name: 'Little shovel', icon: 'shovel', text: 'Good for digging up loose dirt.' },
  treat: { name: 'Dog treat', icon: 'treat', text: 'One of the dogs would love this.' },
  star: { name: 'Golden star', icon: 'star', text: 'A tiny golden star. Find them all!', collectible: true },
};

export interface LetterDef {
  title: string;
  text: string;
  /** note = lined paper, letter = stationery, photo = polaroid frame. */
  style?: 'note' | 'letter' | 'photo';
  /** For photos: a path to an image in public/ (optional), and a caption. */
  image?: string;
  caption?: string;
}

export const LETTERS: Record<string, LetterDef> = {
  'note-rock': { title: 'A note under a rock', text: 'PLACEHOLDER: write something here.', style: 'note' },
  'note-mat': { title: 'Under the door mat', text: 'PLACEHOLDER: a little message by the back door.', style: 'note' },
  'sign-code': { title: 'A garden sign', text: 'PLACEHOLDER: a hint for the lock box code (now 1012).', style: 'note' },
  'letter-mailbox': { title: 'You have mail', text: 'PLACEHOLDER: a letter in the mailbox.', style: 'letter' },
  'letter-chest': { title: 'In the treasure chest', text: 'PLACEHOLDER: what she finds in the chest.', style: 'letter' },
  'letter-lockbox': { title: 'Inside the lock box', text: 'PLACEHOLDER: a note next to the golden key.', style: 'note' },
  'letter-bottle': { title: 'A message in a bottle', text: 'PLACEHOLDER: the message in the bottle.', style: 'letter' },
  'photo-lever': { title: 'A photo', text: '', style: 'photo', caption: 'PLACEHOLDER: caption for a real photo.' },
  'letter-stars': { title: 'All the stars!', text: 'PLACEHOLDER: a reward for finding every golden star.', style: 'letter' },
  'plaque-pogonip': { title: 'A small plaque', text: 'PLACEHOLDER: something about this walk.', style: 'note' },
  'note-meadow': { title: 'Under a rock in the meadow', text: 'PLACEHOLDER.', style: 'note' },
  'letter-creek': { title: 'By the creek', text: 'PLACEHOLDER: a bottle washed up by the fence.', style: 'letter' },
};

export type ObjKind = 'read' | 'photo' | 'pickup' | 'lift' | 'search' | 'dig' | 'chest' | 'lockbox' | 'mailbox' | 'door' | 'lever' | 'crate' | 'plate';

export interface ObjDef {
  id: string;
  scene: 'Backyard' | 'Pogonip' | 'CreekFinale';
  kind: ObjKind;
  x?: number;
  y?: number;
  /** Named anchor the scene provides (e.g. 'start', 'hay'), plus x/y as an offset. */
  at?: string;
  /** Sprite to draw (defaults per kind). */
  sprite?: string;
  /** Prompt text next to the E key (defaults per kind). */
  label?: string;
  letter?: string;
  gives?: string[];
  requires?: string;
  /** Use up the required item. */
  consume?: boolean;
  /** Lock box combination. */
  code?: string;
  hiddenUnder?: string;
  /** Text when it can't be used yet. */
  lockedText?: string;
}

/** Total golden stars to find; finding them all opens LETTERS['letter-stars']. */
export const STAR_LETTER = 'letter-stars';

export const OBJECTS: ObjDef[] = [
  // --- Backyard ---
  { id: 'rock-lawn', scene: 'Backyard', kind: 'lift', x: 226, y: 484, label: 'Lift the rock' },
  { id: 'note-rock', scene: 'Backyard', kind: 'pickup', x: 226, y: 486, sprite: 'note', hiddenUnder: 'rock-lawn', letter: 'note-rock', label: 'Read the note' },

  { id: 'mat-door', scene: 'Backyard', kind: 'lift', x: 557, y: 474, sprite: 'mat', label: 'Lift the door mat' },
  { id: 'star-mat', scene: 'Backyard', kind: 'pickup', x: 557, y: 476, sprite: 'star', hiddenUnder: 'mat-door', gives: ['star'], letter: 'note-mat' },

  { id: 'sign-code', scene: 'Backyard', kind: 'read', x: 420, y: 486, sprite: 'sign', letter: 'sign-code', label: 'Read the sign' },
  { id: 'lockbox', scene: 'Backyard', kind: 'lockbox', x: 470, y: 488, code: '1012', gives: ['key-gold'], letter: 'letter-lockbox', label: 'Try the lock box' },

  { id: 'pot-patio', scene: 'Backyard', kind: 'lift', x: 872, y: 312, sprite: 'pot', label: 'Lift the flower pot' },
  { id: 'key-silver', scene: 'Backyard', kind: 'pickup', x: 872, y: 316, sprite: 'key-silver', hiddenUnder: 'pot-patio', gives: ['key-silver'], label: 'Pick up the key' },

  { id: 'shed-door', scene: 'Backyard', kind: 'door', x: 870, y: 642, requires: 'key-silver', label: 'Open the shed', lockedText: 'The shed is locked. A small silver key would fit.' },
  { id: 'shovel', scene: 'Backyard', kind: 'pickup', x: 834, y: 640, sprite: 'shovel', hiddenUnder: 'shed-door', gives: ['shovel'], label: 'Take the shovel' },

  { id: 'dig-lawn', scene: 'Backyard', kind: 'dig', x: 520, y: 628, requires: 'shovel', label: 'Dig here', lockedText: 'The dirt here looks freshly turned. Something to dig with?' },
  { id: 'bottle', scene: 'Backyard', kind: 'pickup', x: 520, y: 628, sprite: 'bottle', hiddenUnder: 'dig-lawn', gives: ['star'], letter: 'letter-bottle', label: 'Open the bottle' },

  { id: 'chest-front', scene: 'Backyard', kind: 'chest', x: 160, y: 112, requires: 'key-gold', gives: ['star'], letter: 'letter-chest', label: 'Open the chest', lockedText: 'Locked tight. It needs a golden key.' },

  { id: 'mailbox', scene: 'Backyard', kind: 'mailbox', x: 440, y: 78, letter: 'letter-mailbox', label: 'Check the mailbox' },

  { id: 'leaves-front', scene: 'Backyard', kind: 'search', x: 320, y: 104, sprite: 'leaves', label: 'Search the leaf pile' },
  { id: 'star-leaves', scene: 'Backyard', kind: 'pickup', x: 320, y: 106, sprite: 'star', hiddenUnder: 'leaves-front', gives: ['star'] },

  { id: 'crate-front', scene: 'Backyard', kind: 'crate', x: 540, y: 96 },
  { id: 'plate-front', scene: 'Backyard', kind: 'plate', x: 604, y: 96, label: 'A stone plate. Something heavy could press it.' },
  { id: 'star-plate', scene: 'Backyard', kind: 'pickup', x: 604, y: 70, sprite: 'star', hiddenUnder: 'plate-front', gives: ['star'] },

  { id: 'lever-drive', scene: 'Backyard', kind: 'lever', x: 712, y: 282, label: 'Pull the lever' },
  { id: 'photo-lever', scene: 'Backyard', kind: 'photo', x: 750, y: 284, sprite: 'photo', hiddenUnder: 'lever-drive', letter: 'photo-lever', label: 'Look at the photo' },

  { id: 'treat-bowl', scene: 'Backyard', kind: 'pickup', x: 684, y: 462, sprite: 'treat', gives: ['treat'], label: 'Take the dog treat' },

  // --- Pogonip ---
  { id: 'plaque-pogonip', scene: 'Pogonip', kind: 'read', at: 'start', x: 34, y: -18, sprite: 'sign', letter: 'plaque-pogonip', label: 'Read the plaque' },
  { id: 'rock-meadow', scene: 'Pogonip', kind: 'lift', at: 'hay', x: 70, y: 40, label: 'Lift the rock' },
  { id: 'note-meadow', scene: 'Pogonip', kind: 'pickup', at: 'hay', x: 70, y: 42, sprite: 'note', hiddenUnder: 'rock-meadow', letter: 'note-meadow', label: 'Read the note' },

  // --- Down to the creek ---
  { id: 'bottle-creek', scene: 'CreekFinale', kind: 'pickup', x: 330, y: 974, sprite: 'bottle', gives: ['star'], letter: 'letter-creek', label: 'Pick up the bottle' },
];

/** Lines a dog says when given a treat (PLACEHOLDER). */
export const DOG_TREAT_LINES: Record<string, string> = {
  Marchello: '*Marchello takes the treat very politely.* PLACEHOLDER',
  Sonny: '*Sonny inhales the treat.* PLACEHOLDER',
  Nola: '*Nola carries the treat off to eat it in private.* PLACEHOLDER',
  June: '*June does a little spin, then takes it.* PLACEHOLDER',
};
