// Seeded random numbers (mulberry32). Screenshot scenes and the crowd use a
// fixed seed so the same shot always renders the same frame.
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick a value in [min, max) from a seeded generator.
export function range(random, min, max) {
  return min + random() * (max - min);
}

// A stable crowd: one seeded generator fills the stands once per scene.
export function crowdSeed(shot) {
  const seeds = { start: 11, play: 23, goal: 37, end: 51 };
  return seeds[shot] ?? 7;
}
