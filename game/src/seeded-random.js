// Deterministic random numbers: every Embermere maze grows from a seed, so a
// level is the same maze for every player and every screenshot is repeatable.

export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function nextRandom() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function randomInt(random, low, highInclusive) {
  return low + Math.floor(random() * (highInclusive - low + 1));
}

export function shuffleInPlace(random, list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function pickRandom(random, list) {
  return list[Math.floor(random() * list.length)];
}
