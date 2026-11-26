/**
 * ALL editable game content lives here: codes, riddles, dog lines, chapter list, sky settings.
 * Change this file to update the game without touching game code.
 *
 * Dialogue in this file is written for the game. It is not a quote of anything anyone actually said.
 */

export const CONTENT = {
  playerName: 'Elsie',
  /** What the companion character is called in the game. */
  companionName: 'Sasha',

  /**
   * THE HUNT, in order. Each step is one real envelope:
   *  - `clue` tells her where the envelope is hidden (shown in the yard after the previous chapter is won);
   *  - `code` is what's written inside; she enters it at the clue stone on the patio;
   *  - then the step's portal appears in the yard (the last step opens the gate down to the creek instead).
   * Step 1's envelope is on the real Marchello's collar. Set `code: ''` for a step with no envelope:
   * its portal then just appears when the previous chapter is won.
   * `sashaHint` is a bigger hint she can buy for 2 stars in the star shop.
   * `task` replaces the code with something to do in the game (e.g. give treats to certain dogs).
   * `hint` replaces the hint note with something in the yard (dogs napping on a lounger, dogs racing across the bridge).
   * `at: 'gate'` means the code goes in at the gate itself, not at the clue stone.
   * `letterBoxes` shows one box per letter on the code screen (so she knows how long the answer is);
   * `boxGroups` splits them, e.g. [2, 2, 4] for a date (with `boxSep`, default '/', between groups).
   * Matching ignores case, spaces and dashes. PLACEHOLDER codes and clues: write the real ones tonight.
   */
  hunt: [
    { id: 'ucsc', code: 'WOOF', clue: "Go check the REAL Marchello. Something is tied to his collar.", sashaHint: "It's on the real Marchello's collar. Go find the dog!" },
    // After UCSC: Nola jumps on a sunbed and breaks it: "fix it" sends her to the workbench. The hint is on the
    // REAL workbench in the garage; the answer is the first date, 10 12 2023.
    { id: 'pogonip', code: '10122023', clue: 'Nola broke a sunbed...', sashaHint: 'Look at the REAL workbench in the garage. The answer is a date.',
      hint: { kind: 'broken' }, letterBoxes: true, boxGroups: [2, 2, 4] },
    // After Pogonip: the dogs carry all their toys into one little pile. The hint is in the REAL dog toy box;
    // the answer is TUNNEL FALLS (their first really big hike, in Oregon).
    { id: 'oregon', code: 'TUNNELFALLS', clue: 'The dogs are piling all their toys up in one spot...', sashaHint: 'Look in the REAL dog toy box.',
      hint: { kind: 'toys' }, letterBoxes: true, boxGroups: [6, 5], boxSep: ' ' },
    // After Oregon: a note on the REAL pool bridge; the answer is ATV (the dune ride). The code screen shows three
    // letter boxes. The hint in the game: Sonny and June keep chasing each other across the bridge.
    { id: 'river', code: 'ATV', clue: 'Sonny and June keep racing across the bridge...', sashaHint: 'Look on the REAL pool bridge. The answer has three letters.',
      hint: { kind: 'bridge' }, letterBoxes: true },
    // After the River: no envelope. The treat box in the game glows; under the REAL treat box a note says
    // "Make fluffy friend happy": give a treat to March and Nola (the dogs who came to the river) to open Boise.
    { id: 'boise', code: '', clue: 'The treat box is glowing...', sashaHint: 'Look under the REAL treat box. Then do what the note says, here in the yard.',
      task: { kind: 'treat', dogs: ['Marchello', 'Nola'], glow: 'treatBox' } },
    // After Boise: Marchello's sweater keeps getting dirty and needs washing. The note is under the REAL washing
    // machine; the answer is TARA (the river in Montenegro).
    { id: 'montenegro', code: 'TARA', clue: "Marchello's sweater is all dirty...", sashaHint: 'Look under the REAL washing machine.',
      hint: { kind: 'sweater' }, letterBoxes: true },
    // After Montenegro: a note under the REAL sun lounger (the one closest to the house) says MANATEE.
    // The hint in the game: Marchello naps on that lounger, and more dogs pile on the longer she takes.
    { id: 'florida', code: 'MANATEE', clue: 'Marchello found a comfy spot to nap...', sashaHint: 'Look under the REAL sun lounger, the one closest to the house.',
      hint: { kind: 'lounger' } },
    // After Florida: three dogs come back with dirty bottoms. Washing them all at the garage sink makes the sink glow:
    // the note is in the REAL sink, and the answer is PINES (Upper Pines, Yosemite).
    { id: 'yosemite', code: 'PINES', clue: 'Uh oh... three dogs have dirty bottoms.', sashaHint: 'Look in the REAL sink.',
      hint: { kind: 'dirty', dogs: ['Sonny', 'June', 'Nola'] } },
    // After Yosemite: Elsie keeps dropping papers from her pockets. The note is in her REAL pockets; the answer is
    // CHRISTMAS TREE.
    { id: 'sugarbowl', code: 'CHRISTMASTREE', clue: 'Little papers keep falling out of your pockets...', sashaHint: 'Check your REAL pockets.',
      hint: { kind: 'papers' }, letterBoxes: true, boxGroups: [9, 4], boxSep: ' ' },
    // After Sugar Bowl: no envelope. The gate itself asks for their anniversary: 10 14.
    { id: 'gate', code: '1014', clue: 'The gate asks for a date: your anniversary (month and day).', sashaHint: 'Your anniversary. Month, then day.',
      at: 'gate', letterBoxes: true, boxGroups: [2, 2] },
  ] as Array<{ id: string; code: string; clue: string; sashaHint: string; task?: { kind: 'treat'; dogs: string[]; glow: 'treatBox' }; hint?: { kind: 'lounger' | 'bridge' | 'dirty' | 'broken' | 'toys' | 'sweater' | 'papers'; dogs?: string[] }; at?: 'gate'; letterBoxes?: boolean; boxGroups?: number[]; boxSep?: string }>,

  /** Halfway down the steps in the finale: Marchello's question, "Who is the best boy in the world?" */
  codes: {
    code3: 'MARCH',
  },
  /** Other answers that also count for code3. */
  code3Also: ['MARCHELLO'],

  /**
   * Hidden skip if an envelope goes missing. On any code screen:
   *  - laptop: press Ctrl + Shift + K
   *  - phone: tap the card title 5 times quickly
   */
  skip: { key: 'K' },

  /**
   * TEMP, for testing: a "QA skip" button in the top bar (or the ` key) that does the next step for you:
   * closes whatever is on screen, or jumps the current chapter ahead one task.
   * Set to false before Elsie plays.
   */
  qaSkip: false,

  title: {
    heading: "Elsie's Hunt",
    subtitle: 'A little adventure, one clue at a time.',
    start: 'Start',
    continue: 'Continue',
  },

  /** The rules, at the start and again from the menu ("How it works"). */
  rules: [
    'Today is a hunt. Half of it is here in the game, half of it is in the REAL house and yard.',
    'Each chapter you win changes something here in the yard. Watch closely: the dogs, the things around you... it all points to something real.',
    'Find what is hidden in real life. Usually its answer goes in at the clue stone on the patio. Sometimes you just do what it says. Then a new portal appears.',
    'Stuck? Golden stars buy hints in the star shop (tap the star counter, top right). And the dogs always know something.',
    'Walk with WASD or the arrow keys. E to talk and use things. Esc opens the menu, where these rules are too.',
  ],

  intro: [
    'Good morning, Elsie, good morning!',
    '__RULES__',
    'The dogs are out in the yard. Maybe one of them knows where to start...',
  ],

  /** Marchello gives the first hint and wears envelope 1 on his collar. */
  marchello: {
    first: [
      "*Marchello sits down and looks at you very seriously.*",
      "*He tilts his head toward... his own collar?*",
    ],
    afterCode1: ['*Marchello wags.* A portal is open. Go on!'],
    afterPogonip: ['*Marchello sniffs toward the clue stone.* Every chapter leaves a new hint...'],
    done: ['*Marchello does a happy spin.*'],
  },

  /**
   * PLACEHOLDER: dog personalities and voice lines are coming later (by voice).
   * For now each dog says one of its lines below, then a hint for the current step (dogHints).
   */
  dogs: {
    Marchello: ['*Marchello wags his tail.*'],
    Sonny: ['*Sonny bounces in a circle.*', '*Sonny pounces on a leaf and misses.*', '*Sonny wiggles his whole body.*'],
    Nola: ['*Nola peeks at you through her fringe.*', '*Nola leans against your legs.*'],
    June: ['*June flops over for a belly rub.*', '*June sneezes, very politely.*'],
  } as Record<string, string[]>,

  /** What the other dogs hint at, depending on how far the story is. */
  dogHints: {
    start: '*The dog looks over at Marchello, then back at you.*',
    needCode1: '*The dog looks over at Marchello and wags.*',
    goPortal: '*The dog stares at the glowing portal. It is open now!*',
    needCode: '*The dog sniffs at the clue stone on the patio. Did you find the envelope?*',
    goFinale: '*The dog noses the open gate. The steps go down toward the creek.*',
    done: '*The dog looks toward the creek fence. Something is waiting there.*',
  },

  /** Order follows the brief. Only Pogonip is playable in v1. */
  /**
   * Chapters in date order (dates from the brief). `when` shows under the portal's name.
   * In the yard: UCSC and Pogonip on the patio, the rest on the lawn reading left to right, top row then bottom row.
   */
  chapters: [
    { id: 'ucsc', title: 'UCSC', subtitle: 'Where they met', when: 'Sep 2023' },
    { id: 'pogonip', title: 'Pogonip', subtitle: 'The night walk', when: 'Oct 12, 2023' },
    { id: 'oregon', title: 'Oregon', subtitle: 'Road trip', when: 'Aug 2024' },
    { id: 'river', title: 'Delta', subtitle: 'Boating', when: 'Aug 31, 2024' },
    { id: 'boise', title: 'Boise', subtitle: 'Dog-sitting Buster', when: 'Jun 2025' },
    { id: 'montenegro', title: 'Montenegro', subtitle: 'Bobotov Kuk', when: 'Jul 31, 2025' },
    { id: 'florida', title: 'Florida', subtitle: 'The Everglades', when: 'Aug 2025' },
    { id: 'yosemite', title: 'Yosemite', subtitle: 'Half Dome cables', when: 'Aug 22, 2025' },
    { id: 'sugarbowl', title: 'Sugar Bowl', subtitle: 'Skiing', when: 'Dec 28, 2025' },
  ],


  /**
   * Oregon road trip. CONFIRMED: Aug 2 to 9, 2024, in a white Ford F-150 with a black camper shell. A rattlesnake on a
   * hike at Smith Rock (half hidden in dry grass, photo IMG_1966); at Smith Rock they hiked up, came down, heavy rain
   * started, then they saw the rattlesnake, and headed back (that order is confirmed). Crater Lake was a big moment.
   * The Swedish breakfast was at Broder Cafe on SE Clinton St in Portland (a skillet with eggs, aebleskiver with lemon
   * curd and jam). On the Aug 3 morning at camp he was crouched watching a tiny chipmunk. Tunnel Falls on the Eagle
   * Creek trail (past Punch Bowl Falls) was their first really big hike. On the way back they hurried home because of
   * March's (Marchello's) birthday.
   * The rest of the route is from the trip photos (GPS and timestamps): place names are LIKELY until confirmed, and the
   * captions only say what the photos show. Pin positions are approximate; "Home" is just the bottom of the map.
   * GAME-WRITTEN: driving the map, stops appearing one at a time, every mini-adventure (the `m` steps: instructions and
   * pictures), the hurried countdown home, and all wording that isn't a caption.
   * Adventure steps: hold = hold E (or the button), tap = press E n times, find = click the thing in the picture,
   * next = a beat with a Next button.
   */
  oregon: {
    introCard: { title: 'Oregon', text: 'August 2 to 9, 2024. A white F-150 with a black camper shell, eight days, and a map full of stops.' },
    howTo: 'Drive the truck with WASD or the arrow keys (joystick on a phone). Follow the arrow to the next stop and press E there. Every stop has a little adventure.',
    /** In trip order. text = what the photos show (or confirmed); m = the stop's little adventure (game-written). */
    stops: [
      { id: 'shasta', day: 1, date: 'Aug 2', name: 'Shasta Lake', lat: 40.756, lon: -122.317, text: 'Driving over the Shasta Lake bridge, then Lake Shasta Caverns and its cave formations.',
        m: { pic: 'bridge', steps: [{ act: 'hold', say: 'Drive across the bridge (hold E).' }, { act: 'find', say: 'Inside the caverns: tap the biggest cave formation.' }] } },
      { id: 'mossbrae', day: 1, date: 'Aug 2', name: 'Dunsmuir · Mossbrae Falls', lat: 41.239, lon: -122.272, text: 'Hedge Creek, and Elsie wading under the Mossbrae curtain falls.',
        m: { pic: 'falls', steps: [{ act: 'hold', say: 'Wade under the curtain falls (hold E). Cold!' }] } },
      { id: 'camp', day: 2, date: 'Aug 3', name: 'Camp north of Mt Shasta', lat: 41.5, lon: -122.33, text: 'Camp by a lake: camp chairs, a steak dinner, a sunset. In the morning he was crouched, watching a tiny chipmunk.',
        m: { pic: 'camp', steps: [{ act: 'find', say: 'He is watching something tiny. Find the chipmunk!' }] } },
      { id: 'crater', day: 2, date: 'Aug 3', name: 'Crater Lake', lat: 42.944, lon: -122.109, text: 'The truck at the rim, Wizard Island, the Plaikni Falls hike, and at Cleetwood Cove he climbed into the lake. Crater Lake was a big moment.',
        m: { pic: 'crater', steps: [{ act: 'hold', say: 'Climb down into Crater Lake (hold E).' }, { act: 'tap', n: 5, say: 'Brrr! Swim back out (tap E).' }] } },
      { id: 'diamond', day: 2, date: 'Aug 3', name: 'Diamond Lake', lat: 43.16, lon: -122.14, text: 'Camp by Diamond Lake: a pasta dinner and a sunset selfie.',
        m: { pic: 'sunset', steps: [{ act: 'tap', n: 1, say: 'Sunset selfie! (press E)' }] } },
      { id: 'bend', day: 3, date: 'Aug 4', name: 'Bend', lat: 44.058, lon: -121.315, text: 'Breakfast in Bend.',
        m: { pic: 'table', steps: [{ act: 'tap', n: 3, say: 'Breakfast (tap E).' }] } },
      { id: 'bluepool', day: 3, date: 'Aug 4', name: 'Tamolitch Blue Pool', lat: 44.297, lon: -122.036, text: 'The turquoise Blue Pool. He went swimming in it.',
        m: { pic: 'pool', steps: [{ act: 'tap', n: 8, say: 'Swim across the Blue Pool (tap E).' }] } },
      { id: 'smith', day: 3, date: 'Aug 4', name: 'Smith Rock', lat: 44.367, lon: -121.14, text: 'Monkey Face, both of them posing inside a hole in the rock, a magpie on a bridge railing. Up Smith Rock and back down, then heavy rain, then a rattlesnake. Camp near Haystack Reservoir with a blue hammock.',
        m: { pic: 'smith', steps: [
          { act: 'hold', say: 'Hike up Smith Rock (hold E).' },
          { act: 'hold', say: 'Now back down (hold E).' },
          { act: 'next', say: 'Heavy rain!' },
          { act: 'find', say: 'Something is half hidden in the dry grass... (tap it)' },
          { act: 'next', say: 'A rattlesnake! It rattles, hisses... and slithers away.' },
          { act: 'hold', say: 'Head back (hold E).' },
        ] } },
      { id: 'silver', day: 4, date: 'Aug 5', name: 'Silver Falls', lat: 44.878, lon: -122.653, text: 'The Trail of Ten Falls, and walking behind a waterfall.',
        m: { pic: 'behind', steps: [{ act: 'hold', say: 'Walk behind the waterfall (hold E).' }] } },
      { id: 'eagle', day: 5, date: 'Aug 6', name: 'Eagle Creek · Punch Bowl Falls', lat: 45.637, lon: -121.92, text: 'Up the Eagle Creek trail in the Columbia River Gorge, past Punch Bowl Falls.',
        m: { pic: 'gorge', steps: [{ act: 'hold', say: 'Hike along the gorge (hold E).' }] } },
      { id: 'tunnel', day: 5, date: 'Aug 6', name: 'Tunnel Falls', lat: 45.59, lon: -121.84, text: 'Tunnel Falls, farther up the Eagle Creek trail. Their first really big hike.', special: true,
        m: { pic: 'tunnel', steps: [{ act: 'hold', say: 'Walk through the tunnel behind the falls (hold E).' }, { act: 'next', say: 'Their first really big hike. They made it!' }] } },
      { id: 'multnomah', day: 5, date: 'Aug 6', name: 'Multnomah Falls', lat: 45.576, lon: -122.116, text: 'Selfies under Multnomah Falls.',
        m: { pic: 'tall', steps: [{ act: 'tap', n: 1, say: 'Selfie under the falls! (press E)' }] } },
      { id: 'portland', day: 6, date: 'Aug 7', name: 'Portland · Broder Cafe', lat: 45.503, lon: -122.646, text: 'The really good Swedish breakfast at Broder Cafe on SE Clinton St: a skillet with eggs, and aebleskiver with lemon curd and jam. Street food downtown later.',
        m: { pic: 'broder', steps: [{ act: 'tap', n: 4, say: 'Skillet, aebleskiver, lemon curd, jam (tap E).' }] } },
      { id: 'cannon', day: 6, date: 'Aug 7', name: 'Cannon Beach', lat: 45.884, lon: -123.968, text: 'Haystack Rock, then Hug Point: a waterfall on the beach and a sea cave. The Neahkahnie viewpoint.',
        m: { pic: 'beach', steps: [{ act: 'hold', say: 'Walk down the beach to the sea cave (hold E).' }] } },
      { id: 'kiwanda', day: 7, date: 'Aug 8', name: 'Cape Kiwanda', lat: 45.215, lon: -123.97, text: 'A foggy dune.',
        m: { pic: 'fogdune', steps: [{ act: 'hold', say: 'Climb the foggy dune (hold E).' }] } },
      { id: 'depoe', day: 7, date: 'Aug 8', name: 'Depoe Bay · Cape Perpetua', lat: 44.55, lon: -124.08, text: 'The harbor at Depoe Bay, sea stars in the tide pools, the rocky coast at Cape Perpetua and Heceta Head.',
        m: { pic: 'tidepool', steps: [{ act: 'find', n: 3, say: 'Find the sea stars in the tide pools (3).' }] } },
      { id: 'dunes', day: 7, date: 'Aug 8', name: 'Oregon Dunes', lat: 43.75, lon: -124.15, text: 'ATV riding on the dunes.',
        m: { pic: 'atv', steps: [{ act: 'tap', n: 8, say: 'Ride the ATV over the dunes (tap E).' }] } },
      { id: 'brookings', day: 8, date: 'Aug 9', name: 'Natural Bridges · Brookings', lat: 42.19, lon: -124.36, text: 'The coast drive past Natural Bridges, and oatmeal in the truck.',
        m: { pic: 'oatmeal', steps: [{ act: 'tap', n: 4, say: 'Oatmeal in the truck (tap E).' }] } },
      { id: 'redwoods', day: 8, date: 'Aug 9', name: 'The redwoods', lat: 41.36, lon: -124.02, text: 'Elsie crouched under a fallen redwood.',
        m: { pic: 'redwood', steps: [{ act: 'hold', say: 'Crouch under the fallen redwood (hold E).' }, { act: 'tap', n: 1, say: 'Photo! (press E)' }] } },
      { id: 'confusion', day: 8, date: 'Aug 9', name: 'Confusion Hill', lat: 39.98, lon: -123.77, text: 'The tilted house, and the Shoe House.',
        m: { pic: 'tilted', steps: [{ act: 'hold', say: 'Walk through the tilted house (hold E). Whoa.' }] } },
      { id: 'santarosa', day: 8, date: 'Aug 9', name: 'Santa Rosa', lat: 38.44, lon: -122.71, text: 'Dinner in Santa Rosa, the last stop.',
        m: { pic: 'dinner', steps: [{ act: 'tap', n: 3, say: 'Dinner (tap E).' }] } },
    ] as Array<{
      id: string; day: number; date: string; name: string; lat: number; lon: number; text: string; special?: boolean;
      m: { pic: string; steps: Array<{ act: 'hold' | 'tap' | 'find' | 'next'; say: string; n?: number }> };
    }>,
    moment: { skip: 'skip', done: 'Back on the road', next: 'Next' },
    /** Confirmed: they hurried home because of March's birthday. The countdown is game-written and can't be failed. */
    birthday: {
      title: "March's birthday!",
      text: "Time to hurry home: it's March's birthday!",
      home: 'Home',
      objective: "Hurry home for March's birthday!",
      made: "Made it home in time for March's birthday!",
    },
    backOnRoad: 'Back on the road!',
    allDone: 'Every stop on the map, from Shasta Lake to Santa Rosa, and home in time for the birthday.',
    endCard: 'Eight days, one white truck with a black camper shell, and a whole lot of Oregon.',
  },

  /**
   * Boise. Confirmed: they dog-sat Buster, a French Bulldog belonging to Elsie's aunt, and drove a blue 2025 Kia Seltos.
   * The talking-dog prank: he was on FaceTime with Elsie while sitting next to his brother; Elsie had an AI talk as
   * Buster; when his brother asked how Buster learned to talk, "Buster" said he was struck by lightning. They went shooting at a range, and had good burgers at one place.
   * Buster's lines and the FaceTime script are written for the game (PLACEHOLDER tone).
   * Confirmed (brief): Buster is cream-colored with big upright ears.
   */
  /**
   * Montenegro, Bobotov Kuk. CONFIRMED:
   *  - July 31, with his family and his cousin's family from Russia.
   *  - Started around 5:30 am, the first group on the trail that day.
   *  - The night before they joked they'd need Paw Patrol to rescue them, since there's no civilization nearby.
   *  - A dog was waiting at the parking lot: black and tan German Shepherd mix, one floppy ear, no name. He hiked all
   *    the way up and about halfway down with them (about 5 hours), ran ahead and came back, chased off mountain goats,
   *    and hopped across the technical section where people needed ropes.
   *  - Foggy at the top. Summit: rocky ground with red paint trail marks, a sea of clouds below, and a metal summit box
   *    on a post covered in hiking club stickers.
   * GAME-WRITTEN (from the idea list, not real events): the fog parting at the top, Elsie adding a sticker to the box,
   * the dog leaving with another group, the "Paw Patrol showed up" line, the rope mechanic and all narration wording.
   */
  montenegro: {
    nightCard: {
      title: 'The night before',
      text: "Montenegro. They joked they'd need Paw Patrol to come rescue them: there's no civilization anywhere nearby.",
    },
    dawnCard: {
      title: 'Bobotov Kuk',
      text: "July 31, 2025, around 5:30 am. His family and his cousin's family from Russia, and the first group on the trail that day.",
    },
    dogHint: 'Someone is waiting at the parking lot...',
    dogLabel: 'the dog',
    meetDog: [
      'A black and tan German Shepherd mix with one floppy ear, waiting at the parking lot.',
      'No name. Just... ready to go.',
    ],
    pawPatrol: 'Looks like the Paw Patrol showed up after all.',
    dogLeads: 'He runs ahead, then comes back to check on everyone.',
    goats: 'Mountain goats on the trail!',
    goatsGone: 'He chased the goats off.',
    ropeIntro: 'The technical part. People need the ropes here.',
    ropeGrab: 'Grab the rope',
    ropeDogHop: 'The dog just hops across the rocks.',
    fogToast: 'Fog. Everything goes white.',
    summitBox: 'The summit box',
    summitLines: [
      'A metal box on a post, covered in hiking club stickers.',
      'Rocky ground, red paint marks on the stones.',
    ],
    stickerButton: 'Add a sticker',
    fogParts: 'The fog opens up: a sea of clouds below.',
    headDown: 'Time to head back down.',
    dogLeaves: 'About halfway down, the dog trots off to join another group heading up.',
    endCard: 'About five hours with a dog who had no name. All the way up, and about halfway down.',
    /**
     * More from the same trip (Jul 25 to Aug 6, 2025), after the hike. Confirmed: rafting on the Tara (he went swimming
     * in the cold river) and the zipline across the Tara canyon at the bridge. From the photos (place names likely):
     * the boat trip to the Blue Cave, and the sunset cable car above Kotor with city lights at night.
     */
    tripTitle: 'More from Montenegro',
    trip: [
      { photos: 'mne:raft', title: 'Jul 30 · Rafting the Tara', caption: 'Rafting on the Tara River (Elsie in a yellow helmet and life vest). He went swimming in the cold river.',
        spec: { pic: 'raft', steps: [{ act: 'hold', say: 'Paddle down the river (hold E).' }, { act: 'next', say: 'He jumps into the cold river. Brr!' }] } },
      { photos: 'mne:zipline', title: 'Jul 31 · The Tara canyon zipline', caption: 'That evening: a zipline across the Tara canyon, by the bridge.',
        spec: { pic: 'zipline', steps: [{ act: 'hold', say: 'Zip across the canyon (hold E).' }] } },
      { photos: 'mne:bluecave', title: 'Aug 2 · The Blue Cave', caption: 'A boat trip around the Bay of Kotor and into the Blue Cave.',
        spec: { pic: 'bluecave', steps: [{ act: 'hold', say: 'Steer the boat into the cave (hold E).' }] } },
      { photos: 'mne:cablecar', title: 'Aug 3 · The cable car', caption: 'A sunset ride on the cable car above Kotor, then the city lights at night.',
        spec: { pic: 'cablecar', steps: [{ act: 'hold', say: 'Ride up at sunset (hold E).' }, { act: 'next', say: 'City lights over the bay.' }] } },
    ] as Array<{ photos: string; title: string; caption: string; spec: { pic: string; steps: Array<{ act: 'hold' | 'tap' | 'find' | 'next'; say: string; n?: number }> } }>,
  },

  /**
   * Florida, the Everglades. CONFIRMED:
   *  - They arrived right before the park closed; the man at the gate let them in, so they hurried.
   *  - An asphalt path with swamp and river water on both sides.
   *  - First they saw only eyes and a couple of tails, then kept walking until they saw a full alligator in the water,
   *    and turned back.
   *  - He was super excited about alligators; Elsie was excited too, a bit less.
   * GAME-WRITTEN: the closing-time countdown, the herons and turtles (decoys), the spotting game and all wording.
   * Same trip (not in the game yet): a concert, Miami Beach, the beach in Nokomis, kayaking with manatees.
   */
  florida: {
    introCard: {
      title: 'The Everglades',
      text: 'August 2025. They got there right before the park closed. The man at the gate let them in anyway, so: hurry!',
    },
    gateWave: '*waves you in*',
    gateLabel: 'the man at the gate',
    howTo: 'Walk the path and look closer at anything in the water (E). Find one whole alligator and take a selfie with it before the park closes.',
    eyes: 'Eyes! Just eyes.',
    tail: 'A tail! Just a tail.',
    heron: 'A heron. Not an alligator.',
    turtle: 'A turtle. Cute, but not an alligator.',
    keepGoing: 'Keep walking...',
    himExcited: ['*SO excited*', 'alligators!!', '*points at everything*'],
    elsieExcited: '*excited too (a bit less)*',
    full: 'A whole alligator, right there in the water!',
    selfieGoal: 'Now the real goal: a selfie with it. Get close (but not too close) and take the picture before the park closes!',
    selfieLabel: 'Take a selfie with the alligator',
    selfieTitle: 'Selfie with an alligator',
    selfieCaption: 'The two of them, and one whole alligator.',
    turnBack: 'Turn back to the gate.',
    closing: 'Closing time!',
    endCard: 'Eyes, a couple of tails, and one whole alligator. Then back to the gate.',
    /** Same trip (confirmed): kayaking with manatees. The paddle scene itself is game-written. */
    manatees: {
      title: 'Kayaking with manatees',
      intro: 'Same trip: a two-person kayak and calm water. Paddle with WASD or the arrow keys (joystick on a phone). Get close to the gray shapes under the surface.',
      surfaced: 'A manatee came up for air!',
      endCard: 'Three manatees said hi.',
    },
    /**
     * More from the same trip (photos and dates from the photo index): Miami Beach at sunset (Aug 15), the Wynwood
     * murals (Aug 16) and The Weeknd at Hard Rock Stadium (Aug 16). The pictures and wording are game-written.
     */
    tripTitle: 'More from Florida',
    trip: [
      { photos: 'florida:miami', title: 'Aug 15 · Miami Beach', caption: 'Sunset on Miami Beach.',
        spec: { pic: 'sunset', steps: [{ act: 'hold', say: 'Watch the sun go down (hold E).' }] } },
      { photos: 'florida:wynwood', title: 'Aug 16 · Wynwood', caption: 'A walk past the Wynwood murals.',
        spec: { pic: 'murals', steps: [{ act: 'hold', say: 'Walk along the murals (hold E).' }] } },
      { photos: 'florida:concert', title: 'Aug 16 · Hard Rock Stadium', caption: 'The Weeknd concert.',
        spec: { pic: 'concert', steps: [{ act: 'tap', n: 4, say: 'The show starts! (tap E)' }] } },
    ] as Array<{ photos: string; title: string; caption: string; spec: { pic: string; steps: Array<{ act: 'hold' | 'tap' | 'find' | 'next'; say: string; n?: number }> } }>,
  },

  boise: {
    busterCoat: 0xf0e2c6,
    introCard: { title: 'Boise', text: 'June 2025. Dog-sitting Buster, the cream French Bulldog. Buster has a lot to say.' },
    busterGreeting: ['*Buster snorts.* Hello. I am Buster. I will be your guide.', 'Yes, I can talk. Long story. Very dramatic.'],
    busterIdle: ['*snort*', 'I am a good boy. Officially.', 'Is it treat time? It feels like treat time.', 'Follow me. I know everything.'],
    phoneHint: 'Answer the FaceTime call',
    callTitle: 'FaceTime',
    /** Confirmed: his brother Maksim, 9 years old, lighter hair. */
    brother: 'Maksim',
    /**
     * Confirmed: he was on FaceTime with Elsie while sitting next to his brother. Elsie had an AI talk as Buster.
     * When his brother asked how Buster learned to talk, "Buster" said he was struck by lightning.
     * Everything else in the call (Buster's first lines, the narration) is written for the game.
     */
    callIntro: 'He is calling on FaceTime, sitting next to his brother Maksim. You have Buster... and an AI that can talk like a dog.',
    script: [
      { q: '*The call connects. Buster is on camera.*', options: ['Woof. I mean: hello.', 'Bark bark. Just kidding. Hi.', '*snort* Good evening.'] },
      { q: '*They are both staring at the screen.*', options: ['I enjoy long naps and short walks.', 'My favorite food is everything.', 'Please put the camera on my good side.'] },
      { q: '*Maksim asks how Buster learned to talk.*', options: ['Tell him about the lightning.'] },
    ],
    lightning: 'I was struck by lightning.',
    brotherAfter: '',
    driveCard: { title: 'To the range', text: 'Off in the blue Kia Seltos.' },
    /**
     * The range (confirmed: an indoor range in Boise, paper targets; they both shot about the same).
     * Scoring, the pass mark and the leaderboard are game-written.
     */
    rangeIntro:
      'Paper targets only. 10 shots: aim and click (or tap) to fire. The middle is worth 10, each ring out is worth 1 less, and a miss is 0. The targets move, some are farther away, and each one only stays up for a few seconds.',
    rangePassScore: 75,
    rangeShots: 10,
    rangePassText: 'You need {pass} to move on.',
    rangeDone: 'Nice shooting!',
    rangeFail: 'Not quite. {score} of {pass} needed. One more round?',
    rangePassed: '{score}! That passes.',
    rangeTooSlow: 'Too slow',
    rangeCompeteIntro: 'Compete mode: 10 shots, highest score wins. Scores are saved on this device.',
    rangeBoardTitle: 'Range scores',
    burgers: 'And then: really good burgers.',
    endCard: 'A talking French Bulldog, a lightning strike, and burgers. Again.',
    /**
     * More from the same trip (June 16 to 23, 2025), from the photos (place names likely, Blue Heart Springs confirmed):
     * The Roastere (he got Elsie espresso), Shoshone Falls, walking behind a waterfall at Perrine Coulee,
     * kayaking past springs pouring out of the cliffs at Thousand Springs, swimming at Blue Heart Springs.
     */
    tripTitle: 'More from Idaho',
    trip: [
      { photos: 'boise:roastere', title: 'Jun 21 · The Roastere', caption: 'A gourmet coffee shop in west Boise. He got Elsie an espresso.',
        spec: { pic: 'table', steps: [{ act: 'hold', say: 'Coffee time (hold E).' }] } },
      { photos: 'boise:shoshone', title: 'Jun 22 · Shoshone Falls', caption: 'Huge falls in the Snake River canyon at Twin Falls.',
        spec: { pic: 'falls', steps: [{ act: 'hold', say: 'Walk up to the overlook (hold E).' }] } },
      { photos: 'boise:behind', title: 'Jun 22 · Behind a waterfall', caption: 'Walking behind a waterfall (Perrine Coulee), and a selfie in the cave behind it.',
        spec: { pic: 'behind', steps: [{ act: 'hold', say: 'Walk behind the falls (hold E).' }] } },
      { photos: 'boise:blueheart', title: 'Jun 22 · Blue Heart Springs', caption: 'Kayaking past springs pouring out of the cliffs, then swimming in clear turquoise water.',
        spec: { pic: 'pool', steps: [{ act: 'hold', say: 'Jump in (hold E).' }] } },
    ] as Array<{ photos: string; title: string; caption: string; spec: { pic: string; steps: Array<{ act: 'hold' | 'tap' | 'find' | 'next'; say: string; n?: number }> } }>,
  },

  /**
   * Yosemite. Confirmed: multi-day trip camping at Upper Pines Campground; Half Dome on Aug 22 (year to confirm).
   * The running joke and goal was to see a bear. Entering the park they saw a bear in the back of a ranger's truck.
   * One night a ranger warned a bear was about 100 feet away and people around the campground shouted "hey bear".
   * The Half Dome cables were scary. Lines below are written for the game (PLACEHOLDER tone).
   */
  yosemite: {
    introCard: { title: 'Yosemite', text: 'August 2025, Upper Pines Campground, in the F-150 with the pop-up camper. The goal of the whole trip: see a bear.' },
    truckBear: 'Bear spotted! (In the back of a ranger\'s truck. It counts. Technically.)',
    /** Game-written: something rustling in the trees after the warning. Nobody actually sees a bear. */
    rustle: 'Something rustles in the trees over there...',
    quiet: 'The rustling stopped. Whatever it was, it left.',
    ranger: 'Ranger',
    rangerLines: ['Evening, folks. Heads up: there is a bear about 100 feet that way.', 'Keep your food in the bear box, and make some noise if it comes close.'],
    heyBearHint: 'Press H (or the button) to shout "hey bear!"',
    heyBear: 'HEY BEAR!',
    campers: ['hey bear!', 'HEY BEAR!', 'hey beeeear!', 'hey bear! (lol)'],
    bearCounter: 'Bears seen',
    sleep: 'Climb into the pop-up camper',
    morning: 'August 22. Half Dome day.',
    cablesIntro: 'The cables. Alternate A and D (or tap left and right) to pull yourself up. Rest on the wooden boards. Don\'t look down.',
    lookDown: "don't look down. don't look down.",
    summit: 'The top of Half Dome!',
    endCard: 'Still no bear (well, one, technically). But the cables? Done.',
    /** The payoff for the bear joke (Aug 23, the village store, from the photos). */
    bearHats: { title: '🐻 Bears seen: a lot more', text: 'August 23, the village store: bear hats. They count.' },
    /**
     * More from the same trip (photos and dates from the photo index): Tunnel View and Taft Point (Aug 23),
     * Clouds Rest and Tenaya Lake (Aug 24). The pictures and wording are game-written.
     */
    tripTitle: 'More from Yosemite',
    trip: [
      { photos: 'yosemite:tunnelview', title: 'Aug 23 · Tunnel View', caption: 'The whole valley from Tunnel View.',
        spec: { pic: 'valley', steps: [{ act: 'hold', say: 'Come out of the tunnel (hold E).' }] } },
      { photos: 'yosemite:taft', title: 'Aug 23 · Taft Point', caption: 'Taft Point and its fissures.',
        spec: { pic: 'cliff', steps: [{ act: 'hold', say: 'Walk out to the railing (hold E).' }] } },
      { photos: 'yosemite:cloudsrest', title: 'Aug 24 · Clouds Rest', caption: 'One more summit, from Tenaya Lake up to Clouds Rest.',
        spec: { pic: 'gorge', steps: [{ act: 'hold', say: 'Hike up to the top (hold E).' }] } },
      { photos: 'yosemite:tenaya', title: 'Aug 24 · Tenaya Lake', caption: 'Tenaya Lake.',
        spec: { pic: 'crater', steps: [{ act: 'hold', say: 'Sit by the lake (hold E).' }] } },
    ] as Array<{ photos: string; title: string; caption: string; spec: { pic: string; steps: Array<{ act: 'hold' | 'tap' | 'find' | 'next'; say: string; n?: number }> } }>,
  },

  /**
   * Sugar Bowl. Confirmed: Dec 28, 2025, a day trip with his friend Arkhip, driving up from the river house.
   * Elsie is the best skier of the three; it was his first time and he fell a lot, getting stuck in powder while the
   * others waited. The best part was skiing through the trees; the first time he went in he screamed. Elsie was
   * really sick that day and skied anyway. Lines are written for the game (PLACEHOLDER tone).
   */
  sugarbowl: {
    introCard: { title: 'Sugar Bowl', text: 'December 28, 2025. A day trip up to the snow with Arkhip.' },
    howTo:
      'You are the expert. Steer with A / D (or left / right). Hold S / down to tuck and go faster, W / up to slow down and stop. ' +
      'Ski through the flag gates, stay off the trees and rocks, and go easy over the moguls. ' +
      "It's his first time: when he gets stuck, stop and press E to wait for him.",
    sickNote: 'Feeling sick today. Skiing anyway.',
    himStuck: ['Stuck in the powder again!', 'Little help?', 'I am fine! I am fine.', 'Why is the snow so deep?'],
    himFall: ['*falls*', '*falls again*', 'Whoa!'],
    wait: 'Too far ahead. Wait for him...',
    help: 'Wait for him',
    helping: '*waits for him*',
    elsieFall: 'Ouch! Even experts fall.',
    moguls: 'Moguls! Slow down or you will catch air.',
    powderHint: 'Deep powder ahead. It slows you down, and he gets stuck.',
    arkhip: 'Arkhip',
    treesSign: 'Tree run →',
    scream: 'AAAAAAH!',
    treeToast: 'Into the trees! Faster than he expected.',
    endCard: 'The best part was skiing through the trees.',
    again: 'Ski it again',
  },

  /**
   * The Delta (Sacramento River). Confirmed: the river house belongs to Elsie's parents, on Georgiana Slough in Isleton;
   * wood deck with a cable railing, a ramp down to a floating dock, reeds and trees on the far bank.
   * Elsie's parents, her sister Ruby, and Nola and Marchello were there. Malibu wake boat: white with sparkly
   * blue sides and a black tower. He jumped off the dock into the river, then they went wake surfing,
   * both fell, then ate burgers. Lines below are written for the game (PLACEHOLDER tone).
   */
  river: {
    introCard: { title: 'The Delta', text: 'August 31, 2024. Golden hour at the river house on Georgiana Slough, with her parents, Ruby, Nola and Marchello.' },
    family: { mom: 'Mom', dad: 'Dad', ruby: 'Ruby' } as Record<string, string>,
    familyLines: {
      mom: ['*Mom waves from the deck.*'],
      dad: ['*Dad points at the boat.*'],
      ruby: ['*Ruby grins and points at the wake.*'],
    } as Record<string, string[]>,
    himDock: [{ who: 'him', text: 'Okay. Here goes!' }],
    jumpToast: 'He jumped off the dock into the river!',
    afterJump: [{ who: 'him', text: 'The water is great! Kind of.' }],
    boardBoat: 'Climb aboard the boat',
    surfIntro: 'Wake surfing! Keep your balance with A / D (or ← →). The wave slowly pushes you back: hold W (or ↑) to pump forward and stay in the pocket. On a phone, tap left or right to balance.',
    pocketHint: 'Tip: hold W (or ↑) to pump forward and stay in the green pocket.',
    offTheBack: 'Slid off the back of the wave!',
    elsieFall: 'Splash! Everyone falls at least once.',
    tryAgain: 'Try again',
    surfGood: 'You rode the wave!',
    himTurn: 'His turn...',
    himFall: 'Splash! He fell too.',
    burgersIntro: 'Back on the deck. Burgers!',
    burgersBeg: '*Nola and Marchello are under the table, looking up very hopefully.*',
    endCard: 'A jump off the dock, two wipeouts, and burgers on the deck.',
  },

  /**
   * UCSC: where they met. Confirmed: neighboring dorms at move-in week (late September), he knocked just to meet
   * the neighbors, she mentioned she likes hiking, her room was decorated and his was plain.
   * The roommate is not a character. Dialogue below is written for the game (PLACEHOLDER tone, edit freely).
   */
  ucsc: {
    introCard: {
      title: 'UCSC',
      text: 'Late September 2023, move-in week. A new dorm room, and a box of things to make it feel like home.',
    },
    decorate: [
      { item: 'String lights', done: 'String lights up. Much better.' },
      { item: 'A plant', done: 'A little plant on the desk.' },
      { item: 'Posters', done: 'Posters on the wall.' },
    ],
    knock: '*knock knock*',
    meet: [
      { who: 'him', text: 'Hi! I live next door. Just going around meeting the neighbors.' },
      { who: 'elsie', text: 'Oh, hi! Come in.' },
      { who: 'him', text: 'Wow, your room actually looks like a room. Mine is just... a bed.' },
      { who: 'him', text: 'So what do you like to do?' },
    ],
    choiceQuestion: 'What do you tell him?',
    choices: ['I like hiking.', 'I like hiking!', 'Hiking. Definitely hiking.'],
    afterChoice: [{ who: 'him', text: 'No way. We should go sometime.' }],
    bootsToast: 'New item: hiking boots!',
    peek: 'Peek at the room next door',
    hisRoom: 'His room. A bed, some boxes, and that is about it.',
    exit: 'Head out',
    endCard: 'The neighbor who knocked on the door during move-in week.',
  },

  /** The clue stone on the patio, where she enters each envelope's code. */
  /**
   * The star shop: tap the star counter (top right). Stars come from hidden golden stars and from winning chapters.
   */
  starShop: {
    title: 'Star shop',
    intro: 'Golden stars come from hidden spots in the yard and from winning each chapter.',
    sashaName: 'Sasha',
    hint: { name: 'A hint for this game', cost: 1 },
    sasha: { name: 'A hint from Sasha', cost: 2, desc: 'A bigger hint about where the next real envelope is.' },
    treats: { name: 'Treats for the dogs', cost: 1, desc: 'A handful of treats. The dogs will notice.' },
    skip: { name: 'Skip this challenge', cost: 3, desc: 'Jump ahead one step in this chapter.' },
    notEnough: 'Not enough stars yet. Find more golden stars, or win a chapter!',
    noSasha: 'There is no envelope to look for right now.',
    reward: (title: string) => `+1 golden star for winning ${title}! Spend stars in the star shop (tap the star counter).`,
    /** The "hint for this game" when the game has no special one: a tip for each place. */
    tips: {
      Backyard: 'Follow the camera: it shows what to do next.',
      Pogonip: 'Stay right next to him: the light grows and the eyes back off. The meadow is to the east, past the forest.',
      Sky: 'One constellation, drawn for you.',
      CreekFinale: 'Walk down the steps through the openings in each wall. The dogs are hiding near the path.',
      Ucsc: 'Unpack everything in the box first. Then someone knocks.',
      River: 'Talk to him on the dock first. Then climb aboard the boat at the end of the dock.',
      Wakesurf: 'Small taps beat big ones. Keep the white arrow in the green, and hold W (or up) to stay in the pocket.',
      Oregon: 'Drive to the highlighted pin. Only the next stop shows on the map.',
      Boise: 'The phone is on the coffee table. Buster wants out now and then: the door is on the left.',
      Range: 'Wait for the target to slow down at the end of its swing, then shoot.',
      Montenegro: 'Follow the dog: he knows the way. At the ropes, press E at the rope.',
      Florida: 'Eyes and tails are good, but keep walking: the whole alligator is near the end of the path.',
      Manatees: 'Paddle slowly toward the gray shapes under the water.',
      Yosemite: 'Talk to the ranger, then shout "hey bear" three times (H or the button), then the tent.',
      Cables: 'Alternate A and D. When the grip gets low, rest on a wooden board.',
      SugarBowl: 'Slow down (W) near him when he is stuck and press E. Tuck (S) on open snow, and go through the gates.',
    } as Record<string, string>,
  },

  /** Shown at the start of the hiking chapters once she has the boots from UCSC. */
  bootsOn: 'Hiking boots from UCSC: on.',

  clueStone: {
    label: 'Enter a code at the clue stone',
    title: 'The clue stone',
    prompt: 'Enter the code from the envelope you found.',
    notReady: ['A stone with a slot for a code.', 'Win the open chapter first. The next hint shows up after.'],
    notACode: ['The stone stays quiet.', 'Not everything here is a code.'],
    glowing: 'Something in the yard is glowing...',
    sweaterLabel: "Take off Marchello's dirty sweater",
    sweaterCarry: "Marchello's sweater",
    sweaterTaken: 'Got the dirty sweater. It really needs a wash.',
    sweaterWash: 'Wash the sweater',
    sweaterClean: 'Clean! Marchello is very handsome again.',
    sweaterDirty: 'Marchello rolled in the dirt again. The sweater needs another wash!',
    paperDrop: 'Oops, something fell out of your pocket.',
    paperLabel: 'Pick up the paper',
    paperRead: ['A little folded paper. It must have fallen out of your pocket.'],
    gateAsks: 'The gate by the pool is asking for something...',
    gateNotHere: ['This one is not for the clue stone.', 'The gate by the pool asks for it itself.'],
    gateQuestion: ['*A little sign hangs on the locked gate. It asks:*', 'When is your anniversary?'],
    gateTitle: 'When is your anniversary?',
    gatePrompt: 'Month / day',
    broken: ['Nola jumped on the sunbed and broke it.', 'It needs fixing...'],
    brokenLabel: 'Look at the broken sunbed',
    brokenToast: 'Crash! Nola jumped on the sunbed and broke it.',
    workbench: ['The workbench: hammer, tape measure, toolbox.'],
    washed: (dog: string, left: number) => (left ? `${dog} is clean! ${left} more to go.` : 'All clean!'),
    treatGiven: (dog: string, left: number) => (left ? `${dog} is happy! ${left} more fluffy friend to go.` : `${dog} is happy!`),
    allDone: ['The clue stone is quiet. Every code is in.'],
    newHint: 'A new hint appeared by the clue stone!',
    hintLabel: 'Read the new hint',
    hintTitle: 'A new hint',
    hintAfter: 'Find the envelope in the real yard, then enter its code at the clue stone.',
    portalAppears: (title: string) => `The ${title} portal appeared!`,
  },
  code3Screen: {
    title: 'Who is the best boy in the world?',
    prompt: 'Answer Marchello to keep going.',
  },

  gate: {
    lockedEarly: ['A gate blocks the steps down into the trees. It is locked tight.', 'The very last code opens it.'],
    open: ['The gate creaks open. The steps go down into the dark trees.'],
    done: ['The steps lead down to the creek fence.'],
  },

  pogonip: {
    /** Confirmed: Oct 12, 2023. */
    dateLabel: 'October, the first date',
    introCard: {
      title: 'Pogonip',
      text: 'A dark October night. Two people walk from the dorms to the Pogonip meadow to look at the stars.',
    },
    waypoints: {
      start: 'The dorms by Cowell College',
      merrill: 'Looping north toward Merrill',
      forest: 'The trail down into the forest',
      deep: 'Dense trees',
      meadow: 'The Pogonip meadow',
    },
    tip: 'Stay close to him. The light grows when you walk together.',
    /** Elsie's thought bubbles in the dark (game-written). */
    elsieThoughts: [
      'was that a coyote?',
      "it's SO dark...",
      'what was that rustling?',
      "don't let go of his arm",
      'eyes. those are definitely eyes.',
      'okay. breathe.',
      'how far is this meadow??',
    ],
    /** His happy chatter on the way there (game-written). */
    companionChatter: [
      'The stars are going to be amazing tonight.',
      "There's no moon at all. Perfect.",
      "Isn't this nice?",
      'Listen to the crickets.',
      'You can see so many more stars out here.',
    ],
    /** He sometimes stops to look up. If she keeps walking, her light shrinks (game-written). */
    companionStargaze: [
      'Wait, look up for a second!',
      'Is that the Big Dipper?',
      'Hold on, I want to see this.',
      'So many stars...',
    ],
    /** Way back: sketchier. */
    backThoughts: [
      'the way back is worse.',
      'why is the light flickering?!',
      'more eyes. MORE EYES.',
      'almost there... almost there...',
      'was the path this long before?',
    ],
    backChatter: [
      'That was so fun.',
      'We should do this again.',
      'I love how quiet it is.',
    ],
    meadowArrive: 'The trees open up. There is a hay bale in the middle of the meadow.',
    backHome: 'Back at the dorms. Safe!',
    /** He only found out much later that she had been scared (confirmed memory). */
    endCard: 'She held his arm the whole way. He had no idea she was scared.',
  },


  finale: {
    intro: 'The steps go down into the dark trees. It feels like a certain October night...',
    dogFound: {
      Marchello: 'Those eyes? Just Marchello!',
      Sonny: 'Those eyes? Just Sonny!',
      Nola: 'Those eyes? Just Nola!',
      June: 'Those eyes? Just June!',
    } as Record<string, string>,
    elsieThoughts: ['eyes again...', 'wait a second...', 'those eyes look familiar', 'hehe'],
    /** Halfway down the steps: Marchello's question (no envelope). */
    halfway: {
      title: 'Marchello has a question',
      text: '*Marchello sits in the middle of the steps and looks up at you.*\nWho is the best boy in the world?',
    },
    bottom: 'The fence by the creek. The dogs all sit down and look at you.',
    /** Bigger hint for the halfway envelope (2 stars in the star shop). */
    sashaHint: 'He is right there on the steps, looking at you. (Hint: he wears a collar.)',
    /** The letter in the game just says happy birthday (the real one is given in person). */
    finalTitle: 'Happy birthday, Elsie',
    finalMessage: '♥',
    finalCall: 'Now go to the REAL fence by the creek.',
  },

  /** Constellation puzzle chat (game-written, edit freely). */
  meadow: {
    intro: 'Lying on the hay. Pitch dark, and the whole sky is out.',
    instructions: 'Click a star, then click the next one to draw a line. Connect each constellation.',
    allDone: 'They lay there for a long time, looking up and talking about each other.',
  },

  /**
   * The real sky for the meadow scene on the confirmed night.
   * Star positions come from a real catalog (src/data/stars.ts) and are computed for the time and place below.
   */
  sky: {
    location: { lat: 36.985, lon: -122.032, name: 'Pogonip meadow, Santa Cruz' },
    /** Stars below this altitude are hidden behind the tree line around the meadow. */
    treeLineAltitude: 12,
    /**
     * Confirmed: Oct 12, 2023. 8:30 pm PDT = 03:30 UTC the next day.
     * The moon (4% waning crescent) is below the horizon all evening, so the sky is pitch dark. No comet.
     */
    night: { label: 'Oct 12, 2023 · 8:30 pm', utc: '2023-10-13T03:30:00Z' },
    /** HIP catalog numbers. Each pair is one line to draw. */
    constellations: [
      {
        id: 'triangle',
        name: 'Summer Triangle',
        hint: 'The three brightest stars right overhead.',
        stars: { 91262: 'Vega', 102098: 'Deneb', 97649: 'Altair' } as Record<number, string>,
        lines: [[91262, 102098], [102098, 97649], [97649, 91262]],
        chat: [
          { who: 'him', text: 'Okay, your turn. Tell me something nobody knows about you.' },
          { who: 'elsie', text: 'Hmm. You first.' },
        ],
      },
      {
        id: 'cygnus',
        name: 'Northern Cross',
        hint: 'A swan flying straight overhead, from Deneb.',
        stars: { 102098: 'Deneb', 100453: 'Sadr', 98110: 'η Cyg', 95947: 'Albireo', 97165: 'δ Cyg', 102488: 'Aljanah' } as Record<number, string>,
        lines: [[102098, 100453], [100453, 98110], [98110, 95947], [97165, 100453], [100453, 102488]],
        chat: [
          { who: 'elsie', text: 'What made you knock on our door that first week?' },
          { who: 'him', text: 'Just wanted to meet the neighbors. Lucky me.' },
        ],
      },
      {
        id: 'cassiopeia',
        name: 'Cassiopeia',
        hint: 'A big W in the north-east.',
        stars: { 8886: 'Segin', 6686: 'Ruchbah', 4427: 'Navi', 3179: 'Schedar', 746: 'Caph' } as Record<number, string>,
        lines: [[8886, 6686], [6686, 4427], [4427, 3179], [3179, 746]],
        chat: [
          { who: 'him', text: 'You said you like hiking, right?' },
          { who: 'elsie', text: 'I do. This counts.' },
        ],
      },
      {
        id: 'pegasus',
        name: 'Great Square',
        hint: 'A huge square of four stars rising in the east.',
        stars: { 113963: 'Markab', 113881: 'Scheat', 677: 'Alpheratz', 1067: 'Algenib' } as Record<number, string>,
        lines: [[113963, 113881], [113881, 677], [677, 1067], [1067, 113963]],
        chat: [
          { who: 'elsie', text: 'I could stay out here all night.' },
          { who: 'him', text: 'Me too.' },
        ],
      },
    ],
  },
};

export type DogName = 'Marchello' | 'Sonny' | 'Nola' | 'June';

/** Normalize a typed code for comparison. */
export function normalizeCode(s: string): string {
  return s.toUpperCase().replace(/[\s\-_.]/g, '');
}
