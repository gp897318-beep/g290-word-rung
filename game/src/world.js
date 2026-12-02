// The game's rules and state, with no drawing and no browser in it: the word ladder, the
// two picks per rung (SAFE on the shortest path, RISKY a paying detour), the race clock,
// rival Vexa climbing the next lane, score, chain and the round's end. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react without the
// world knowing about screens or sound.
import { LADDER_COUNT, POINTS, RACE_SECONDS, RISKY_TIME_COST, RIVAL_STEP_SECONDS } from './config.js';
import { LADDERS, letterDistance, oneLetterApart } from './words.js';

export const EVENT_PICK = 1;
export const EVENT_RIVAL = 2;
export const EVENT_OVER = 4;

/** Breadth-first distances from every word to the ladder's target (steps). */
function distancesToTarget(ladder) {
  const dist = new Map([[ladder.target, 0]]);
  const queue = [ladder.target];
  while (queue.length > 0) {
    const word = queue.shift();
    for (const next of ladder.words) {
      if (!dist.has(next) && oneLetterApart(word, next)) {
        dist.set(next, dist.get(word) + 1);
        queue.push(next);
      }
    }
  }
  return dist;
}

export function createWorld(random) {
  const state = {
    ladderIndex: 0,
    ladder: LADDERS[0],
    current: LADDERS[0].start,
    path: [LADDERS[0].start],
    score: 0,
    chain: 0,
    timeLeft: RACE_SECONDS,
    elapsed: 0,
    rivalRung: 0,
    rivalTimer: RIVAL_STEP_SECONDS,
    rivalSteps: 0,
    safePicks: 0,
    riskyPicks: 0,
    over: false,
    won: false,
    reason: '',
    moment: '',
    momentTime: 0,
    timeBonus: 0,
    rivalBonus: 0,
    totalRungs: 4,
    stepsToSummit: 4,
  };
  let dist = distancesToTarget(state.ladder);

  function ladderLength() {
    return dist.get(state.ladder.start);
  }

  function reset(ladderIndex) {
    state.ladderIndex = ladderIndex ?? 0;
    state.ladder = LADDERS[state.ladderIndex];
    state.current = state.ladder.start;
    state.path = [state.ladder.start];
    state.score = 0;
    state.chain = 0;
    state.timeLeft = RACE_SECONDS;
    state.elapsed = 0;
    state.rivalRung = 0;
    state.rivalTimer = RIVAL_STEP_SECONDS - state.ladderIndex * 0.5;
    state.rivalSteps = 0;
    state.safePicks = 0;
    state.riskyPicks = 0;
    state.over = false;
    state.won = false;
    state.reason = '';
    state.moment = `CLIMB! ${state.ladder.start} to ${state.ladder.target}`;
    state.momentTime = 3;
    state.timeBonus = 0;
    state.rivalBonus = 0;
    dist = distancesToTarget(state.ladder);
    state.totalRungs = dist.get(state.ladder.start);
    state.stepsToSummit = dist.get(state.ladder.start);
  }

  /** The two legal picks from the current word: safe = next on the shortest path. */
  function options() {
    const here = dist.get(state.current);
    let safe = null;
    let risky = null;
    for (const word of state.ladder.words) {
      if (word === state.current || !oneLetterApart(state.current, word)) continue;
      const d = dist.get(word);
      if (d === undefined) continue;
      // SAFE: the next word on the shortest path. On a tie, prefer a word not yet climbed,
      // so the shortest path never walks back over its own footprints when it can go on.
      if (d < here) {
        if (safe === null) safe = word;
        else {
          const fresh = !state.path.includes(word);
          const safeFresh = !state.path.includes(safe);
          if ((fresh && !safeFresh) || (fresh === safeFresh && letterDistance(word, state.ladder.target) < letterDistance(safe, state.ladder.target))) safe = word;
        }
      }
      // A risky pick never climbs a word already on the path, and it must lead onward:
      // it needs a neighbour (other than the word you stand on) strictly closer to the
      // target, so a detour always rejoins the climb instead of dead-ending.
      if (state.path.includes(word)) continue;
      const leadsOnward = state.ladder.words.some(
        (w) => w !== state.current && oneLetterApart(word, w) && dist.get(w) !== undefined && dist.get(w) < d,
      );
      if (!leadsOnward) continue;
      if (d >= here && (risky === null || (state.ladder.rare.includes(word) && !state.ladder.rare.includes(risky)))) risky = word;
    }
    if (safe === null) safe = state.ladder.target;
    return { safe, risky };
  }

  /** Take the named pick ('safe' or 'risky'); returns false when the round is over. */
  function choose(kind) {
    if (state.over) return false;
    const pick = options()[kind];
    if (pick === null || pick === undefined) return false;
    const risky = kind === 'risky';
    state.current = pick;
    state.path.push(pick);
    state.stepsToSummit = dist.get(pick);
    state.chain += 1;
    if (risky) {
      state.riskyPicks += 1;
      state.score += POINTS.risky + POINTS.chain * state.chain;
      state.timeLeft = Math.max(0, state.timeLeft - RISKY_TIME_COST);
      state.moment = `RISKY! +${POINTS.risky}  ·  -${RISKY_TIME_COST}s`;
      state.momentTime = 2.2;
    } else {
      state.safePicks += 1;
      state.score += POINTS.safe + POINTS.chain * state.chain;
      state.moment = state.chain >= 3 ? `CHAIN x${state.chain}! +${POINTS.safe + POINTS.chain * state.chain}` : '';
      state.momentTime = 1.6;
    }
    if (pick === state.ladder.target) finish(true, 'SUMMIT!');
    return true;
  }

  function finish(won, reason) {
    state.over = true;
    state.won = won;
    state.reason = reason;
    if (won) {
      state.timeBonus = Math.round(state.timeLeft) * 2;
      state.rivalBonus = Math.max(0, ladderLength() - state.rivalRung) * 15;
      state.score += state.timeBonus + state.rivalBonus;
    }
  }

  /** One fixed step: the clock runs, Vexa climbs, the moment text fades. */
  function step(dt) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.momentTime > 0) state.momentTime -= dt;
    state.rivalTimer -= dt;
    if (state.rivalTimer <= 0) {
      state.rivalTimer += Math.max(3.5, RIVAL_STEP_SECONDS - state.ladderIndex * 0.5);
      state.rivalRung += 1;
      state.rivalSteps += 1;
      events |= EVENT_RIVAL;
      if (state.rivalRung >= ladderLength()) {
        finish(false, 'VEXA SUMMITED FIRST');
        return events | EVENT_OVER;
      }
    }
    if (state.timeLeft <= 0) {
      finish(state.current === state.ladder.target, 'TIME UP');
      return events | EVENT_OVER;
    }
    return events;
  }

  reset(0);
  return { state, reset, step, choose, options, ladderLength };
}
