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
   * Oregon road trip. Confirmed: Aug 2 to 9, 2024, in a Ford F-150 with a camper. A rattlesnake on a hike at
   * Smith Rock; Crater Lake was a big moment; a really good Swedish breakfast place in Portland. Photo pins (places
   * only): Oregon coast, Multnomah Falls, Silver Falls, Smith Rock, Crater Lake, the southern Oregon coast, the
   * redwoods, the Lake Shasta bridge, and a dinner near Santa Rosa.
   * PLACEHOLDER: pin positions for the generic places (coast, redwoods...) are approximate, and the stop order is
   * not set. Details will come from the 310 trip photos.
   */
  oregon: {
    introCard: { title: 'Oregon', text: 'August 2 to 9, 2024. A Ford F-150 with a camper, and a map full of pins.' },
    howTo: 'Drive the truck with WASD or the arrow keys (joystick on a phone). Stop at every pin.',
    pins: [
      { id: 'coast', name: 'Oregon coast', lat: 45.0, lon: -124.02, text: 'The Oregon coast.' },
      { id: 'portland', name: 'Portland', lat: 45.52, lon: -122.68, text: 'A really good Swedish breakfast place.' },
      { id: 'multnomah', name: 'Multnomah Falls', lat: 45.576, lon: -122.116, text: 'Multnomah Falls.' },
      { id: 'silver', name: 'Silver Falls', lat: 44.878, lon: -122.653, text: 'Silver Falls.' },
      { id: 'smith', name: 'Smith Rock', lat: 44.367, lon: -121.14, text: 'A rattlesnake on the hike!' },
      { id: 'crater', name: 'Crater Lake', lat: 42.945, lon: -122.109, text: 'Crater Lake. A big moment.' },
      { id: 'scoast', name: 'Southern Oregon coast', lat: 42.3, lon: -124.37, text: 'The southern Oregon coast.' },
      { id: 'redwoods', name: 'The redwoods', lat: 41.4, lon: -124.02, text: 'The redwoods.' },
      { id: 'shasta', name: 'Lake Shasta bridge', lat: 40.753, lon: -122.323, text: 'The Lake Shasta bridge.' },
      { id: 'santarosa', name: 'Near Santa Rosa', lat: 38.44, lon: -122.71, text: 'Dinner near Santa Rosa.' },
    ],
    allDone: 'Every pin on the map. More details will come from the photos.',
    endCard: 'Eight days, one truck with a camper, and a whole lot of Oregon.',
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
