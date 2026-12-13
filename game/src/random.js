// A small seeded random number generator (mulberry32): the same seed always
// builds the same mountain, which is what makes a run — and a screenshot
// scene — repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [0, n) from the seeded stream. */
export function randInt(random, n) {
  return Math.floor(random() * n);
}

/** Pick one entry of `list` from the seeded stream. */
export function pick(random, list) {
  return list[randInt(random, list.length)];
}
