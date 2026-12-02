// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat rectangles and canvas text for the HUD and the panels. The cover frame must
// explain the whole game at a glance, so every panel is dense: objective, clock, score,
// ladder checklist, Vexa's mood and pace, the binary SAFE vs RISKY choice with its costs,
// and the controls — on every gameplay frame.
import { FIELD, FONT, PALETTE } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const W = FIELD.width;
const H = FIELD.height;

/** Vexa's readable mood, from how close she is to the summit. */
export function rivalMood(state, total) {
  const left = total - state.rivalRung;
  if (left <= 0) return { word: 'SUMMITED', note: 'She beat you to the top.' };
  if (left === 1) return { word: 'RUSHING', note: 'One rung from the summit — she smells it.' };
  if (left === 2) return { word: 'FOCUSED', note: 'Climbing hard, eyes on the flag.' };
  if (state.rivalRung >= total / 2) return { word: 'WARMING UP', note: 'Halfway up and picking up speed.' };
  return { word: 'CALM', note: 'Strolling up the easy rungs. For now.' };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let lastBoxes = { safe: null, risky: null };

  function fit() {
    const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
    canvas.style.width = `${canvas.width}px`;
    canvas.style.height = `${canvas.height}px`;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function box(x, y, w, h, fill, edge) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
  }

  function text(str, x, y, size, color, align = 'left', bold = false) {
    ctx.fillStyle = color;
    ctx.font = `${bold ? '700' : '400'} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function topBar(state, best) {
    box(0, 0, W, 64, PALETTE.panel, PALETTE.panelEdge);
    text('RUNG RUNNER', 16, 40, 26, PALETTE.gold, 'left', true);
    text(`${state.ladder.name}  ·  ${state.ladder.start} → ${state.ladder.target}`, 250, 40, 20, PALETTE.text, 'left', true);
    text(state.ladder.blurb, 250, 58, 13, PALETTE.muted);
    const t = Math.max(0, Math.ceil(state.timeLeft));
    text(`⏱ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, 830, 42, 28, t <= 15 ? PALETTE.risky : PALETTE.text, 'left', true);
    text(`SCORE ${state.score}`, 1010, 30, 20, PALETTE.text, 'left', true);
    text(`BEST ${best}`, 1010, 52, 14, PALETTE.muted);
  }

  function leftPanel(state, total) {
    box(16, 76, 220, 380, PALETTE.panel, PALETTE.panelEdge);
    text('THE LADDER', 28, 104, 16, PALETTE.gold, 'left', true);
    text(`${state.path.length - 1} rungs climbed · ${state.stepsToSummit} to summit`, 28, 126, 13, PALETTE.muted);
    state.path.forEach((word, i) => {
      const y = 152 + i * 34;
      const done = i < state.path.length - 1;
      text(done ? '✓' : '▶', 28, y, 16, done ? PALETTE.safe : PALETTE.player, 'left', true);
      text(word, 52, y, 18, done ? PALETTE.muted : PALETTE.text, 'left', true);
      if (i === state.path.length - 1) text('YOU', 150, y, 13, PALETTE.player, 'left', true);
    });
    text('— HOW IT WORKS —', 28, 420, 13, PALETTE.gold, 'left', true);
    text('Change ONE letter per rung.', 28, 440, 13, PALETTE.text);
    text('SAFE: shortest path, +10.', 28, 458, 13, PALETTE.text);
    text('RISKY: rare word, +25, −4s,', 28, 476, 13, PALETTE.text);
    text('and Vexa climbs faster.', 28, 494, 13, PALETTE.text);
  }

  function ladderLane(state, total, x, w, who, color) {
    const top = 100;
    const rungH = 56;
    const gap = 10;
    const isPlayer = who === 'YOU';
    text('▲ SUMMIT — ' + state.ladder.target, x, top - 8, 14, color, 'left', true);
    for (let i = total; i >= 0; i -= 1) {
      const y = top + (total - i) * (rungH + gap);
      const reached = isPlayer ? i < state.path.length : i < state.rivalRung + 1;
      const current = isPlayer ? i === state.path.length - 1 : i === state.rivalRung;
      // The top box is the summit itself: it always names the target word.
      const word = i === total
        ? state.ladder.target
        : isPlayer
          ? (i < state.path.length ? state.path[i] : (i === state.path.length ? '· · · ·' : ''))
          : (i <= state.rivalRung ? '· · · ·' : '');
      box(x, y, w, rungH, i === total ? PALETTE.panel : (current ? color : (reached ? PALETTE.rungDone : PALETTE.rung)), i === total ? PALETTE.gold : (current ? null : PALETTE.panelEdge));
      if (word) text(word, x + w / 2, y + 37, 20, i === total ? PALETTE.gold : (current ? '#171310' : PALETTE.text), 'center', true);
      if (current && i !== total) text(who, x + w - 8, y + 37, 12, '#171310', 'right', true);
    }
    text(isPlayer ? 'YOU — the climber' : 'VEXA — the rival', x, top + (total + 1) * (rungH + gap) + 18, 14, color, 'left', true);
  }

  function rightPanel(state, total) {
    box(924, 76, 340, 380, PALETTE.panel, PALETTE.panelEdge);
    const mood = rivalMood(state, total);
    text('VEXA · THE RIVAL', 940, 104, 16, PALETTE.rival, 'left', true);
    text(mood.word, 940, 140, 30, PALETTE.rival, 'left', true);
    text(mood.note, 940, 162, 13, PALETTE.text);
    text(`Her rung: ${Math.min(state.rivalRung, total)} of ${total}  ·  ${total - state.rivalRung} to go`, 940, 188, 14, PALETTE.text);
    text(`Your rung: ${state.path.length - 1} climbed  ·  ${state.stepsToSummit} to go`, 940, 210, 14, PALETTE.text);
    const lead = (state.path.length - 1) - state.rivalRung;
    text(lead > 0 ? `You lead by ${lead} rung${lead > 1 ? 's' : ''}` : lead < 0 ? `Vexa leads by ${-lead} rung${lead < -1 ? 's' : ''}` : 'Neck and neck!', 940, 236, 16, lead >= 0 ? PALETTE.safe : PALETTE.risky, 'left', true);
    text('— SCORE —', 940, 272, 13, PALETTE.gold, 'left', true);
    text(`Safe picks ${state.safePicks} × 10`, 940, 294, 14, PALETTE.text);
    text(`Risky picks ${state.riskyPicks} × 25`, 940, 314, 14, PALETTE.text);
    text(`Chain bonus  x${state.chain}`, 940, 334, 14, PALETTE.text);
    text(`Time left  ${Math.max(0, Math.ceil(state.timeLeft))}s  (worth ${Math.max(0, Math.round(state.timeLeft)) * 2} at the top)`, 940, 354, 14, PALETTE.text);
    text('Beat her to the summit.', 940, 388, 13, PALETTE.muted);
    text('A risky word pays +25 but', 940, 406, 13, PALETTE.muted);
    text('costs 4 seconds of clock.', 940, 424, 13, PALETTE.muted);
  }

  function choiceBoxes(state, options) {
    const y = 580;
    const h = 76;
    const safeBox = { x: 252, y, w: 320, h };
    const riskyBox = { x: 588, y, w: 320, h };
    lastBoxes = { safe: safeBox, risky: riskyBox };
    box(safeBox.x, safeBox.y, safeBox.w, safeBox.h, '#2c4a22', PALETTE.safe);
    text('1 · SAFE', safeBox.x + 14, safeBox.y + 26, 15, PALETTE.safe, 'left', true);
    text(options.safe ?? '—', safeBox.x + 14, safeBox.y + 58, 28, PALETTE.text, 'left', true);
    text('+10  ·  shortest path', safeBox.x + safeBox.w - 14, safeBox.y + 58, 13, PALETTE.muted, 'right');
    box(riskyBox.x, riskyBox.y, riskyBox.w, riskyBox.h, '#4a2222', PALETTE.risky);
    text('2 · RISKY', riskyBox.x + 14, riskyBox.y + 26, 15, PALETTE.risky, 'left', true);
    if (options.risky) {
      text(options.risky, riskyBox.x + 14, riskyBox.y + 58, 28, PALETTE.text, 'left', true);
      text('+25  ·  −4s  ·  rare word', riskyBox.x + riskyBox.w - 14, riskyBox.y + 58, 13, PALETTE.muted, 'right');
    } else {
      text('NO DETOUR HERE', riskyBox.x + 14, riskyBox.y + 58, 20, PALETTE.muted, 'left', true);
    }
    text('Change ONE letter. Pick a rung to climb it.', 252, 672, 14, PALETTE.muted, 'left');
    text('1 / ← SAFE    2 / → RISKY    P PAUSE', 924, 672, 14, PALETTE.muted, 'left');
  }

  function momentBanner(state) {
    if (state.momentTime > 0 && state.moment) {
      ctx.globalAlpha = Math.min(1, state.momentTime);
      text(state.moment, W / 2, 540, 40, PALETTE.gold, 'center', true);
      ctx.globalAlpha = 1;
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, W, H);
    box(0, 0, W, 64, PALETTE.panel, PALETTE.panelEdge);
    text('RUNG RUNNER', 16, 40, 26, PALETTE.gold, 'left', true);
    text('3 ladders · 1 rival · 90 seconds a race', 250, 40, 18, PALETTE.text, 'left', true);
    text('BEST ' + best, 1080, 40, 18, PALETTE.text, 'left', true);
    text('CLIMB THE WORD LADDER. BEAT VEXA TO THE TOP.', 640, 130, 34, PALETTE.text, 'center', true);
    text('Change one letter per rung: COLD → CORD → WORD → WORM → WARM.', 640, 164, 18, PALETTE.muted, 'center');
    // How-to panel
    box(140, 190, 1000, 240, PALETTE.panel, PALETTE.panelEdge);
    text('HOW TO PLAY — THE TWIST', 164, 222, 18, PALETTE.gold, 'left', true);
    text('Every rung offers TWO words. Both change exactly one letter.', 164, 252, 17, PALETTE.text);
    text('SAFE  (1 / ←)  — the shortest path to the target. +10 points. No risk.', 164, 282, 17, PALETTE.safe, 'left', true);
    text('RISKY  (2 / →)  — a rare word off the short path. +25 points, but −4 seconds', 164, 310, 17, PALETTE.risky, 'left', true);
    text('of race clock, and Vexa climbs while you think. Chain rungs to grow the bonus.', 164, 338, 17, PALETTE.text);
    text('Vexa climbs the lane beside you, one rung every few seconds. First to the', 164, 366, 17, PALETTE.text);
    text('summit takes the ladder. Three ladders a run: COLD→WARM, LEAD→GOLD, SONG→FIRE.', 164, 394, 17, PALETTE.text);
    // Ladder list + records
    box(140, 446, 490, 150, PALETTE.panel, PALETTE.panelEdge);
    text('THE THREE LADDERS', 164, 478, 16, PALETTE.gold, 'left', true);
    text('1 · COLD → WARM — 4 rungs', 164, 506, 16, PALETTE.text);
    text('2 · LEAD → GOLD — 3 rungs', 164, 532, 16, PALETTE.text);
    text('3 · SONG → FIRE — 5 rungs', 164, 558, 16, PALETTE.text);
    box(650, 446, 490, 150, PALETTE.panel, PALETTE.panelEdge);
    text('RECORDS', 674, 478, 16, PALETTE.gold, 'left', true);
    text(`Best score  ${best}`, 674, 506, 16, PALETTE.text);
    text('Best ladder  COLD → WARM in 4 rungs', 674, 532, 16, PALETTE.text);
    text('Rival  VEXA — she never waits', 674, 558, 16, PALETTE.text);
    text('SPACE or CLICK to start  ·  1 SAFE  ·  2 RISKY  ·  P pause', 640, 640, 18, PALETTE.gold, 'center', true);
  }

  function drawOver(state, best) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, W, H);
    box(0, 0, W, 64, PALETTE.panel, PALETTE.panelEdge);
    text('RUNG RUNNER', 16, 40, 26, PALETTE.gold, 'left', true);
    text(`${state.ladder.name}  ·  ${state.ladder.start} → ${state.ladder.target}`, 250, 40, 20, PALETTE.text, 'left', true);
    text(state.won ? 'SUMMIT! YOU BEAT VEXA' : state.reason, 640, 130, 36, state.won ? PALETTE.gold : PALETTE.risky, 'center', true);
    text(state.won
      ? `You summited ${state.ladder.target} with ${Math.max(0, Math.ceil(state.timeLeft))}s to spare.`
      : 'Vexa reached the flag first — or the clock ran out. Climb again.', 640, 164, 17, PALETTE.muted, 'center');
    // Score breakdown
    box(290, 190, 700, 230, PALETTE.panel, PALETTE.panelEdge);
    text('THE TALLY', 314, 222, 18, PALETTE.gold, 'left', true);
    const rows = [
      [`Safe rungs  ${state.safePicks} × 10`, state.safePicks * 10],
      [`Risky rungs  ${state.riskyPicks} × 25`, state.riskyPicks * 25],
      [`Chain bonus  (x${state.chain} chain)`, state.score - state.safePicks * 10 - state.riskyPicks * 25 - (state.won ? state.timeBonus + state.rivalBonus : 0)],
      ['Time bonus  (2 per second left)', state.won ? state.timeBonus : 0],
      ['Beat-Vexa bonus  (15 per rung she had left)', state.won ? state.rivalBonus : 0],
    ];
    rows.forEach(([label, value], i) => {
      text(label, 314, 254 + i * 30, 16, PALETTE.text);
      text(String(value), 950, 254 + i * 30, 16, PALETTE.text, 'right', true);
    });
    text('TOTAL', 314, 404, 20, PALETTE.gold, 'left', true);
    text(String(state.score), 950, 404, 20, PALETTE.gold, 'right', true);
    text(state.score >= best && state.score > 0 ? 'NEW BEST!' : `Best ${best}`, 640, 452, 16, PALETTE.safe, 'center', true);
    // Next-run boons
    text('CHOOSE A BOON FOR YOUR NEXT RUN', 640, 490, 18, PALETTE.gold, 'center', true);
    const boons = [
      ['HEAD START', '+10s on the clock'],
      ['SLOW VEXA', 'She climbs 1s slower'],
      ['GOLDEN RUNG', 'One risky pick is free'],
    ];
    boons.forEach(([name, note], i) => {
      const x = 290 + i * 240;
      box(x, 510, 220, 90, PALETTE.panel, PALETTE.panelEdge);
      text(name, x + 110, 544, 16, PALETTE.text, 'center', true);
      text(note, x + 110, 572, 13, PALETTE.muted, 'center');
    });
    text('SPACE or CLICK to climb again  ·  ladder ' + (state.ladderIndex + 1) + ' of 3', 640, 650, 17, PALETTE.text, 'center');
  }

  function draw(state, screen, best, options) {
    fit();
    if (screen === SCREEN_TITLE) { drawTitle(state, best); return; }
    if (screen === SCREEN_OVER) { drawOver(state, best); return; }
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, W, H);
    const totalRungs = state.totalRungs ?? 5;
    topBar(state, best);
    leftPanel(state, totalRungs);
    // Two lanes: player left, Vexa right, inside the centre band.
    ladderLane(state, totalRungs, 272, 240, 'YOU', PALETTE.player);
    ladderLane(state, totalRungs, 560, 240, 'VEXA', PALETTE.rival);
    rightPanel(state, totalRungs);
    choiceBoxes(state, options ?? { safe: null, risky: null });
    momentBanner(state);
    if (screen === SCREEN_PAUSED) {
      box(440, 300, 400, 110, PALETTE.panel, PALETTE.panelEdge);
      text('PAUSED', 640, 344, 32, PALETTE.text, 'center', true);
      text('P or SPACE to keep climbing', 640, 378, 16, PALETTE.muted, 'center');
    }
  }

  return { draw, choiceBoxes: () => lastBoxes };
}
