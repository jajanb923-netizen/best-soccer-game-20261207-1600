// match.js — the match itself: clock, goals and kickoffs, human control (move, sprint
// on stamina, pass, through ball, charged rising shot, press, switch), the Herons' AI
// carrier, keeper saves, tackles, throw-ins, corners, celebrations and full time.

import { PITCH, TEAMS, TUNING, clamp, dist, lerp, seededRandom } from './config.js';
import { createSquads, resetToFormation, nearestOutfielder } from './players.js';
import { createBall, placeBall, strikeBall, stepLooseBall, dribbleBall, ballSpeed } from './ball.js';
import { steerPlayer, updateTeamShape, choosePassTarget } from './ai.js';

export function createMatch() {
  const state = {
    squads: createSquads(), ball: createBall(),
    score: [0, 0], elapsed: 0, matchSeconds: TUNING.matchSeconds,
    phase: 'title', phaseTimer: 0, time: 0, paused: false,
    banner: null, bannerTimer: 0, controlled: null, humanPressing: false,
    shotCharge: 0, wasCharging: false, excitement: 0.15, confetti: [],
    stats: { shots: [0, 0], passes: [0, 0], tackles: [0, 0], possession: [50, 50] },
    possessionTime: [0, 0], aiThink: 0, keeperHold: 0, passFrom: null,
    rand: seededRandom(987654321),
  };
  resetToFormation(state.squads, 0);
  placeBall(state.ball, PITCH.cx, PITCH.cy);
  state.controlled = state.squads[0].find((p) => p.number === 9);
  return state;
}

/** Kick off a fresh match from the title or full-time screen. */
export function startMatch(state, sound) {
  state.score = [0, 0]; state.elapsed = 0;
  state.stats = { shots: [0, 0], passes: [0, 0], tackles: [0, 0], possession: [50, 50] };
  state.possessionTime = [0, 0]; state.confetti = [];
  kickoff(state, 0, 'KICK OFF', 'Ember Foxes to start — shape the move!');
  sound?.whistle();
}

function showBanner(state, title, sub, colour, seconds = 1.6) {
  state.banner = { title, sub, colour };
  state.bannerTimer = seconds;
}

function kickoff(state, team, title, sub) {
  resetToFormation(state.squads, team);
  placeBall(state.ball, PITCH.cx, PITCH.cy);
  const striker = state.squads[team].find((p) => p.number === 9);
  state.ball.owner = striker;
  state.ball.lastTouchTeam = team;
  state.controlled = team === 0 ? striker : nearestOutfielder(state.squads[0], state.ball);
  state.phase = 'play'; state.shotCharge = 0;
  showBanner(state, title, sub, TEAMS[team].shirt, 1.5);
}

function spawnConfetti(state, goalSide, colour) {
  const x = goalSide < 0 ? PITCH.left + 30 : PITCH.right - 30;
  const colours = [colour, '#ffd23f', '#ffffff', '#35c4d4', '#f2622e'];
  for (let i = 0; i < 130; i++) {
    state.confetti.push({
      x: x + (state.rand() - 0.5) * 260, y: 90 + state.rand() * 60,
      vx: (state.rand() - 0.5) * 130, vy: 40 + state.rand() * 130,
      rot: state.rand() * 6.28, vr: (state.rand() - 0.5) * 9,
      colour: colours[(state.rand() * colours.length) | 0], life: 3.4,
    });
  }
}

function goalScored(state, scoringTeam, sound) {
  state.score[scoringTeam]++;
  state.lastScorer = scoringTeam;
  state.phase = 'celebration';
  state.phaseTimer = TUNING.celebrationSeconds;
  state.excitement = 1;
  state.ball.owner = null;
  state.ball.vx *= 0.12; state.ball.vy *= 0.12;
  for (const p of state.squads[scoringTeam]) p.celebrate = TUNING.celebrationSeconds;
  spawnConfetti(state, TEAMS[scoringTeam].attackDir, TEAMS[scoringTeam].shirt);
  showBanner(state, 'GOAL!',
    `${TEAMS[scoringTeam].name} score — ${state.score[0]} – ${state.score[1]}`,
    TEAMS[scoringTeam].shirt, TUNING.celebrationSeconds);
  sound?.goalRoar();
}

function fullTime(state, sound) {
  state.phase = 'fulltime';
  state.banner = null;
  state.excitement = 0.7;
  sound?.whistle(true);
  sound?.goalRoar();
}

/** A pass that travels: struck to where the teammate will be, never teleported. */
function playPass(state, carrier, target, speed, sound, through = false) {
  const lead = through ? 0.55 : 0.32;
  const aimPoint = {
    x: target.x + target.vx * lead + (through ? TEAMS[carrier.team].attackDir * 118 : 0),
    y: target.y + target.vy * lead,
  };
  strikeBall(state.ball, carrier, aimPoint, speed, 0);
  state.ball.intendedFor = target;
  state.ball.lastTouchTeam = carrier.team;
  state.ball.shotBy = null;
  state.passFrom = carrier;
  state.ball.noPickupTimer = 0.38;
  sound?.pass();
}

function shoot(state, carrier, aimPoint, power, sound) {
  const speed = lerp(TUNING.shotSpeedMin, TUNING.shotSpeedMax, power);
  strikeBall(state.ball, carrier, aimPoint, speed, 90 + power * 240);  // the shot rises
  state.ball.intendedFor = null;
  state.ball.shotBy = carrier;
  state.ball.lastTouchTeam = carrier.team;
  state.passFrom = carrier;
  state.ball.noPickupTimer = 0.3;
  state.stats.shots[carrier.team]++;
  sound?.kick(power);
}

function attemptTackle(state, tackler, carrier, sound) {
  if (tackler.tackleCooldown > 0 || dist(tackler, carrier) > TUNING.tackleRadius + 8) return;
  tackler.tackleCooldown = 0.9;
  tackler.stamina = clamp(tackler.stamina - 0.06, 0, 1);
  const closeness = 1 - dist(tackler, carrier) / (TUNING.tackleRadius + 8);
  const chance = 0.42 + closeness * 0.4 + (tackler.stamina - carrier.stamina) * 0.15;
  if (state.rand() < chance) {
    state.ball.owner = tackler;
    state.ball.lastTouchTeam = tackler.team;
    state.stats.tackles[tackler.team]++;
    carrier.stumble = 0.55;
    if (tackler.team === 0) state.controlled = tackler;
    sound?.pass();
  } else {
    tackler.stumble = 0.45;   // beaten: the presser is out of the game for a beat
  }
}

/** The Herons' carrier: dribble at goal, pass under pressure, shoot in range. */
function updateAiCarrier(state, dt, sound) {
  const carrier = state.ball.owner;
  const goal = { x: PITCH.left, y: PITCH.cy + (carrier.y < PITCH.cy ? 34 : -34) };
  state.aiThink -= dt;
  const nearestFox = nearestOutfielder(state.squads[0], carrier);
  const pressure = nearestFox ? dist(nearestFox, carrier) : 999;

  if (state.aiThink <= 0) {
    state.aiThink = 0.38;
    const goalDist = Math.abs(carrier.x - PITCH.left);
    if (goalDist < 320 && Math.abs(carrier.y - PITCH.cy) < 230) {
      shoot(state, carrier, goal, 0.45 + state.rand() * 0.4, sound);
      return;
    }
    if (pressure < 92 || state.rand() < 0.16) {
      const mate = choosePassTarget(carrier, state.squads[1], state.squads[0]);
      if (mate) { playPass(state, carrier, mate, TUNING.passSpeed, sound); return; }
    }
  }
  // Dribble toward goal, veering away from the nearest defender.
  let target = { x: PITCH.left + 30, y: PITCH.cy + clamp((carrier.y - PITCH.cy) * 0.55, -120, 120) };
  if (nearestFox && pressure < 110) {
    target.y += carrier.y < nearestFox.y ? -120 : 120;
    target.x += 40;
  }
  const tired = carrier.stamina < 0.15 ? 0.78 : 1;
  steerPlayer(carrier, target, TUNING.carrierSpeed * 0.96 * tired, dt);
  carrier.stamina = clamp(carrier.stamina - TUNING.staminaDrain * 0.35 * dt, 0, 1);
}

/** Keeper saves: a dive across the shot's path, parried wide or caught and punted. */
function keeperSaveCheck(state, sound) {
  const ball = state.ball;
  if (ball.owner || ballSpeed(ball) < 240 || ball.height > 46) return;
  for (const squad of state.squads) {
    const keeper = squad[0];
    if (ball.shotBy?.team === keeper.team) continue;
    const headingToGoal = keeper.team === 0 ? ball.vx < -160 : ball.vx > 160;
    if (!headingToGoal) continue;
    if (dist(keeper, ball) < 48) {
      keeper.dive = 0.7;
      keeper.diveDir = ball.y >= keeper.y ? 1 : -1;
      if (ballSpeed(ball) < 560) {
        ball.owner = keeper; ball.vx = 0; ball.vy = 0; ball.height = 0;
        state.keeperHold = 0.9;
        showBanner(state, 'SAVED!', `${TEAMS[keeper.team].name} keeper holds it`, TEAMS[keeper.team].keeper, 1.1);
      } else {
        ball.vx = -ball.vx * 0.34;
        ball.vy = (ball.y < PITCH.cy ? -1 : 1) * 330;
        ball.shotBy = null;
        showBanner(state, 'SAVED!', 'Parried away by the keeper!', TEAMS[keeper.team].keeper, 1.1);
      }
      state.excitement = Math.max(state.excitement, 0.75);
      sound?.save();
      return;
    }
  }
}

/** Loose-ball pickups, interceptions and completed-pass counting. */
function pickupCheck(state) {
  const ball = state.ball;
  if (ball.owner || ball.height > 26) return;
  if (ball.noPickupTimer > 0) ball.noPickupTimer -= 1 / 60;
  let best = null, bestD = TUNING.pickupRadius;
  for (const squad of state.squads) {
    for (const p of squad) {
      if (p === state.passFrom && ball.noPickupTimer > 0) continue;
      const d = dist(p, ball);
      if (d < bestD) { bestD = d; best = p; }
    }
  }
  if (!best) return;
  const speed = ballSpeed(ball);
  if (speed > 640 && best !== ball.intendedFor && best.role !== 'keeper') return;  // too hot to control
  if (best === ball.intendedFor) state.stats.passes[best.team]++;
  ball.owner = best;
  ball.vx = 0; ball.vy = 0; ball.height = 0;
  ball.lastTouchTeam = best.team;
  ball.intendedFor = null; ball.shotBy = null;
  if (best.role === 'keeper') state.keeperHold = 0.9;
  if (best.team === 0 && best.role !== 'keeper') state.controlled = best;
}

/** Throw-ins, corners and goal kicks when the ball leaves the pitch. */
function outOfBounds(state, sound) {
  const ball = state.ball;
  if (ball.owner) return;
  const giveTo = (team, x, y, title, sub) => {
    placeBall(ball, clamp(x, PITCH.left + 18, PITCH.right - 18), clamp(y, PITCH.top + 18, PITCH.bottom - 18));
    const taker = nearestOutfielder(state.squads[team], ball);
    taker.x = ball.x; taker.y = ball.y;
    ball.owner = taker; ball.lastTouchTeam = team;
    if (team === 0) state.controlled = taker;
    showBanner(state, title, sub, TEAMS[team].shirt, 1.2);
    sound?.whistle();
  };
  if (ball.y < PITCH.top - 8 || ball.y > PITCH.bottom + 8) {
    const team = 1 - ball.lastTouchTeam;
    giveTo(team, ball.x, ball.y < PITCH.cy ? PITCH.top + 22 : PITCH.bottom - 22,
      'THROW-IN', `${TEAMS[team].name} ball`);
    return;
  }
  for (const side of [-1, 1]) {
    const lineX = side < 0 ? PITCH.left : PITCH.right;
    const crossed = side < 0 ? ball.x < lineX - 10 : ball.x > lineX + 10;
    if (!crossed) continue;
    const defendingTeam = side < 0 ? 0 : 1;         // Foxes defend left, Herons right
    const attackingTeam = 1 - defendingTeam;
    if (ball.lastTouchTeam === attackingTeam) {
      giveTo(defendingTeam, lineX - side * 120, PITCH.cy, 'GOAL KICK', `${TEAMS[defendingTeam].name} restart`);
    } else {
      giveTo(attackingTeam, lineX - side * 26, ball.y < PITCH.cy ? PITCH.top + 26 : PITCH.bottom - 26,
        'CORNER', `${TEAMS[attackingTeam].name} corner — swing it in!`);
    }
    return;
  }
}

/** Human control: movement, sprint stamina, pass / through / charged shot / press. */
function updateHuman(state, dt, input, sound) {
  const ball = state.ball;
  const carrier = ball.owner;
  if (carrier?.team === 0 && carrier.role !== 'keeper') state.controlled = carrier;
  if (!state.controlled) state.controlled = nearestOutfielder(state.squads[0], ball);
  const me = state.controlled;
  state.humanPressing = input.pressing && carrier?.team === 1;

  if (input.wasPressed('q') && carrier?.team !== 0) {
    const sorted = state.squads[0].filter((p) => p.role !== 'keeper')
      .sort((a, b) => dist(a, ball) - dist(b, ball));
    const idx = sorted.indexOf(me);
    state.controlled = sorted[(idx + 1) % Math.min(3, sorted.length)];
  }

  const move = input.moveVector();
  const sprinting = input.sprinting && me.stamina > 0.04 && (move.x || move.y);
  let speed = carrier === me ? TUNING.carrierSpeed : TUNING.playerSpeed;
  if (sprinting) {
    speed = TUNING.sprintSpeed * (carrier === me ? 0.92 : 1);
    me.stamina = clamp(me.stamina - TUNING.staminaDrain * dt, 0, 1);
  } else {
    me.stamina = clamp(me.stamina + TUNING.staminaRegen * dt, 0, 1);
  }
  if (me.stumble > 0) speed *= 0.35;
  if (move.x || move.y) {
    steerPlayer(me, { x: me.x + move.x * 120, y: me.y + move.y * 120 }, speed, dt);
  } else {
    me.speedNow *= 0.75; me.vx = 0; me.vy = 0;
    if (carrier === me) me.heading = Math.atan2(input.aim.y - me.y, input.aim.x - me.x);
  }

  if (carrier === me) {
    const aimDir = (move.x || move.y) ? move
      : { x: input.aim.x - me.x, y: input.aim.y - me.y };
    if (input.wasPressed('j') || input.wasPressed('space')) {
      const mate = choosePassTarget(me, state.squads[0], state.squads[1], aimDir);
      if (mate) playPass(state, me, mate, TUNING.passSpeed, sound);
    } else if (input.wasPressed('i')) {
      const mate = choosePassTarget(me, state.squads[0], state.squads[1], { x: 1, y: aimDir.y * 0.01 });
      if (mate) playPass(state, me, mate, TUNING.throughSpeed, sound, true);
    }
    // Hold K or mouse to charge; release to let the shot rise toward the reticle.
    if (input.chargingShot) {
      state.shotCharge = clamp(state.shotCharge + dt / 0.85, 0, 1);
      state.wasCharging = true;
    } else if (state.wasCharging) {
      shoot(state, me, input.aim, Math.max(0.22, state.shotCharge), sound);
      state.shotCharge = 0; state.wasCharging = false;
    }
  } else {
    state.shotCharge = 0; state.wasCharging = false;
    if (carrier?.team === 1 && (input.wasPressed('l') || input.pressing)) {
      attemptTackle(state, me, carrier, sound);
    }
  }
}

/** Advance the whole match one step. */
export function updateMatch(state, dt, input, sound) {
  state.time += dt;
  state.excitement = Math.max(0.12, state.excitement - dt * 0.22);
  if (state.bannerTimer > 0) {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0 && state.phase === 'play') state.banner = null;
  }
  for (const c of state.confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 60 * dt; c.rot += c.vr * dt; c.life -= dt;
  }
  state.confetti = state.confetti.filter((c) => c.life > 0 && c.y < 730);
  for (const squad of state.squads) for (const p of squad) {
    p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
    p.dive = Math.max(0, p.dive - dt);
    p.celebrate = Math.max(0, p.celebrate - dt);
    p.stumble = Math.max(0, (p.stumble ?? 0) - dt);
  }

  if (state.phase === 'title' || state.phase === 'fulltime') {
    if (input.wasPressed('enter')) startMatch(state, sound);
    return;
  }
  if (state.paused) return;

  state.elapsed += dt;
  if (state.ball.owner) {
    state.possessionTime[state.ball.owner.team] += dt;
    const total = state.possessionTime[0] + state.possessionTime[1] || 1;
    state.stats.possession = [
      (state.possessionTime[0] / total) * 100,
      (state.possessionTime[1] / total) * 100,
    ];
  }

  if (state.phase === 'celebration') {
    state.phaseTimer -= dt;
    stepLooseBall(state.ball, dt);
    if (state.phaseTimer <= 0) {
      if (state.elapsed >= state.matchSeconds) fullTime(state, sound);
      else {
        const conceding = 1 - (state.lastScorer ?? 0);
        kickoff(state, conceding, 'KICK OFF', `${TEAMS[conceding].name} restart`);
        sound?.whistle();
      }
    }
    return;
  }

  if (state.elapsed >= state.matchSeconds) { fullTime(state, sound); return; }

  updateHuman(state, dt, input, sound);
  const carrier = state.ball.owner;
  if (carrier?.team === 1) updateAiCarrier(state, dt, sound);
  if (carrier?.role === 'keeper') {
    state.keeperHold -= dt;
    state.ball.x = carrier.x + TEAMS[carrier.team].attackDir * 16;
    state.ball.y = carrier.y;
    if (state.keeperHold <= 0) {
      const mate = choosePassTarget(carrier, state.squads[carrier.team], state.squads[1 - carrier.team]);
      if (mate) playPass(state, carrier, mate, TUNING.passSpeed + 60, sound);
    }
  }
  updateTeamShape(state, dt);

  // AI pressers tackle the human carrier; Herons pressers are beatable, Foxes eager.
  const nowCarrier = state.ball.owner;
  if (nowCarrier) {
    for (const squad of state.squads) for (const p of squad) {
      if (p.pressing && p.team !== nowCarrier.team && p !== state.controlled) {
        if (state.rand() < dt * 1.5) attemptTackle(state, p, nowCarrier, sound);
      }
    }
    dribbleBall(state.ball, nowCarrier, dt);
  } else {
    const event = stepLooseBall(state.ball, dt);
    if (event === 'goal-left') { goalScored(state, 1, sound); return; }
    if (event === 'goal-right') { goalScored(state, 0, sound); return; }
    if (event === 'post') {
      sound?.post();
      showBanner(state, 'OFF THE POST!', 'So close — the crowd gasps', '#ffd23f', 1.2);
      state.excitement = Math.max(state.excitement, 0.8);
    }
    keeperSaveCheck(state, sound);
    pickupCheck(state);
    outOfBounds(state, sound);
  }

  // Gentle separation so bodies never stack into one blob.
  const all = [...state.squads[0], ...state.squads[1]];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0.01 && d < 26) {
      const push = ((26 - d) / d) * 0.32;
      a.x -= dx * push; a.y -= dy * push;
      b.x += dx * push; b.y += dy * push;
    }
  }

  // Crowd swell as the ball nears either goal.
  const goalProximity = 1 - Math.min(Math.abs(state.ball.x - PITCH.left), Math.abs(state.ball.x - PITCH.right)) / 420;
  sound?.crowdSwell(clamp(goalProximity, 0, 1));
}
