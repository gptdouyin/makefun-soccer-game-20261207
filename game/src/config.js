// Streetlight Cup: every number that shapes the pitch, the teams and the match.
// One place to tune the game: sizes in canvas pixels, speeds in pixels per second,
// times in seconds. Nothing here loads anything from the network.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// The pitch sits inside a crowd stand. Goals open on the left and right ends.
export const PITCH = { x: 90, y: 90, w: 1100, h: 540 };
export const GOAL = { w: 26, h: 150 }; // depth and mouth height of each goal
export const LINE_W = 3;

export const MATCH_SECONDS = 120; // a 2:00 match
export const GOAL_BANNER_SECONDS = 2.6; // celebration pause after a goal
export const KICKOFF_FREEZE_SECONDS = 0.9; // players hold still after kickoff

// Players: radius, walk speed, sprint speed, stamina drain and refill.
export const PLAYER = {
  radius: 15,
  walk: 235,
  sprint: 330,
  staminaMax: 100,
  staminaDrain: 34,
  staminaRefill: 22,
  accel: 1900,
  kickCooldown: 0.45,
};

// The ball: radius, rolling friction, wall bounce, max speed after a shot.
export const BALL = {
  radius: 9,
  friction: 0.55, // velocity kept per second (exponential decay)
  wallBounce: 0.62,
  maxSpeed: 980,
  dribbleSpeed: 320,
  passSpeed: 560,
  shootSpeed: 860,
};

// Two original clubs. Home attacks to the right, away attacks to the left.
export const HOME = {
  name: 'Azure Tide',
  short: 'AZU',
  kit: '#2f7fe0',
  kitDark: '#17509e',
  trim: '#ffffff',
  socks: '#9cc4f5',
};

export const AWAY = {
  name: 'Crimson Ember',
  short: 'CRI',
  kit: '#e0453a',
  kitDark: '#9e241c',
  trim: '#ffd23e',
  socks: '#f5a49c',
};

// 5-a-side formations: [x, y] anchors as fractions of the pitch (0..1 across,
// 0..1 down). Index 0 is the goalkeeper, the rest are outfielders.
export const FORMATION = [
  [0.04, 0.5], // goalkeeper
  [0.3, 0.2],
  [0.28, 0.5],
  [0.3, 0.8],
  [0.52, 0.5],
];

// Colours for the ground, lines, stands and overlays.
export const COLORS = {
  grassA: '#2e8b47',
  grassB: '#27903f',
  grassLine: '#e8f2e9',
  stand: '#20242c',
  standSeat: '#3a4150',
  crowdDot: '#c8ccd4',
  hudBg: 'rgba(12, 16, 22, 0.88)',
  hudText: '#f2f5f7',
  hudAccent: '#ffc93e',
  bannerBg: 'rgba(12, 16, 22, 0.92)',
};
