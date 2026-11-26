/**
 * Real trip photos (public/assets/photos): copies at ~1100 px with all metadata (EXIF, GPS) stripped.
 * The originals stay on the Mac and are never committed. Shown as photo cards right after the moment they belong to,
 * and kept in the bag so she can look at them again. Captions only say what the photo shows (from the photo index
 * and the brief); place names from GPS are "likely".
 */

export interface TripPhoto {
  id: string;
  file: string;
  title: string;
  caption: string;
}

const P = (id: string, title: string, caption: string): TripPhoto => ({ id, file: `assets/photos/${id}.jpg`, title, caption });

/** Photo walls at the end of a chapter: every photo from these moments. */
export const PHOTO_WALLS: Record<string, { title: string; keys: string[] }> = {
  florida: { title: 'Florida, August 2025', keys: ['florida:miami', 'florida:wynwood', 'florida:concert', 'florida:path', 'florida:gator', 'florida:manatee'] },
  yosemite: { title: 'Yosemite, August 2025', keys: ['yosemite:mist', 'yosemite:cables', 'yosemite:summit', 'yosemite:bearhat', 'yosemite:tunnelview', 'yosemite:taft', 'yosemite:cloudsrest', 'yosemite:tenaya'] },
};

/** Photos for each moment in the game, shown in order. */
export const PHOTOS: Record<string, TripPhoto[]> = {
  // ---- Oregon (Aug 2 to 9, 2024), keyed by stop id ----
  'oregon:shasta': [P('or-shasta-bridge', 'Aug 2 · Shasta Lake', 'Driving over Shasta Lake.'), P('or-shasta-cave', 'Aug 2 · Lake Shasta Caverns', 'Inside the caverns.')],
  'oregon:mossbrae': [P('or-mossbrae', 'Aug 2 · Dunsmuir', 'Hedge Creek falls, on the way to Mossbrae.')],
  'oregon:camp': [P('or-camp-dinner', 'Aug 2 · Camp', 'Steak dinner at the lake camp.'), P('or-chipmunk', 'Aug 3 · Camp, morning', 'The tiny chipmunk.')],
  'oregon:crater': [P('or-crater-rim', 'Aug 3 · Crater Lake', 'At the rim.'), P('or-crater-swim', 'Aug 3 · Cleetwood Cove', 'Climbing into Crater Lake.')],
  'oregon:diamond': [P('or-diamond', 'Aug 3 · Diamond Lake', 'Sunset at camp.')],
  'oregon:bend': [P('or-bend', 'Aug 4 · Bend', 'Breakfast in Bend.')],
  'oregon:bluepool': [P('or-bluepool', 'Aug 4 · Tamolitch Blue Pool', 'The Blue Pool.')],
  'oregon:smith': [P('or-rattlesnake', 'Aug 4 · Smith Rock', 'The rattlesnake, half hidden in the dry grass.'), P('or-smith-hole', 'Aug 4 · Smith Rock', 'Inside a hole in the rock.')],
  'oregon:silver': [P('or-silver', 'Aug 5 · Silver Falls', 'Behind the waterfall.')],
  'oregon:eagle': [P('or-punchbowl', 'Aug 6 · Punch Bowl Falls', 'Punch Bowl Falls, on the Eagle Creek trail.')],
  'oregon:tunnel': [P('or-eagle-falls', 'Aug 6 · Eagle Creek trail', 'Up the Eagle Creek trail.')],
  'oregon:multnomah': [P('or-multnomah', 'Aug 6 · Multnomah Falls', 'Under Multnomah Falls.')],
  'oregon:portland': [P('or-broder', 'Aug 7 · Broder Cafe', 'Aebleskiver with lemon curd and jam.')],
  'oregon:cannon': [P('or-haystack', 'Aug 7 · Cannon Beach', 'Haystack Rock.'), P('or-hugpoint', 'Aug 7 · Hug Point', 'The waterfall on the beach.')],
  'oregon:kiwanda': [P('or-kiwanda', 'Aug 8 · Cape Kiwanda', 'A foggy dune.'), P('or-seastars', 'Aug 8 · Tide pools', 'Sea stars.')],
  'oregon:depoe': [P('or-depoe', 'Aug 8 · Depoe Bay', 'The harbor.')],
  'oregon:dunes': [P('or-atv', 'Aug 8 · Oregon Dunes', 'ATV riding on the dunes.')],
  'oregon:brookings': [P('or-natbridges', 'Aug 9 · Natural Bridges', 'Natural Bridges.'), P('or-oatmeal', 'Aug 9 · Brookings', 'Oatmeal in the truck.')],
  'oregon:redwoods': [P('or-redwood', 'Aug 9 · The redwoods', 'Under a fallen redwood.')],
  'oregon:confusion': [P('or-confusion', 'Aug 9 · Confusion Hill', 'The tilted house.'), P('or-shoehouse', 'Aug 9 · Confusion Hill', 'The Shoe House.')],
  'oregon:santarosa': [P('or-santarosa', 'Aug 9 · Santa Rosa', 'Dinner.')],

  // ---- Boise (June 16 to 23, 2025) ----
  'boise:kia': [P('bo-kia', 'Jun 16 · Pillars of Rome', 'The blue SUV under the rock walls.')],
  'boise:range': [P('bo-range', 'Jun 23 · The range', 'At the indoor range.'), P('bo-rifle', 'Jun 23 · The range', 'The rifle case.')],
  'boise:burgers': [P('bo-burgers', 'Jun 20 · Downtown Boise', 'Burgers and fries.')],
  'boise:roastere': [P('bo-roastere', 'Jun 21 · The Roastere', 'The coffee shop.')],
  'boise:shoshone': [P('bo-shoshone', 'Jun 22 · Shoshone Falls', 'Shoshone Falls.')],
  'boise:behind': [P('bo-perrine', 'Jun 22 · Perrine Coulee Falls', 'Behind the waterfall.'), P('bo-cave-selfie', 'Jun 22 · Perrine Coulee Falls', 'In the cave behind it.')],
  'boise:blueheart': [P('bo-kayak', 'Jun 22 · Thousand Springs', 'Kayaking past the springs.'), P('bo-blueheart', 'Jun 22 · Blue Heart Springs', 'Clear turquoise water.')],

  // ---- Florida (Aug 11 to 17, 2025) ----
  'florida:gator': [P('fl-gator', 'Aug 17 · Everglades, Shark Valley', 'A whole alligator in the water.'), P('fl-gator-selfie', 'Aug 17 · Everglades, Shark Valley', 'The selfie with the alligator.')],
  'florida:path': [P('fl-path', 'Aug 17 · Shark Valley', 'The path, right before the park closed.')],
  'florida:manatee': [P('fl-manatee', 'Kayaking with manatees', 'The yellow kayak.')],
  'florida:miami': [P('fl-miami', 'Aug 15 · Miami Beach', 'Sunset on Miami Beach.'), P('fl-miami-sky', 'Aug 15 · Miami Beach', 'The sky that evening.')],
  'florida:wynwood': [P('fl-wynwood', 'Aug 16 · Wynwood', 'The murals.')],
  'florida:concert': [P('fl-concert', 'Aug 16 · Hard Rock Stadium', 'The Weeknd concert.')],

  // ---- Yosemite (Aug 21 to 24, 2025) ----
  'yosemite:mist': [P('yo-mist-selfie', 'Aug 22 · Mist Trail', 'Early on the Mist Trail, by Vernal Fall.'), P('yo-nevada', 'Aug 22 · Nevada Fall', 'Nevada Fall.')],
  'yosemite:cables': [P('yo-cables', 'Aug 22 · Half Dome', 'The cables.')],
  'yosemite:summit': [P('yo-summit', 'Aug 22 · Half Dome', 'On top of Half Dome.')],
  'yosemite:bearhat': [P('yo-bearhat', 'Aug 23 · The village store', 'Bear hats.')],
  'yosemite:tunnelview': [P('yo-tunnelview', 'Aug 23 · Tunnel View', 'Tunnel View.')],
  'yosemite:taft': [P('yo-taft', 'Aug 23 · Taft Point', 'Taft Point.')],
  'yosemite:cloudsrest': [P('yo-cloudsrest', 'Aug 24 · Clouds Rest', 'The summit of Clouds Rest.')],
  'yosemite:tenaya': [P('yo-tenaya', 'Aug 24 · Tenaya Lake', 'Tenaya Lake.')],

  // ---- Sugar Bowl (Dec 28, 2025) ----
  'sugarbowl:chairlift': [P('sb-chairlift', 'Dec 28 · Sugar Bowl', 'On the chairlift, all three of them.')],

  // ---- Montenegro (Jul 25 to Aug 6, 2025) ----
  'mne:dog': [P('mn-dog', 'Jul 31 · Bobotov Kuk', 'The dog.')],
  'mne:fog': [P('mn-fog', 'Jul 31 · Bobotov Kuk', 'The foggy start.')],
  'mne:summit': [P('mn-summit', 'Jul 31 · The summit', 'At the top, above a sea of clouds.'), P('mn-summit-dog', 'Jul 31 · The summit', 'The dog, lying in the rocks.')],
  'mne:sign': [P('mn-sign', 'Jul 31 · On the way down', 'The Surutka / Bobotov Kuk sign.')],
  'mne:raft': [P('mn-raft', 'Jul 30 · Tara River', 'Rafting.')],
  'mne:zipline': [P('mn-zipline', 'Jul 31 · Tara canyon', 'The canyon at the bridge.')],
  'mne:bluecave': [P('mn-bluecave', 'Aug 2 · Blue Cave', 'Into the Blue Cave.')],
  'mne:cablecar': [P('mn-cablecar', 'Aug 3 · Cable car', 'Sunset over the bay.'), P('mn-kotor-night', 'Aug 3 · Kotor', 'City lights at night.')],
};
