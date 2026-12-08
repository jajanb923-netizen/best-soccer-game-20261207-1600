// shots.js — the four screenshot scenes behind ?shot=cover|attack|goal|fulltime.
// Each stages a real mid-match moment in the real state and renderers: full pitch,
// both goals, both teams, ball, scoreboard and clock, exactly as playing looks.

import { PITCH, seededRandom } from './config.js';
import { placeBall } from './ball.js';

function placeSquad(squad, spots) {
  squad.forEach((p, i) => {
    const [x, y] = spots[i];
    p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.speedNow = 120;
    p.runPhase = i * 1.35; p.heading = p.team === 0 ? 0.15 : Math.PI - 0.15;
    p.facing = p.team === 0 ? 1 : -1; p.stamina = 0.55 + (i % 4) * 0.13;
  });
}

function setClock(state, minute) {
  state.elapsed = (minute / 90) * state.matchSeconds;
}

// Foxes attacking right in orange, Herons defending in teal: a shaped move at 2-1.
const FOX_ATTACK = [[152, 409], [385, 255], [400, 565], [590, 295], [745, 445], [912, 325], [885, 545]];
const HER_DEFEND = [[1135, 405], [985, 285], [1005, 540], [820, 360], [700, 585], [520, 455], [610, 215]];

export function stageShot(state, name) {
  state.phase = 'play';
  state.banner = null;
  state.score = [2, 1];
  state.stats = { shots: [9, 6], passes: [64, 48], tackles: [11, 9], possession: [56, 44] };
  placeSquad(state.squads[0], FOX_ATTACK);
  placeSquad(state.squads[1], HER_DEFEND);
  const carrier = state.squads[0][4];       // Foxes number 10 on the ball
  state.controlled = carrier;
  state.excitement = 0.45;

  if (name === 'attack') {
    // A charged shot rising toward the top corner, keeper at full stretch.
    setClock(state, 78);
    placeBall(state.ball, 1015, 352);
    state.ball.height = 48; state.ball.spin = 2.4;
    state.ball.trail = Array.from({ length: 12 }, (_, i) => ({
      x: 1015 - (12 - i) * 17, y: 352 + (12 - i) * 6.5, h: 48 - (12 - i) * 3.4,
    }));
    const keeper = state.squads[1][0];
    keeper.x = 1148; keeper.y = 368; keeper.dive = 0.6; keeper.diveDir = -1;
    carrier.x = 800; carrier.y = 425; carrier.speedNow = 170;
    state.squads[1][3].x = 905; state.squads[1][3].y = 430;
    state.excitement = 0.85;
    return { aim: { x: 1175, y: 352 } };
  }

  if (name === 'goal') {
    // It is in: banner, confetti, celebrating Foxes, ball in the net, 3-1.
    setClock(state, 84);
    state.score = [3, 1];
    state.phase = 'celebration';
    state.banner = { title: 'GOAL!', sub: 'Ember Foxes score — 3 – 1', colour: '#f2622e' };
    state.bannerTimer = 3;
    placeBall(state.ball, PITCH.right + 15, PITCH.cy - 28);
    state.ball.height = 12;
    for (const p of state.squads[0]) p.celebrate = 2.4;
    state.squads[0][5].x = 1030; state.squads[0][5].y = 400;
    state.squads[0][4].x = 955; state.squads[0][4].y = 470;
    state.squads[0][6].x = 985; state.squads[0][6].y = 320;
    const rand = seededRandom(424242);
    const colours = ['#f2622e', '#ffd23f', '#ffffff', '#35c4d4'];
    state.confetti = Array.from({ length: 170 }, () => ({
      x: 760 + rand() * 470, y: 110 + rand() * 420,
      vx: 0, vy: 0, rot: rand() * 6.28, vr: 0,
      colour: colours[(rand() * colours.length) | 0], life: 3,
    }));
    state.excitement = 1;
    return { aim: { x: 1175, y: 380 } };
  }

  if (name === 'fulltime') {
    // The match has ended: final score and stats over the pitch.
    setClock(state, 90);
    state.score = [3, 2];
    state.phase = 'fulltime';
    state.stats = { shots: [13, 10], passes: [92, 74], tackles: [16, 14], possession: [55, 45] };
    placeBall(state.ball, PITCH.cx, PITCH.cy);
    state.excitement = 0.7;
    return { aim: { x: 980, y: 409 } };
  }

  // Cover: the complete game in one frame at 67 minutes, Foxes shaping the move,
  // aim reticle on the far corner and the shot meter charging.
  setClock(state, 67);
  state.ball.owner = carrier;
  state.ball.x = carrier.x + 20; state.ball.y = carrier.y + 6;
  state.ball.lastTouchTeam = 0;
  state.shotCharge = 0.58;
  state.squads[1][3].pressing = true;
  return { aim: { x: 1152, y: 362 } };
}
