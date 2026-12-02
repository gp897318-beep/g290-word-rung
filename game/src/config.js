// RUNG RUNNER — every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule depends on screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds on the race clock; the round ends at zero if nobody has summited. */
export const RACE_SECONDS = 90;

/** Seconds between rival Vexa's climbs (she speeds up on later ladders). */
export const RIVAL_STEP_SECONDS = 5.5;

/** Points: a safe rung, a risky rung, and the per-rung chain bonus. */
export const POINTS = { safe: 10, risky: 25, chain: 2 };

/** A risky pick costs the player this many seconds of race clock. */
export const RISKY_TIME_COST = 4;

/** How many ladders a run climbs, in order. */
export const LADDER_COUNT = 3;

export const PALETTE = {
  backdrop: '#171310',
  sky: '#241a12',
  panel: '#2b2118',
  panelEdge: '#4a3823',
  text: '#f7ead2',
  muted: '#c9a98a',
  gold: '#f2c94c',
  safe: '#7ec850',
  risky: '#e5534b',
  rival: '#b388ff',
  player: '#4fc3f7',
  rung: '#3a2d1e',
  rungDone: '#5a4630',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'rung-runner.best';
