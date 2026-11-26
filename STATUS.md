# Elsie's Hunt: status

Play date: morning of **2026-11-26**. Repo: github.com/SashaSkind/gameproject (`main`). **Live: https://gameproj.vercel.app** (envelope cards: /print-envelopes.html).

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
- **Sacramento River**: river house laid out like the real one (slough to the north, covered slip on the floating dock, ramp, rounded deck, long house, street with palms). The dock jump, the wakesurf mini-game, burgers.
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

### Boise, Montenegro, Florida
- **Boise FaceTime** now matches what happened: he calls Elsie from next to his brother; Elsie answers with Buster and an AI voice; his brother asks how Buster learned to talk and "Buster" says he was struck by lightning. His brother's question is narration, not a made-up quote.
- **Montenegro (Bobotov Kuk)**, new: Paw Patrol joke the night before; 5:30 am at the parking lot with the black and tan shepherd mix waiting (one floppy ear, no name); he leads the way, chases off goats and hops across the rope section while you climb rope by rope; fog at the top, a sticker on the summit box (keepsake), the fog opens onto a sea of clouds; about halfway down he leaves with another group.
- **Florida (Everglades)**, new: the gate man waves you in right before closing; a closing-time countdown; eyes and tails are partial finds, herons and turtles are decoys; one whole alligator (keepsake), then back to the gate.
- In `content.ts`, each chapter's comment separates CONFIRMED facts from GAME-WRITTEN parts.

### Chapter order and sky
- Chapters in date order: UCSC (Sep 2023), Pogonip (Oct 2023), Sacramento River, Oregon (Aug 2024), Boise, Yosemite (Aug 2025), Sugar Bowl (Dec 2025), Montenegro (July 31), Florida. The lawn portals read left to right, top row then bottom, with dates under the names where confirmed.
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

### From you
- [ ] The real **envelope codes** (placeholders now: WOOF, STARS, CREEK). After that, reprint the envelopes.
- [ ] **Riddle 2**, the **halfway clue**, and the **final letter** text (still PLACEHOLDER).
- [ ] The **companion's name** (shows as "Him" now).
- [ ] **Letters, notes and photos** for the explore objects (`src/config/objects.ts`, 20 placeholders).
- [ ] Optional: your own lines for the dogs, family and each bonus chapter (`src/config/content.ts`, 19 placeholders).
- [ ] Decide whether the GitHub repo should be **private**: the codes and the letter are readable in the source.

### Before she plays
- [x] **Deployed to Vercel**: https://gameproj.vercel.app. Redeploy after changes with `npx vercel deploy --prod` (or connect the GitHub repo in Vercel so every push deploys).
- [ ] After your test run: set `qaSkip: false` in `src/config/content.ts` (hides the QA skip button) and redeploy.
- [ ] Play it through once on the device she'll use.
- [ ] Hide envelopes 1 to 3 in the real places.

### Nice to have
- [ ] Florida: a short manatee kayak scene (same trip also had a concert, Miami Beach and the beach in Nokomis).
- [ ] Pogonip redrawn in the pixel style (it still uses the older look).
- [ ] A path from the shed down the slope.
