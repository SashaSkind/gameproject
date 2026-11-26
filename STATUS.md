# Elsie's Hunt: status

Play date: morning of **2026-11-26**. Repo: github.com/SashaSkind/gameproject (`main`). **Live: https://elsies-hunt.vercel.app** (envelope cards: /print-envelopes.html).

## Done

### Main story
- **Backyard hub**: cozy pixel yard drawn to the real layout, with the house wing on the west, the bridge across the pool's west end, the patio, driveway, low wall and gate. Stone-shrine portals lead to each chapter.
- **Envelope 1**: Marchello's collar. Talk to him first, then use code 1 at the Pogonip portal.
- **Pogonip night walk**: real OpenStreetMap trails and meadow, walking arm in arm in the dark with eyes in the trees, footsteps and heartbeat. You lie on the hay to look up.
- **Constellation puzzle**: real star catalog, the Milky Way, a hint button and "draw the rest" if she's stuck. The sky is the confirmed night, Oct 12, 2023: no moon all evening, pitch dark, no comet.
- **Envelope 2**: riddle card, then code 2 at the gate south of the pool.
- **Creek finale**: timber terraces with steps down to the fence by Moraga Creek. The halfway clue unlocks code 3, then the final letter with the dogs and confetti.
- **Codes**: the hidden code skip (Ctrl+Shift+K, or 5 taps on the code-screen title), `?code=` QR links, printable envelope cards (`print-envelopes.html`), a `?reset` link, progress saved in the browser.

### Bonus chapters (open after the finale)
- **UCSC move-in week**: decorate the room, the knock on the door, the hiking boots.
- **Delta**: river house laid out like the real one (slough to the north, covered slip on the floating dock, ramp, rounded deck, long house, street with palms). The dock jump, the wakesurf mini-game, burgers.
- **Sugar Bowl**: ski down, wait when he's stuck in the powder, the tree-run scream.
- **Yosemite**: the "hey bear" night at Upper Pines and the Half Dome cables climb.
- **Boise**: the talking-Buster FaceTime prank, the blue Kia drive, the paper-target range, burgers.
- **Oregon**: road trip on a real state map with photo pins.
- Each chapter gives a keepsake, listed in the menu and bag.

### Things to explore
- Inspect, lift, search, dig, keys, doors, chests, a lock box (code 1012), a mailbox, a lever, a crate to push onto a plate, notes, photos, golden stars, the bag. Each opens full screen with an Exit button.

### Dogs
- **Fetch**: hold E to throw (longer = further). Sonny and June race for it: June is a bit faster, but Sonny wins if he's clearly closer.
- **Treats and tricks**: treat box. Each dog begs its own way and does its own tricks (Marchello: sit, spin, high five, low five; June and Sonny: sit, down, paw; Nola: sit).
- **Reunions**: after you've been away, each dog greets you differently.
- **Play**: Sonny and June chase each other over the bridge, Nola sometimes joins, Marchello snaps.
- **Poop and baths**: poop to clean up. A dog with a dirty bottom gets carried to the garage sink and washed.
- **Buster (Boise)**: his bed and toys, scratching at the door, belly rubs.

### Look and feel
- Pixel characters (Elsie from her photo) and dogs with 4-frame walk cycles and head bob.
- Pixel UI, music box, sound effects, mute toggle, loading screen, title screen, objective tracker, phone layout with a joystick.

### Oregon, rebuilt
- The truck can't drive off the map into Washington anymore (it stops at the Columbia, slides along coasts, and hops back on the road if it ever gets stuck).
- The real route in day order, 21 stops; only the next stop shows, the route line draws as you go. A small adventure at every stop (skippable, with "Show me" on find steps). Tunnel Falls is its own special stop ("their first really big hike"). Smith Rock: up, down, heavy rain, the rattlesnake rattles and slithers off, back. After Santa Rosa: a hurried drive home for March's birthday.

### More this morning
- Wake surf: stay in the pocket (the wave pushes you back, hold W / up to pump), spray, a pocket meter.
- Yosemite: the ranger's truck rolls by with the bear in the back (counter ticks to 1); after the warning, something rustles in the trees while flashlights sweep.
- Florida: after the Everglades, a short paddle with manatees (the confirmed kayaking with manatees).
- Boise: Buster's red-and-black Santa chicken toy, a fireplace.

### Real photos
- Florida, Yosemite and Sugar Bowl now have photos too (18 more): the alligator and the selfie in the Everglades, Elsie in the yellow kayak with the manatees, then Miami Beach, Wynwood and The Weeknd; the Mist Trail, the cables, the summit, the bear hats (the payoff for the bear joke), Tunnel View, Taft Point, Clouds Rest and Tenaya Lake; the chairlift selfie at Sugar Bowl. Florida and Yosemite end with a photo wall.
- 49 trip photos (Oregon, Boise, Montenegro) show as photo cards right after the moment they belong to (e.g. the rattlesnake photo after the Smith Rock adventure, the mountain dog after meeting him, the summit after the fog parts), and stay in the bag to look at again.
- Copies only, about 1100 px, every bit of metadata stripped (no GPS). The originals stay in ~/Downloads/photos and are never committed. List and captions: `src/config/photos.ts`.
- If the GitHub repo is public, these photos become public when you push. The game site is public too.

### Star shop
- Golden stars now buy things. Tap the star counter (top right, next to Bag): 1 star = a hint for the game you're in (in stargazing it draws a whole constellation; in the yard the camera shows what to do next; elsewhere a tip), 2 stars = a hint from Sasha about the next real envelope, 1 star = treats for the dogs (yard), 3 stars = skip the current challenge (inside chapters).
- Stars come from the hidden golden stars in the yard and +1 for every chapter won.

### Boise, Montenegro, Florida
- **Boise FaceTime** now matches what happened: he calls Elsie from next to his brother; Elsie answers with Buster and an AI voice; his brother asks how Buster learned to talk and "Buster" says he was struck by lightning. His brother's question is narration, not a made-up quote.
- **Montenegro (Bobotov Kuk)**, new: Paw Patrol joke the night before; 5:30 am at the parking lot with the black and tan shepherd mix waiting (one floppy ear, no name); he leads the way, chases off goats and hops across the rope section while you climb rope by rope; fog at the top, a sticker on the summit box (keepsake), the fog opens onto a sea of clouds; about halfway down he leaves with another group.
- **Florida (Everglades)**, new: the gate man waves you in right before closing; a closing-time countdown; eyes and tails are partial finds, herons and turtles are decoys; one whole alligator (keepsake), then back to the gate.
- In `content.ts`, each chapter's comment separates CONFIRMED facts from GAME-WRITTEN parts.

### Chapter order and sky
- Chapters in date order: UCSC (Sep 2023), Pogonip (Oct 2023), Delta, Oregon (Aug 2024), Boise, Yosemite (Aug 2025), Sugar Bowl (Dec 2025), Montenegro (July 31), Florida. The lawn portals read left to right, top row then bottom, with dates under the names where confirmed.
- Pogonip sky: Oct 12, 2023 only. The 2024 option (moon, comet) is removed.

### Earlier round
- Answer choices labeled **A / B / C**: click them, press the letter (or 1/2/3), or use the arrow keys + Enter. Buster's FaceTime call uses them too.
- **Go back a line** in dialogues: the "◀ back" button, or Q / ← / Backspace. A line counter (1 / 4) shows where you are.
- **TEMP QA skip** (yellow button top right, or the ` key): closes whatever is on screen, or does the next task. From the yard it walks the main story forward, then enters each bonus chapter in turn. Tested end to end through every chapter. Turn off with `qaSkip: false` in `src/config/content.ts`.
- **Garage** on the east end of the house: side door from the patio, big door open onto the driveway. The roof fades away while you're inside. The dog-wash sink, shelves, workbench, chest freezer, bikes and the lever are in there.
- **Sonny and June "lag" fixed**: they were running into the umbrella pole and the pool edge and pushing against it for about half a second (the frame rate was fine). Dogs now sidestep around obstacles.
- **Toys**: picking up and throwing are separate presses. Tap E to pick up, carry it anywhere, then hold E to throw; Q puts it down. Same for Buster's toys.
- Fixed the pixel font drawing "fi" wrong ("High five" showed as "High Ave").

## Still needed

### From you: placeholders to fill (all in `src/config/content.ts` unless noted)

**Must fill before she plays** (otherwise she sees the word PLACEHOLDER):

| What | Where (key) | Now |
| --- | --- | --- |
| 1. Envelope on the real Marchello's collar (he sits and tilts his head toward his collar) → opens **UCSC** | `hunt[0]` | `WOOF` |
| 2. After UCSC, Nola jumps on a sunbed and breaks it ("Fix it!" → the workbench). Hint on the REAL workbench; answer `10/12/2023` in date boxes → opens **Pogonip** | `hunt[1]` | `10122023` |
| 3. After Pogonip, the dogs pile all their toys in one spot. Hint in the REAL dog toy box; answer `TUNNEL FALLS` → opens **Oregon** | `hunt[2]` | `TUNNELFALLS` |
| 4. After Oregon, Sonny and June race across the bridge. Note on the REAL pool bridge; answer `ATV` → opens **Delta** | `hunt[3]` | `ATV` |
| 5. After the River, the treat box glows. Note under the REAL treat box ("Make fluffy friend happy") → give treats to March and Nola → opens **Boise** | `hunt[4]` | (no code) |
| 6. After Boise, Marchello's sweater is dirty: take it off, wash it in the garage washing machine (it gets dirty again every minute). Note under the REAL washing machine; answer `TARA` → opens **Montenegro** | `hunt[5]` | `TARA` |
| 7. After Montenegro, Marchello naps on the lounger closest to the house (more dogs pile on every 40 s). Note under the REAL sun lounger; answer `MANATEE` → opens **Florida** | `hunt[6]` | `MANATEE` |
| 8. After Florida, Sonny, June and Nola come back with dirty bottoms; wash them at the garage sink and the sink glows. Note in the REAL sink; answer `PINES` → opens **Yosemite** | `hunt[7]` | `PINES` |
| 9. After Yosemite, little papers keep falling out of Elsie's pockets. Note in her REAL pockets; answer `CHRISTMAS TREE` → opens **Sugar Bowl** | `hunt[8]` | `CHRISTMASTREE` |
| 10. After Sugar Bowl, the gate itself asks for the anniversary (no note) → opens the gate down to the creek | `hunt[9]` | `1014` |
| 11. Halfway down the steps, Marchello asks "Who is the best boy in the world?" (no note) | `codes.code3` | `MARCH` (MARCHELLO also works) |
| The final letter | `finale.finalTitle`, `finale.finalMessage` | **Done:** "Happy birthday, Elsie" and a heart (the real letter is given in person) |
| "A hint from Sasha" for each envelope (bought for 2 stars in the star shop) | `hunt[1..9].sashaHint`, `finale.sashaHint` | placeholders (envelope 1's is filled) |

Fewer envelopes? Set a step's `code: ''` and that portal just appears when the previous chapter is won (no clue, no envelope).
After changing codes, print the cards again: https://elsies-hunt.vercel.app/print-envelopes.html (one card per code).

**Nice to fill** (fine as is if there's no time):
- **Done:** his name in the game is Sasha (`companionName`).
- Dog voice lines: `dogs`, `marchello`, `dogHints`; treat lines in `src/config/objects.ts` (`DOG_TREAT_LINES`).
- Game-written chapter lines you may want to reword (UCSC chat, Pogonip chatter, River, Boise/Buster, Yosemite, Sugar Bowl, Montenegro, Florida): each chapter's section, with confirmed facts listed in the comment above it.
- Yard notes are filled with neutral game text now (the three you asked for: "March is a good boy.", "You stink!", "Give March treats!"); edit `LETTERS` in `src/config/objects.ts` if you like.

**Decide:** keep the GitHub repo private? The codes and the letter are readable in the source. (The brief .md is kept out of git.)

### Before she plays
- [x] **Deployed to Vercel**: https://elsies-hunt.vercel.app. Redeploy after changes with `npx vercel deploy --prod` (or connect the GitHub repo in Vercel so every push deploys).
- [x] QA skip button turned off (`qaSkip: false`). The hidden menu override still works.
- [ ] Play it through once on the device she'll use.
- [ ] Hide every envelope in the real places (envelope 1 on Marchello's collar), plus the present by the creek fence.
- [ ] If something breaks during the hunt: Menu → tap "Paused" 5 times (or Ctrl+Shift+K) → "Skip ahead one step" or "Back to the yard".

### Nice to have
- [ ] Florida: a short manatee kayak scene (same trip also had a concert, Miami Beach and the beach in Nokomis).
- [ ] Pogonip redrawn in the pixel style (it still uses the older look).
- [ ] A path from the shed down the slope.
