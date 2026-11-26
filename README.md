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
| The three envelope codes | `codes` (case, spaces and dashes are ignored) |
| Riddle pointing to envelope 2 | `riddle2.text` |
| Hint pointing to envelope 3 | `finale.halfway.text` |
| Final message at the fence | `finale.finalMessage` |
| Companion's name | `companionName` |
| Dog lines | `dogs`, `marchello` |
| Sky date (2023 or 2024) | `sky.active` |

Anything marked `PLACEHOLDER` still needs real text.

## Story flow

1. Backyard: talk to Marchello → envelope 1 on the real Marchello's collar.
2. Code 1 at the Pogonip portal (patio) → night walk → meadow → constellation puzzle → walk back.
3. Riddle → envelope 2 in the yard. Code 2 at the gate south of the pool.
4. Down the steps in the dark; the dogs' eyes glow and they join one by one.
5. Halfway: envelope 3, code 3. At the bottom: the fence, final message, go to the real fence.

## Envelope cards

Open `/print-envelopes.html` (locally: http://localhost:5173/print-envelopes.html) to print one card per envelope.
The codes come from `content.ts`. Each card also has an optional QR code that opens the game with `?code=...`;
the game applies it when the story reaches that step. Progress is saved per device, so the QR only helps
if she plays on the phone she scans with.

## Bonus chapters

Both unlock after the finale. Set the matching `bonus.*` entry in `content.ts` to `'open'` to play them any time, or `'soon'` to hide them.

- **UCSC (move-in week):** decorate her dorm room, answer the knock, get the hiking boots.
- **Sacramento River:** golden hour at the river house on Georgiana Slough. He jumps off the dock, then wake surfing
  behind the Malibu (everyone falls at least once), then burgers on the deck with Nola and Marchello begging.
- **Sugar Bowl:** Elsie the expert skis down (tissue box on her status bar: she was sick), he keeps getting stuck in powder
  so she stops and waits, Arkhip cruises along, and the tree run at the bottom gets a scream.
- **Yosemite:** night at Upper Pines (bear counter: 1, technically), a ranger's bear warning and the whole campground
  shouting "hey bear", then the Half Dome cables: alternate hands, rest on the boards, don't look down.
- **Boise:** Buster the French Bulldog narrates; a FaceTime with his brother where Buster "talks" (struck by
  lightning, with a flash and thunder), a drive in the blue Kia Seltos, paper-target practice, burgers.
  Buster's coat color is a guess: change `boise.busterCoat` if needed.
- **Oregon:** drive the F-150 with the camper around a real map (state outlines from us-atlas) and stop at every photo
  pin: the coast, Portland (Swedish breakfast), Multnomah Falls, Silver Falls, Smith Rock (rattlesnake), Crater Lake,
  the southern coast, the redwoods, the Lake Shasta bridge, near Santa Rosa. Pins can be visited in any order until
  the real route comes from the photos.

## If something goes wrong

- **Lost envelope:** on any code screen press **Ctrl + Shift + K** (laptop) or tap the card title **5 times** quickly (phone).
- **Start over:** Menu → Restart game, or open the link with `?reset` at the end.
- **Controls:** WASD / arrow keys to walk, E to talk and use things, Esc for the menu. Phones get a joystick and an E button.

## Real places and the sky

The Pogonip walk is built from OpenStreetMap data (route, trails, campus buildings, meadow, streams):
Cowell → east → north up the Rincon Trail toward Merrill → Spring Box / Spring Trail down through the forest →
Brayshaw and Prairie Trail → Pogonip Meadow near the Clubhouse. See `tools/` for the generators.

The meadow scene computes real star positions from a Hipparcos-based catalog
(`src/data/stars.ts`, generated from d3-celestial's `stars.6.json`) for the Pogonip meadow at 8:30 pm on the configured date.
For 2023 there is no moon (4% waning crescent, below the horizon). The 2024 option adds the moon and Comet Tsuchinshan-ATLAS (approximate position).

## Deploy

Import the GitHub repo in Vercel. It detects Vite automatically (build `npm run build`, output `dist`).
