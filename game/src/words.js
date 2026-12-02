// The word ladders. Each ladder is a small graph of plain 4-letter words written for this
// game (common English words, no dictionary copied): two words are linked when they differ in
// exactly one letter. The world finds the shortest path to the target by breadth-first search,
// so the SAFE pick is always the next word on that shortest path and the RISKY pick is a
// neighbour off the shortest path that still has a way home — a detour that pays more points
// but costs race time. Every word below was checked to reach its ladder's target.

export const LADDERS = [
  {
    name: 'COLD TO WARM',
    start: 'COLD',
    target: 'WARM',
    blurb: 'From a cold morning to a warm hearth.',
    // Detour words are the rarer ones: COLT, GOAD, WARP, HARM.
    words: ['COLD', 'CORD', 'WORD', 'WORM', 'WARM', 'COLT', 'COAT', 'GOAT', 'GOAD', 'GOLD',
      'MOLD', 'HOLD', 'CARD', 'WARD', 'FARM', 'HARM', 'HARD', 'WARP'],
    rare: ['COLT', 'GOAD', 'WARP', 'HARM', 'MOLD'],
  },
  {
    name: 'LEAD TO GOLD',
    start: 'LEAD',
    target: 'GOLD',
    blurb: 'Turn dull lead into gold before Vexa does.',
    words: ['LEAD', 'LOAD', 'GOAD', 'GOLD', 'LEAF', 'LOAF', 'GOOD', 'COLD', 'MOLD', 'HOLD',
      'CORD', 'WORD', 'CORN', 'COIN'],
    rare: ['LEAF', 'LOAF', 'GOOD', 'CORN'],
  },
  {
    name: 'SONG TO FIRE',
    start: 'SONG',
    target: 'FIRE',
    blurb: 'A song sung round a fire that is not lit yet.',
    words: ['SONG', 'LONG', 'LONE', 'LOVE', 'LIVE', 'LINE', 'FINE', 'FIRE', 'SING', 'KING',
      'KIND', 'FIND', 'SIRE', 'SORE', 'CORE', 'CORK', 'FORK', 'WORK', 'WORD', 'WORM',
      'WARM', 'FARM', 'FIRM'],
    rare: ['SIRE', 'CORK', 'FORK', 'FIRM'],
  },
];

/** True when the two words differ in exactly one letter. */
export function oneLetterApart(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) diff += 1;
  return diff === 1;
}

/** Hamming distance: how many letters differ. */
export function letterDistance(a, b) {
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) diff += 1;
  return diff;
}
