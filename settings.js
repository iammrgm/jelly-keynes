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
  bletchley:{ name: 'Bletchley Park',        fact: 'Codebreakers worked here in the Second World War.' },
};
