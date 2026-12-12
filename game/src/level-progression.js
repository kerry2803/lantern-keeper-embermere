// The eight gardens of Embermere. Each level is harder for one stated reason,
// shown on screen before the run so the player knows what changed and why.

export const LEVELS = [
  {
    name: "Level 1 · The Gatehouse Hedge",
    reason: "Learn the lantern: reach the golden door",
    cols: 15, rows: 12, seed: 1101, parSeconds: 50,
    keys: 0, hammers: 0, snares: 0, wraiths: 0, gems: 6, lanternRadius: 4.2,
  },
  {
    name: "Level 2 · Bramble Court",
    reason: "A brass key guards the only way through",
    cols: 17, rows: 14, seed: 2202, parSeconds: 70,
    keys: 1, hammers: 0, snares: 0, wraiths: 0, gems: 8, lanternRadius: 4.0,
  },
  {
    name: "Level 3 · The Snare Walk",
    reason: "Mist snares steal five seconds each",
    cols: 19, rows: 15, seed: 3303, parSeconds: 85,
    keys: 1, hammers: 1, snares: 5, wraiths: 0, gems: 9, lanternRadius: 3.8,
  },
  {
    name: "Level 4 · Wraith Hollow",
    reason: "A fog wraith patrols the long corridor",
    cols: 21, rows: 17, seed: 4404, parSeconds: 100,
    keys: 1, hammers: 1, snares: 5, wraiths: 1, gems: 10, lanternRadius: 3.6,
  },
  {
    name: "Level 5 · The Drowned Maze",
    reason: "Your lantern shrinks; the map must remember",
    cols: 23, rows: 18, seed: 5505, parSeconds: 115,
    keys: 1, hammers: 2, snares: 7, wraiths: 1, gems: 12, lanternRadius: 2.9,
  },
  {
    name: "Level 6 · Two Keys, One Door",
    reason: "Two brass keys, and wraiths on both wings",
    cols: 25, rows: 20, seed: 6606, parSeconds: 130,
    keys: 2, hammers: 2, snares: 8, wraiths: 2, gems: 14, lanternRadius: 3.2,
  },
  {
    name: "Level 7 · The Keeper's Trial",
    reason: "Fast wraiths, thin oil, no short way home",
    cols: 27, rows: 21, seed: 7707, parSeconds: 150,
    keys: 2, hammers: 2, snares: 10, wraiths: 2, gems: 16, lanternRadius: 3.0,
    wraithSpeed: 1.35,
  },
  {
    name: "Level 8 · Dawn Over Embermere",
    reason: "The last hedge: every trick at once, then sunrise",
    cols: 29, rows: 23, seed: 8808, parSeconds: 180,
    keys: 2, hammers: 3, snares: 12, wraiths: 3, gems: 18, lanternRadius: 3.4,
    wraithSpeed: 1.2,
  },
];

export function levelByIndex(index) {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
}

export function starsForRun(seconds, parSeconds, wrongTurns) {
  if (seconds <= parSeconds && wrongTurns <= 2) return 3;
  if (seconds <= parSeconds * 1.5) return 2;
  return 1;
}
