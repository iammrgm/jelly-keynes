// ============================================================
//  EVERYTHING YOU CAN CHANGE LIVES IN THIS FILE
//  Change a word, a number or a colour, then reload the game.
// ============================================================

export const GAME_NAME = 'Jelly Keynes';            // <- the game's name goes here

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
];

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
  bletchley:{ name: 'Bletchley Park',        fact: 'Codebreakers worked here in the Second World War.' },
};
