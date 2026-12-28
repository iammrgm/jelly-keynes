// ============================================================
//  EVERYTHING YOU CAN CHANGE LIVES IN THIS FILE
//  Change a word, a number or a colour, then reload the game.
// ============================================================

export const GAME_NAME = 'Jelly Keynes';            // <- the game's name goes here
export const CREDIT = 'Made by Hannah and Thomas';

// ---- Colours ----
export const COLOURS = {
  sky: '#9adcf7', grass: '#86cf6f', road: '#555b6e', redway: '#c8674f', water: '#3fa9e0',
  alien: '#3fae3a', ufo: '#5fd04a', bus: '#2f55d4', jellyCake: '#f0364f', rocket: '#e8332a',
};
export const SHIRTS = ['#ff5a5f', '#ff9f1c', '#ffd23f', '#2ec4b6', '#3a86ff', '#b15cff'];
export const SKINS = ['#ffd9b8', '#eab68a', '#b97a50', '#7a4a2e'];

// ---- How wobbly everyone is: 0 = stiff, 1 = as wobbly as version 1 ----
export const WOBBLE = 0.3;

// ---- Hats and what they cost in coins ----
export const HATS = [
  { id: 'none', name: 'No hat', cost: 0 }, { id: 'cap', name: 'Cap', cost: 0 }, { id: 'party', name: 'Party hat', cost: 15 },
  { id: 'cow', name: 'Cow horns', cost: 30 }, { id: 'alien', name: 'Alien ears', cost: 50 }, { id: 'crown', name: 'Crown', cost: 100 },
  // these ones are free, but you have to find golden cows to unlock them
  { id: 'chef', name: 'Chef hat', cost: 0, cows: 2 }, { id: 'viking', name: 'Viking', cost: 0, cows: 5 }, { id: 'wizard', name: 'Wizard hat', cost: 0, cows: 8 }, { id: 'gold', name: 'Golden cow', cost: 0, cows: 12 },
];

// ---- Who you can be ----
export const CHARACTERS = [
  { id: 'person', name: 'Person' }, { id: 'cow', name: 'Cow' }, { id: 'bear', name: 'Bear' }, { id: 'penguin', name: 'Penguin' }, { id: 'robot', name: 'Robot' }, { id: 'alien', name: 'Nice alien' },
  // these ones are free, but you have to find jelly jars to unlock them
  { id: 'lion', name: 'Lion', jars: 10 }, { id: 'ghost', name: 'Ghost', jars: 25 }, { id: 'dino', name: 'Dinosaur', jars: 40 }, { id: 'unicorn', name: 'Unicorn', jars: 60 },
];

// ---- Pets follow you around and help to jelly the aliens ----
export const PETS = [
  { id: 'none', name: 'No pet', cost: 0 }, { id: 'duck', name: 'Duck', cost: 20 }, { id: 'dog', name: 'Puppy', cost: 40 }, { id: 'calf', name: 'Calf', cost: 60 }, { id: 'blob', name: 'Jelly blob', cost: 80 },
];

// ---- Paint for your bus, rocket, jets and kart. cows = how many golden cows you need ----
export const PAINTS = [
  { name: 'Normal', colour: '', cows: 0 }, { name: 'Pink', colour: '#ff6fb5', cows: 1 }, { name: 'Lime', colour: '#9be32b', cows: 3 }, { name: 'Purple', colour: '#8a4dff', cows: 6 }, { name: 'Black', colour: '#2a2d3a', cows: 9 }, { name: 'Gold', colour: '#ffc21f', cows: 12 },
];

// ---- Power ups. time = how many seconds they last ----
export const POWERS = {
  speed:  { name: 'Super speed',  colour: '#ffd23f', time: 12 },
  giant:  { name: 'Giant mode',   colour: '#ff5a5f', time: 14 },
  shield: { name: 'Bubble shield', colour: '#35c9f0', time: 15 },
  rapid:  { name: 'Rapid fire',   colour: '#b15cff', time: 12 },
  spring: { name: 'Super jump',   colour: '#7ed957', time: 15 },
};

// ---- Mini-games. time = the longest a game can last, in seconds ----
export const GAMES = {
  kart:   { name: 'Jelly karts',   about: 'Three laps round the grid roads. Grab power ups for a boost!', time: 170 },
  sky:    { name: 'Sky race',      about: 'Race the jets through the rings, high over the town.', time: 130 },
  battle: { name: 'Jelly battle',  about: 'Splat your friends for 3 points and aliens for 1.', time: 180 },
  ball:   { name: 'Football',      about: 'Red against blue at Stadium MK. Aliens fill the gaps.', time: 180 },
  pop:    { name: 'Balloon pop',   about: 'Pop the most balloons. Gold ones are worth 3.', time: 75 },
  tag:    { name: 'Tag',           about: 'Do not get caught! Needs two or more players.', time: 120, friends: true },
};

// ---- Sounds you can record yourself, on the Sounds page ----
export const SOUNDS = { jelly: 'Jelly cannon', splat: 'Splat', fart: 'Fart cushion', boing: 'Boing', honk: 'Bus horn', quack: 'Duck', moo: 'Cow', win: 'Winning' };

// ---- How long a day lasts, in seconds. About a third of it is night ----
export const DAY = 420;

// ---- Silly weapons. wait = seconds between goes, power = how hard it flings, size = how big the splat is ----
export const WEAPONS = {
  jelly:  { name: 'Jelly cannon',      colour: '#f0364f', wait: .35, power: 5,  size: 2.6 },
  fart:   { name: 'Fart cushion bomb', colour: '#c77dff', wait: 1.0, power: 15, size: 9 },
  glove:  { name: 'Boxing glove',      colour: '#ff7a1a', wait: .55, power: 22, size: 6 },
  bubble: { name: 'Bubble blaster',    colour: '#35c9f0', wait: .45, power: 3,  size: 2.2 },
  banana: { name: 'Banana boomerang',  colour: '#ffcf1f', wait: .9,  power: 13, size: 2 },
  snow:   { name: 'Snowball blaster',  colour: '#5bb8ff', wait: .16, power: 3,  size: 1.6 },   // freezes them solid
  duck:   { name: 'Homing duck',       colour: '#ffa800', wait: .8,  power: 17, size: 5 },     // chases the nearest alien
  plunger:{ name: 'Plunger gun',       colour: '#c4513a', wait: .5,  power: 26, size: 2 },     // yanks them into the sky
  disco:  { name: 'Disco bomb',        colour: '#ff4fd8', wait: 1.6, power: 8,  size: 13 },    // they cannot stop dancing
  cow:    { name: 'Cow launcher',      colour: '#4a4f63', wait: 1.1, power: 20, size: 6 },     // moo!
};

// ---- Vehicles. speed = top speed, turn = how sharply it steers ----
export const VEHICLES = {
  bus:    { name: 'Blue bus',     speed: 19, turn: 1.5, fire: 'HONK' },
  cake:   { name: 'Jelly cake',   speed: 22, turn: 1.9, fire: 'CAKE' },
  rocket: { name: 'Rocket racer', speed: 48, turn: 1.6, fire: 'LASER' },     // the fastest one!
  ufo:    { name: 'UFO',          speed: 27, turn: 2.4, fire: 'BEAM' },
  jet:    { name: 'Fighter jet',  speed: 62, turn: 1.5, fire: 'MEGA LASER' },
  jet2:   { name: 'Shadow jet',   speed: 68, turn: 1.7, fire: 'MEGA LASER' },
  jet3:   { name: 'Golden jet',   speed: 65, turn: 1.6, fire: 'MEGA LASER' },
  jet4:   { name: 'Bubblegum jet', speed: 65, turn: 1.6, fire: 'MEGA LASER' },
  coaster:{ name: 'Rollercoaster', speed: 24, turn: 0, fire: 'WHEEE' },
  taxi:   { name: 'Taxi',         speed: 27, turn: 1.8, fire: 'HONK' },
  police: { name: 'Police car',   speed: 36, turn: 1.8, fire: 'NEE NAW' },
  kart1:  { name: 'Jelly kart',   speed: 31, turn: 2.1, fire: 'BOOST' }, kart2: { name: 'Jelly kart', speed: 31, turn: 2.1, fire: 'BOOST' }, kart3: { name: 'Jelly kart', speed: 31, turn: 2.1, fire: 'BOOST' }, kart4: { name: 'Jelly kart', speed: 31, turn: 2.1, fire: 'BOOST' },
};

export const ALIENS = { howMany: 10, speed: 3.6, coins: 3 };

// ---- Real places in Milton Keynes ----
export const PLACES = {
  station:  { name: 'Milton Keynes Central', fact: 'The railway station opened in 1982.' },
  cows:     { name: 'The Concrete Cows',     fact: 'Artist Liz Leyh made them in 1978.' },
  centre:   { name: 'centre:mk',             fact: 'The giant shopping centre opened in 1979.' },
  point:    { name: 'The Point',             fact: 'The UK\'s first multiplex cinema, opened in 1985.' },
  xscape:   { name: 'Xscape',                fact: 'You can ski on real snow in here.' },
  pyramid:  { name: 'The Light Pyramid',     fact: 'It glows at the top of Campbell Park.' },
  pagoda:   { name: 'The Peace Pagoda',      fact: 'It stands beside Willen Lake.' },
  stadium:  { name: 'Stadium MK',            fact: 'The home of MK Dons. Try to score a goal!' },
  airfield: { name: 'Cranfield Airport',     fact: 'An RAF base in the Second World War. Jets are parked here!' },
  gullivers:{ name: 'Gulliver\'s Land',     fact: 'Bounce on the trampolines and ride the rollercoaster!' },
  windmill: { name: 'Bradwell Windmill',    fact: 'Its sails once turned to grind flour.' },
  rose:     { name: 'The MK Rose',          fact: 'A ring of stone pillars in Campbell Park.' },
  buszy:    { name: 'The Buszy',            fact: 'An old bus station that became a skate park.' },
  theatre:  { name: 'Milton Keynes Theatre', fact: 'Musicals, plays and pantomimes are all on here.' },
  trees:    { name: 'The Tree Cathedral',   fact: 'Trees planted in the shape of Norwich Cathedral.' },
  university:{ name: 'The Open University', fact: 'Its students learn from home, all over the world.' },
  museum:   { name: 'Milton Keynes Museum', fact: 'It is on an old Victorian farm.' },
  home:     { name: 'Your house',            fact: 'Go inside! You can buy furniture and move it about.' },
  stony:    { name: 'Stony Stratford',       fact: 'People say "cock and bull stories" come from its two old inns.' },
  wolverton:{ name: 'Wolverton',             fact: 'Trains have been built and mended here since 1838.' },
  newport:  { name: 'Newport Pagnell',       fact: 'This market town is much older than Milton Keynes.' },
  linford:  { name: 'Linford Wood',          fact: 'An ancient wood in the middle of the city.' },
  bowl:     { name: 'The National Bowl',     fact: 'Huge outdoor concerts have been held here.' },
  furzton:  { name: 'Furzton Lake',          fact: 'A lovely spot for a paddle.' },
  caldecotte:{ name: 'Caldecotte Lake',      fact: 'Look for the windmill beside the water.' },
  safari:   { name: 'Woburn Safari Park',    fact: 'Lions, giraffes and elephants, just down the road.' },
  kingston: { name: 'The robot depot',       fact: 'Little delivery robots really do roll round Milton Keynes.' },
  raceway:  { name: 'Jelly Raceway',         fact: 'Made up for this game. How fast can you go round?' },
  factory:  { name: 'The Jelly Factory',     fact: 'Made up for this game. Go in and climb to the top!' },
  crash:    { name: 'The Crash Site',        fact: 'Made up for this game. We hope.' },
  manor:    { name: 'Spooky Manor',          fact: 'Made up for this game. Are you brave enough to go in?' },
  bletchley:{ name: 'Bletchley Park',        fact: 'Codebreakers worked here in the Second World War.' },
};

// ---- The estates round the outside, from top left to bottom right.
// h = houses, c = city, w = woods, f = farm, p = park, k = warehouses. The others are special places. ----
export const ESTATES = [
  [['Stony Stratford', 'stony'], ['Wolverton', 'wolverton'], ['New Bradwell', 'h'], ['Great Linford', 'f'], ['Giffard Park', 'p'], ['Blakelands', 'h'], ['The Jelly Factory', 'factory'], ['Newport Pagnell', 'newport'], ['The Crash Site', 'crash']],
  [['Wolverton Mill', 'h'], ['Stacey Bushes', 'c'], ['Bradwell Common', 'h'], ['Linford Wood', 'linford'], ['Neath Hill', 'h'], ['Pennyland', 'c'], ['Jelly Raceway', 'raceway'], ['Willen Park', 'h'], ['Moulsoe Fields', 'f']],
  [['Calverton Fields', 'f'], ['Two Mile Ash', 'h'], 0, 0, 0, 0, ['Broughton', 'h'], ['Oakgrove', 'w'], ['Brooklands', 'h']],
  [['Hazeley Wood', 'w'], ['Lodge Lake', 'p'], 0, 0, 0, 0, ['Monkston', 'c'], ['Kingston', 'k'], ['Magna Park', 'k']],
  [['Furzton', 'lake'], ['Shenley Church End', 'h'], 0, 0, 0, 0, ['Kents Hill', 'p'], ['Walnut Tree', 'h'], ['Wavendon Wood', 'w']],
  [['Tattenhoe', 'h'], ['The National Bowl', 'bowl'], ['Denbigh', 'c'], ['Fenny Stratford', 'h'], ['Simpson Fields', 'f'], ['Walton', 'h'], ['Browns Wood', 'h'], ['Old Farm Park', 'w'], ['Spooky Manor', 'manor']],
  [['Howe Park Wood', 'w'], ['Westcroft', 'h'], ['Emerson Valley', 'h'], ['Blue Lagoon', 'w'], ['Water Eaton', 'h'], ['Caldecotte', 'caldecotte'], ['Bow Brickhill', 'f'], ['Woburn Safari Park', 'safari'], ['Woburn Safari Park', 'safari']],
];

// ---- Jobs you can start from the big map ----
export const JOBS = {
  taxi:  { name: 'Taxi driver',   about: 'Four trips. Be quick for a tip!' },
  post:  { name: 'Post round',    about: 'Take parcels to eight houses.' },
  photo: { name: 'Photo safari',  about: 'Take a picture of every kind of animal.' },
  race:  { name: 'Time trial',    about: 'Three laps of the Jelly Raceway, as fast as you can.' },
};

// ---- Stickers. what = the thing we count, need = how many ----
const st = (id, name, how, what, need, colour) => ({ id, name, how, what, need, colour });
export const STICKERS = [
  st('s1', 'First splat', 'Splat an alien', 'splat', 1, '#ffd23f'), st('s2', 'Splat machine', 'Splat 100 aliens', 'splat', 100, '#ff9f8a'), st('s3', 'Alien nightmare', 'Splat 500 aliens', 'splat', 500, '#ff8fc4'),
  st('m1', 'Getting started', 'Finish 5 missions', 'story', 5, '#ffd23f'), st('m2', 'Hero', 'Finish 18 missions', 'story', 18, '#8fe08a'), st('m3', 'Legend', 'Finish the whole story', 'story', 26, '#ffc21f'),
  st('p1', 'Tourist', 'Find 10 places', 'places', 10, '#8fd8ff'), st('p2', 'Tour guide', 'Find every place', 'places', Object.keys(PLACES).length, '#ffc21f'), st('a1', 'Explorer', 'Visit 15 areas', 'areas', 15, '#8fe08a'), st('a2', 'I know Milton Keynes', 'Visit every area', 'areas', 51, '#ffc21f'),
  st('g1', 'Golden moo', 'Find a golden cow', 'gold', 1, '#ffd23f'), st('g2', 'Cow collector', 'Find all 12 golden cows', 'gold', 12, '#ffc21f'), st('j1', 'Sweet tooth', 'Find 5 jelly jars', 'jars', 5, '#ff8fc4'), st('j2', 'Jelly belly', 'Find 30 jelly jars', 'jars', 30, '#ff8fc4'), st('j3', 'Jelly royalty', 'Find all 60 jelly jars', 'jars', 60, '#ffc21f'),
  st('r1', 'Knock knock', 'Go inside a building', 'rooms', 1, '#ffd23f'), st('r2', 'Nosy', 'Go inside 10 buildings', 'rooms', 10, '#8fd8ff'), st('r3', 'I have been everywhere', 'Go inside all 23 buildings', 'rooms', 23, '#ffc21f'), st('n1', 'Good neighbour', 'Say hello to 12 neighbours', 'met', 12, '#8fe08a'),
  st('f1', 'New sofa', 'Put furniture in your house', 'furniture', 1, '#ffd23f'), st('f2', 'Dream home', 'Have 20 things in your house', 'furniture', 20, '#8fd8ff'), st('b1', 'Burger flipper', 'Serve 5 customers', 'burgers', 5, '#ffb86b'), st('b2', 'Top chef', 'Serve 40 customers', 'burgers', 40, '#ffc21f'),
  st('x1', 'Snow bunny', 'Slide down the snow slope', 'slides', 1, '#8fd8ff'), st('x2', 'Snow star', 'Slide down 15 times', 'slides', 15, '#8fd8ff'), st('c1', 'Code breaker', 'Crack a secret code', 'codes', 1, '#8fe08a'), st('c2', 'Super brain', 'Crack 10 secret codes', 'codes', 10, '#ffc21f'), st('d1', 'Dancing star', 'Copy 30 dance moves', 'dances', 30, '#ff8fc4'), st('q1', 'Quiz whizz', 'Get 15 quiz questions right', 'quiz', 15, '#c8a8ff'),
  st('e1', 'Top of the jelly', 'Climb to the top of the Jelly Factory', 'climbs', 1, '#ff9f8a'), st('e2', 'Ghost hunter', 'Splat 25 ghosts', 'ghosts', 25, '#c8a8ff'),
  st('t1', 'Beep beep', 'Take 4 people in your taxi', 'fares', 4, '#ffd23f'), st('t2', 'Best cab in town', 'Take 25 people in your taxi', 'fares', 25, '#ffc21f'), st('o1', 'Special delivery', 'Deliver 8 parcels', 'parcels', 8, '#ffb86b'), st('o2', 'Post person', 'Deliver 60 parcels', 'parcels', 60, '#ffc21f'), st('h1', 'Say cheese', 'Photograph 6 animals', 'photos', 6, '#8fe08a'), st('l1', 'Racing driver', 'Finish a time trial', 'trials', 1, '#ff9f8a'),
  st('v1', 'Road trip', 'Drive 10 kilometres', 'drive', 10000, '#8fd8ff'), st('v2', 'Around the world', 'Drive 100 kilometres', 'drive', 100000, '#ffc21f'), st('k1', 'Pilot', 'Fly for 5 minutes', 'fly', 300, '#8fd8ff'), st('w1', 'Good sport', 'Finish 5 mini-games', 'games', 5, '#8fe08a'), st('z1', 'Best friends', 'Get all the pets', 'pets', 5, '#ff8fc4'),
];

// ---- What you can buy for your house: model, name, price ----
export const FURNITURE = [
  ['rug_oval_A', 'Oval rug', 5], ['rug_rectangle_stripes_A', 'Stripy rug', 5], ['cactus_small_A', 'Tiny cactus', 5], ['chair_A', 'Chair', 8], ['chair_stool', 'Stool', 6], ['lamp_standing', 'Tall lamp', 10], ['table_low', 'Coffee table', 12], ['table_medium', 'Table', 15], ['cactus_medium_A', 'Big cactus', 12], ['armchair_pillows', 'Armchair', 20], ['couch_pillows', 'Sofa', 30], ['bed_single_A', 'Small bed', 25], ['bed_double_B', 'Big bed', 40], ['cabinet_medium_decorated', 'Cupboard', 25], ['shelf_A_big', 'Shelves', 20], ['table_medium_long', 'Long table', 25],
];

// ---- What the neighbours say ----
export const CHATTER = [
  'Have you seen an alien in a shopping trolley? No? Me neither.', 'I counted the roundabouts once. I got dizzy.', 'There is a jelly jar in every single area. Look for the pink light!', 'My cousin is a Concrete Cow.', 'Get to the top of the Jelly Factory. It is worth it!', 'The rocket racer is parked near the shopping centre.', 'Ring the bell in Spooky Manor. I dare you.', 'I like your hat. Or your hair. Is it a hat?', 'The delivery robots are very polite.', 'Golden cows are shy. Look behind things!', 'If you slide down the snow slope, steer round the snowmen.', 'Please stop firing jelly at my windows.',
];
