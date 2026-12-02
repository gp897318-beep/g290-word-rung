// The screenshot scenes behind ?shot=start|play|play2|end. Each one plays the real rules
// forward from a fresh world, steered by a simple autopilot (safe picks on the short path,
// a risky pick when the rival is close, so the frame shows the binary choice paying off),
// so the frame is what a short game really looks like and the same seed always gives the
// same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;

/** Play the world forward `seconds`, picking a rung every `pickEvery` seconds. */
function playFor(world, seconds, pickEvery, pickRisky) {
  let sincePick = 0;
  for (let t = 0; t < seconds; t += SAMPLE) {
    sincePick += SAMPLE;
    if (sincePick >= pickEvery && !world.state.over) {
      sincePick = 0;
      const options = world.options();
      if (pickRisky && options.risky) world.choose('risky');
      else world.choose('safe');
    }
    world.step(SAMPLE);
    if (world.state.over) break;
  }
}

/**
 * Set `world` to the named scene (start, play, play2 or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset(0);
  if (name !== 'play' && name !== 'play2' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Mid-ladder: three safe rungs climbed, Vexa two rungs up, clock ticking.
    playFor(world, 16, 4, false);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'play2') {
    // Near the summit on the second ladder, after a risky pick: chain high, Vexa close.
    world.reset(1);
    playFor(world, 14, 3.5, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // End: climb ladder one to the summit with safe picks; Vexa close behind.
  playFor(world, 120, 3, false);
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
