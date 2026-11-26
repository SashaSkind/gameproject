/**
 * ALL editable game content lives here: codes, riddles, dog lines, chapter list, sky settings.
 * Change this file to update the game without touching game code.
 *
 * Lines marked "PLACEHOLDER" are waiting for real content.
 * Dialogue in this file is written for the game. It is not a quote of anything anyone actually said.
 */

export const CONTENT = {
  playerName: 'Elsie',
  /** PLACEHOLDER: what the companion character is called in the game (open item in the brief). */
  companionName: 'Him',

  /**
   * Codes from the three physical envelopes. Matching ignores case, spaces and dashes.
   * PLACEHOLDER values: replace with the real codes tonight.
   */
  codes: {
    code1: 'WOOF',
    code2: 'STARS',
    code3: 'CREEK',
  },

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
  qaSkip: true,

  title: {
    heading: "Elsie's Hunt",
    subtitle: 'A little adventure, one clue at a time.',
    start: 'Start',
    continue: 'Continue',
  },

  intro: [
    'Good morning, Elsie!',
    'This game has real clues hidden in the real world. When the game asks for a code, go find it.',
    'Walk with WASD or the arrow keys. Press E to talk or use things. Esc opens the menu.',
    'The dogs are out in the yard. Maybe one of them knows where to start...',
  ],

  /** Marchello gives the first hint and wears envelope 1 on his collar. */
  marchello: {
    first: [
      "*Marchello sits down and looks at you very seriously.*",
      "*He tilts his head toward... his own collar?*",
      'Go check the REAL Marchello. Something is tied to his collar.',
      'The code inside opens the glowing portal by the patio.',
    ],
    afterCode1: ['*Marchello wags.* The portal is open. Go on, the stars are waiting.'],
    afterPogonip: ['*Marchello sniffs toward the pool.* The gate to the steps is still locked...'],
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
    needCode1: "*The dog sniffs at the patio portal, then trots off toward the REAL Marchello's collar...*",
    goPogonip: '*The dog stares at the glowing portal on the patio. It is open now!*',
    needCode2: '*The dog sits by the gate south of the pool and waits. Did you solve the riddle?*',
    goFinale: '*The dog noses the open gate. The steps go down toward the creek.*',
    done: '*The dog looks toward the creek fence. Something is waiting there.*',
  },

  /** Order follows the brief. Only Pogonip is playable in v1. */
  /**
   * Chapters in date order (confirmed). `when` shows under the portal's name; left out where the date isn't confirmed.
   * In the yard: UCSC and Pogonip on the patio, the rest on the lawn reading left to right, top row then bottom row.
   */
  chapters: [
    { id: 'ucsc', title: 'UCSC', subtitle: 'Where they met', when: 'Sep 2023' },
    { id: 'pogonip', title: 'Pogonip', subtitle: 'The night walk', when: 'Oct 2023' },
    { id: 'river', title: 'Sacramento River', subtitle: 'Boating', when: '' },
    { id: 'oregon', title: 'Oregon', subtitle: 'Road trip', when: 'Aug 2024' },
    { id: 'boise', title: 'Boise', subtitle: 'Dog-sitting Buster', when: '' },
    { id: 'yosemite', title: 'Yosemite', subtitle: 'Half Dome cables', when: 'Aug 2025' },
    { id: 'sugarbowl', title: 'Sugar Bowl', subtitle: 'Skiing', when: 'Dec 2025' },
    { id: 'montenegro', title: 'Montenegro', subtitle: 'Bobotov Kuk', when: 'July 31' },
    { id: 'florida', title: 'Florida', subtitle: 'The Everglades', when: '' },
  ],

  /**
   * Bonus chapters. 'afterFinale' = unlocks once the hunt is finished, 'open' = always open, 'soon' = coming soon.
   */
  bonus: {
    ucsc: 'afterFinale' as 'afterFinale' | 'open' | 'soon',
    river: 'afterFinale' as 'afterFinale' | 'open' | 'soon',
    sugarbowl: 'afterFinale' as 'afterFinale' | 'open' | 'soon',
    yosemite: 'afterFinale' as 'afterFinale' | 'open' | 'soon',
    boise: 'afterFinale' as 'afterFinale' | 'open' | 'soon',
    oregon: 'afterFinale' as 'afterFinale' | 'open' | 'soon',
    montenegro: 'afterFinale' as 'afterFinale' | 'open' | 'soon',
    florida: 'afterFinale' as 'afterFinale' | 'open' | 'soon',
  },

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
      { id: 'brookings', day: 8, date: 'Aug 9', name: 'Natural Bridges · Brookings', lat: 42.19, lon: -124.36, text: 'The coast drive past Natural Bridges, and an acai bowl in the truck.',
        m: { pic: 'acai', steps: [{ act: 'tap', n: 4, say: 'Acai bowl in the truck (tap E).' }] } },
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
   * PLACEHOLDER: Buster's coat color is a guess (fawn); change busterCoat if it's wrong.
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
      text: "July 31, around 5:30 am. His family and his cousin's family from Russia, and the first group on the trail that day.",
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
      text: 'Right before the park closed. The man at the gate let them in, so: hurry!',
    },
    gateWave: '*waves you in*',
    gateLabel: 'the man at the gate',
    howTo: 'Walk the path and look closer at anything in the water (E). Find one whole alligator before closing.',
    eyes: 'Eyes! Just eyes.',
    tail: 'A tail! Just a tail.',
    heron: 'A heron. Not an alligator.',
    turtle: 'A turtle. Cute, but not an alligator.',
    keepGoing: 'Keep walking...',
    himExcited: ['*SO excited*', 'alligators!!', '*points at everything*'],
    elsieExcited: '*excited too (a bit less)*',
    full: 'A whole alligator, right there in the water!',
    turnBack: 'Turn back to the gate.',
    closing: 'Closing time!',
    endCard: 'Eyes, a couple of tails, and one whole alligator. Then back to the gate.',
  },

  boise: {
    busterCoat: 0xd8b48a,
    introCard: { title: 'Boise', text: 'Dog-sitting Buster, the French Bulldog. Buster has a lot to say.' },
    busterGreeting: ['*Buster snorts.* Hello. I am Buster. I will be your guide.', 'Yes, I can talk. Long story. Very dramatic.'],
    busterIdle: ['*snort*', 'I am a good boy. Officially.', 'Is it treat time? It feels like treat time.', 'Follow me. I know everything.'],
    phoneHint: 'Answer the FaceTime call',
    callTitle: 'FaceTime',
    brother: 'his brother',
    /**
     * Confirmed: he was on FaceTime with Elsie while sitting next to his brother. Elsie had an AI talk as Buster.
     * When his brother asked how Buster learned to talk, "Buster" said he was struck by lightning.
     * Everything else in the call (Buster's first lines, the narration) is written for the game.
     */
    callIntro: 'He is calling on FaceTime, sitting next to his brother. You have Buster... and an AI that can talk like a dog.',
    script: [
      { q: '*The call connects. Buster is on camera.*', options: ['Woof. I mean: hello.', 'Bark bark. Just kidding. Hi.', '*snort* Good evening.'] },
      { q: '*They are both staring at the screen.*', options: ['I enjoy long naps and short walks.', 'My favorite food is everything.', 'Please put the camera on my good side.'] },
      { q: '*His brother asks how Buster learned to talk.*', options: ['Tell him about the lightning.'] },
    ],
    lightning: 'I was struck by lightning.',
    brotherAfter: '',
    driveCard: { title: 'To the range', text: 'Off in the blue Kia Seltos.' },
    rangeIntro: 'Paper targets only! Click (or tap) the targets as they pop up. Hit 10.',
    rangeDone: 'Nice shooting!',
    burgers: 'And then: really good burgers.',
    endCard: 'A talking French Bulldog, a lightning strike, and burgers. Again.',
  },

  /**
   * Yosemite. Confirmed: multi-day trip camping at Upper Pines Campground; Half Dome on Aug 22 (year to confirm).
   * The running joke and goal was to see a bear. Entering the park they saw a bear in the back of a ranger's truck.
   * One night a ranger warned a bear was about 100 feet away and people around the campground shouted "hey bear".
   * The Half Dome cables were scary. Lines below are written for the game (PLACEHOLDER tone).
   */
  yosemite: {
    introCard: { title: 'Yosemite', text: 'Upper Pines Campground. The goal of the whole trip: see a bear.' },
    truckBear: 'Bear spotted! (In the back of a ranger\'s truck. It counts. Technically.)',
    ranger: 'Ranger',
    rangerLines: ['Evening, folks. Heads up: there is a bear about 100 feet that way.', 'Keep your food in the bear box, and make some noise if it comes close.'],
    heyBearHint: 'Press H (or the button) to shout "hey bear!"',
    heyBear: 'HEY BEAR!',
    campers: ['hey bear!', 'HEY BEAR!', 'hey beeeear!', 'hey bear! (lol)'],
    bearCounter: 'Bears seen',
    sleep: 'Crawl into the tent',
    morning: 'August 22. Half Dome day.',
    cablesIntro: 'The cables. Alternate A and D (or tap left and right) to pull yourself up. Rest on the wooden boards. Don\'t look down.',
    lookDown: "don't look down. don't look down.",
    summit: 'The top of Half Dome!',
    endCard: 'Still no bear (well, one, technically). But the cables? Done.',
  },

  /**
   * Sugar Bowl. Confirmed: Dec 28, 2025, a day trip with his friend Arkhip, driving up from the river house.
   * Elsie is the best skier of the three; it was his first time and he fell a lot, getting stuck in powder while the
   * others waited. The best part was skiing through the trees; the first time he went in he screamed. Elsie was
   * really sick that day and skied anyway. Lines are written for the game (PLACEHOLDER tone).
   */
  sugarbowl: {
    introCard: { title: 'Sugar Bowl', text: 'December 28, 2025. A day trip up to the snow with Arkhip.' },
    howTo: 'You are the expert. Steer with A / D or the arrow keys (tap left or right on a phone). Wait for the others when they fall!',
    sickNote: 'Feeling sick today. Skiing anyway.',
    himStuck: ['Stuck in the powder again!', 'Little help?', 'I am fine! I am fine.', 'Why is the snow so deep?'],
    wait: 'Wait for him...',
    arkhip: 'Arkhip',
    treesSign: 'Tree run →',
    scream: 'AAAAAAH!',
    treeToast: 'Into the trees! Faster than he expected.',
    endCard: 'The best part was skiing through the trees.',
  },

  /**
   * Sacramento River. Confirmed: the river house belongs to Elsie's parents, on Georgiana Slough in Isleton;
   * wood deck with a cable railing, a ramp down to a floating dock, reeds and trees on the far bank.
   * Elsie's parents, her sister Ruby, and Nola and Marchello were there. Malibu wake boat: white with sparkly
   * blue sides and a black tower. He jumped off the dock into the river, then they went wake surfing,
   * both fell, then ate burgers. Lines below are written for the game (PLACEHOLDER tone).
   */
  river: {
    introCard: { title: 'Sacramento River', text: 'Golden hour at the river house on Georgiana Slough.' },
    family: { mom: 'Mom', dad: 'Dad', ruby: 'Ruby' } as Record<string, string>,
    familyLines: {
      mom: ['*Mom waves from the deck.*'],
      dad: ['*Dad points at the boat.* Ready when you are!'],
      ruby: ['*Ruby grins.* You are going to fall. Everyone falls.'],
    } as Record<string, string[]>,
    himDock: [{ who: 'him', text: 'Okay. Here goes!' }],
    jumpToast: 'He jumped off the dock into the river!',
    afterJump: [{ who: 'him', text: 'The water is great! Kind of.' }],
    boardBoat: 'Climb aboard the boat',
    surfIntro: 'Wake surfing! Keep your balance on the wave with A / D (or the arrow keys). Tap left or right on a phone.',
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
      text: 'Move-in week. A new dorm room, a box of things to make it feel like home.',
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

  code1Screen: {
    title: 'The Pogonip portal',
    prompt: 'The portal hums but stays shut. Enter the code from envelope 1.',
  },
  code2Screen: {
    title: 'The garden gate',
    prompt: 'A gate blocks the steps down toward the creek. Enter the code from envelope 2.',
  },
  code3Screen: {
    title: 'Halfway down',
    prompt: 'Enter the code from envelope 3 to keep going.',
  },

  gate: {
    lockedEarly: ['A gate blocks the steps down into the trees. It is locked tight.', 'Maybe the stars know something about it.'],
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
    /** His happy chatter on the way there (game-written, PLACEHOLDER tone). */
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

  /**
   * PLACEHOLDER: riddle that points to envelope 2 in the real yard.
   * Location still to be decided. Replace the text below.
   */
  riddle2: {
    title: 'A riddle',
    text: 'PLACEHOLDER RIDDLE\n(where envelope 2 is hidden)\nWrite the real riddle in src/config/content.ts',
    after: 'Find envelope 2 in the real yard, then come back and open the gate by the pool.',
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
    /** PLACEHOLDER: hint for envelope 3 in the real yard. */
    halfway: {
      title: 'Halfway down',
      text: 'PLACEHOLDER HINT\n(where envelope 3 is hidden)\nWrite it in src/config/content.ts',
    },
    bottom: 'The fence by the creek. The dogs all sit down and look at you.',
    /** PLACEHOLDER: he will write the final message himself. */
    finalTitle: 'You made it.',
    finalMessage: 'PLACEHOLDER: final message goes here.',
    finalCall: 'Now go to the REAL fence by the creek.',
  },

  /** Constellation puzzle chat (game-written, PLACEHOLDER: edit freely). */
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
