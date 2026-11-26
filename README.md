# Elsie's Hunt

A small browser adventure that runs alongside a real scavenger hunt in the backyard.
Phaser 3 + TypeScript + Vite. No backend; progress is saved in the browser (localStorage).

## Run it

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Change the content

Everything Elsie reads lives in [`src/config/content.ts`](src/config/content.ts):

| What | Where in `content.ts` |
| --- | --- |
| The hunt: every envelope's clue and code, in order | `hunt` (case, spaces and dashes are ignored) |
| Hint for the last envelope (halfway down the steps) and its code | `finale.halfway.text`, `codes.code3` |
| The final letter at the fence | `finale.finalTitle`, `finale.finalMessage` (one line at a time) |
| Companion's name | `companionName` |
| Dog lines | `dogs`, `marchello`, `dogHints` |
| Chapter list and dates | `chapters` |
| Sky date (confirmed Oct 12, 2023) | `sky.night` |
| Star shop (items, costs, per-game tips) | `starShop`; Sasha's hints: `hunt[].sashaHint`, `finale.sashaHint` |
| TEMP QA skip button | `qaSkip` (set to `false` before she plays) |

Anything marked `PLACEHOLDER` still needs real text. STATUS.md has the full list.

## Story flow

The yard starts with no portals. Each chapter's portal appears only when its code goes in at the **clue stone** on the
patio, in date order (UCSC, Pogonip, Oregon, Sacramento River, Boise, Montenegro, Florida, Yosemite, Sugar Bowl):

1. Talk to Marchello → envelope 1 on the real Marchello's collar → its code at the clue stone → the UCSC portal rises.
2. Win the chapter → back in the yard a hint note appears by the clue stone → it says where the next real envelope
   is → find it, enter its code → the next portal rises. Repeat.
3. The last code (`hunt`, step `gate`) opens the gate south of the pool.
4. Down the steps in the dark; the dogs' eyes glow and they join one by one. Halfway: the last envelope (`codes.code3`).
5. At the bottom: the fence, the dogs sit, an envelope drops in, opens, and the letter unfolds. Then: go to the real fence.

A step with `code: ''` has no envelope: its portal appears on its own once the previous chapter is won.
The envelope cards (one per code) print from `print-envelopes.html`.

**If something breaks:** Menu → tap "Paused" 5 times (or press Ctrl+Shift+K anywhere) → "Skip ahead one step" or
"Back to the yard". The hidden code skip on code screens still works too.

## Things to find (add your content here)

[`src/config/objects.ts`](src/config/objects.ts) lists every object in the world and what it does. Walk up to one and
press E (the prompt says what will happen). Kinds: `read` (signs, plaques), `photo`, `pickup` (keys, notes, treats,
golden stars), `lift` (rocks, flower pots, door mats: something can be hidden under them), `search` (leaf piles), `dig`
(needs the shovel), `chest` (may need a key), `lockbox` (combination lock), `mailbox`, `door` (needs a key), `lever`,
`crate` + `plate` (push the crate onto the plate). `hiddenUnder` chains them: rock → note, flower pot → key → shed door
→ shovel → dig spot → bottle, lock box → golden key → chest. Letters and notes live in `LETTERS` and open full screen;
everything found is kept in the Bag (press I or the Bag button). Golden stars count up, and finding all of them opens
`letter-stars`. Giving a dog the treat plays its line from `DOG_TREAT_LINES`.

## The dogs

In the yard (`src/systems/YardDogs.ts`):

- **Fetch:** pick up a ball, the rope toy or the squeaky duck (tap E), carry it wherever you like, then hold E to wind up
  (a power bar fills; longer = further) and release to throw the way you face. Q puts it down. Sonny and June race for it if they see it. June is a little faster, so from the
  same distance she wins about 3 times in 4; if Sonny is clearly closer he wins about 9 times in 10. The winner brings it back.
- **Treats:** grab some from the treat box by the back door. Dogs close enough smell them: June sits politely next to you,
  Sonny and Marchello jump on you, Nola whines and scratches the ground. Press E on a dog to ask for a trick
  (Marchello: sit, spin, high five, low five; June and Sonny: sit, down, paw; Nola: sit). Five treats per handful.
- **Reunions:** away from the dogs for a while (or back from another chapter)? Walk up to them: Sonny jumps all over you,
  June a bit less, Marchello hangs around, Nola grabs a toy and sits with it.
- **Play:** Sonny and June chase and play-fight around the pool and over the wooden bridge; Nola sometimes joins.
  Anyone who runs into Marchello gets snapped at, and Sonny sometimes tries to make him play anyway.
- **Poop:** now and then a dog poops on the lawn; press E to clean it up. About one time in three the dog gets a dirty
  bottom (stink lines): pick them up (E), carry them to the sink in the garage, and wash them. The garage is on the east
  end of the house: side door from the patio, big door open onto the driveway. Its roof fades away while you're inside.
- Dogs steer around the pool, umbrellas and furniture instead of pushing into them.

Buster (Boise): he has a bed and two toys he guards. Take one and he chases you and steals it back if you stand still;
throw it and he fetches it back to his bed. Every so often he scratches at the door to go out (E to let him out), and
if you stand still next to him he may flop over for belly rubs.

## Art

The cozy pixel style is generated by scripts in `design/pixel/` (characters and dogs: `sprites.py`; objects:
`objects.py`; the yard to the game's exact layout: `yard_world.py`). Output goes to `public/assets/`.

## Envelope cards

Open `/print-envelopes.html` (locally: http://localhost:5173/print-envelopes.html) to print one card per envelope.
The codes come from `content.ts`. Each card also has an optional QR code that opens the game with `?code=...`;
the game applies it when the story reaches that step. Progress is saved per device, so the QR only helps
if she plays on the phone she scans with.

## Bonus chapters

In date order (the lawn portals read left to right, top row then bottom, with dates where confirmed). They all unlock after the finale. Set the matching `bonus.*` entry in `content.ts` to `'open'` to play them any time, or `'soon'` to hide them.

- **UCSC (move-in week):** decorate her dorm room, answer the knock, get the hiking boots.
- **Sacramento River:** golden hour at the river house on Georgiana Slough. He jumps off the dock, then wake surfing
  behind the Malibu (everyone falls at least once), then burgers on the deck with Nola and Marchello begging.
- **Sugar Bowl:** Elsie the expert skis down (tissue box on her status bar: she was sick), he keeps getting stuck in powder
  so she stops and waits, Arkhip cruises along, and the tree run at the bottom gets a scream.
- **Boise:** Buster the French Bulldog narrates. He FaceTimes Elsie from next to his brother; Elsie has an AI talk as
  Buster, and when his brother asks how Buster learned to talk, "Buster" says he was struck by lightning (flash and
  thunder). Then a drive in the blue Kia Seltos, paper-target practice, burgers.
  Buster's coat color is a guess: change `boise.busterCoat` if needed.
- **Yosemite:** night at Upper Pines (bear counter: 1, technically), a ranger's bear warning and the whole campground
  shouting "hey bear", then the Half Dome cables: alternate hands, rest on the boards, don't look down.
- **Sugar Bowl:** Elsie the expert skis down (tissue box on her status bar: she was sick), he keeps getting stuck in powder
  so she stops and waits, Arkhip cruises along, and the tree run at the bottom gets a scream.
- **Montenegro (Bobotov Kuk):** the Paw Patrol joke the night before, then 5:30 am at the parking lot where a black and
  tan shepherd mix with one floppy ear is waiting. He leads the way up (running ahead and coming back), chases off
  mountain goats, and hops across the rope section while you climb it rope by rope. Fog at the top; add a sticker to
  the summit box and the fog opens onto a sea of clouds. About halfway down he goes off with another group.
- **Florida (the Everglades):** the man at the gate lets you in right before closing. Hurry up the asphalt path with
  swamp on one side and river on the other: eyes and tails are partial finds, herons and turtles are decoys, and the
  goal is one whole alligator. Then back to the gate. (A manatee kayak scene could come later.)

Confirmed facts and game-written parts are listed separately in the comments above each chapter in `content.ts`.

## If something goes wrong

- **Lost envelope:** on any code screen press **Ctrl + Shift + K** (laptop) or tap the card title **5 times** quickly (phone).
- **Start over:** Menu → Restart game, or open the link with `?reset` at the end.
- **Controls:** WASD / arrow keys to walk, E to talk and use things, Esc for the menu. Phones get a joystick and an E button.
  In dialogue, Q / ← / Backspace (or "◀ back") goes back a line. Answer choices are lettered: click, or press A / B / C
  (or 1 / 2 / 3, or arrows + Enter).
- **QA skip (testing only):** the yellow "QA skip" button (or the ` key) closes whatever is on screen, or does the next
  step of the current chapter: from the yard it walks the main story forward, then enters each bonus chapter in turn.
  Turn it off with `qaSkip: false` in `src/config/content.ts` before Elsie plays.

## Real places and the sky

The Pogonip walk is built from OpenStreetMap data (route, trails, campus buildings, meadow, streams):
Cowell → east → north up the Rincon Trail toward Merrill → Spring Box / Spring Trail down through the forest →
Brayshaw and Prairie Trail → Pogonip Meadow near the Clubhouse. See `tools/` for the generators.

The meadow scene computes real star positions from a Hipparcos-based catalog
(`src/data/stars.ts`, generated from d3-celestial's `stars.6.json`) for the Pogonip meadow at 8:30 pm on Oct 12, 2023
(confirmed). The moon (4% waning crescent) is below the horizon all evening, so the sky is pitch dark, with no comet.

## Deploy

Import the GitHub repo in Vercel. It detects Vite automatically (build `npm run build`, output `dist`).
