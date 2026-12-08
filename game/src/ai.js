// ai.js — team shape and pressing: teammates shift with the ball and make runs ahead
// of it, the nearest opponents press the carrier while the rest hold their shape,
// and keepers shuffle across their line, set for the shot, and dive to save.

import { PITCH, TEAMS, TUNING, clamp, dist } from './config.js';
import { nearestOutfielder } from './players.js';

/** Run a player toward a target point at a speed, updating facing and stride. */
export function steerPlayer(p, target, speed, dt) {
  const dx = target.x - p.x, dy = target.y - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.speedNow *= 0.8; p.vx = 0; p.vy = 0; return; }
  const step = Math.min(d, speed * dt);
  p.vx = (dx / d) * speed; p.vy = (dy / d) * speed;
  p.x += (dx / d) * step; p.y += (dy / d) * step;
  p.heading = Math.atan2(dy, dx);
  p.facing = dx >= 0 ? 1 : -1;
  p.speedNow = speed;
  p.runPhase += dt * speed * 0.055;
  p.x = clamp(p.x, PITCH.left - 26, PITCH.right + 26);
  p.y = clamp(p.y, PITCH.top - 18, PITCH.bottom + 18);
}

/** Where a player without the ball should be: home slot shifted toward the play. */
export function supportPosition(p, ball, teamHasBall) {
  const dir = TEAMS[p.team].attackDir;
  const shiftX = (ball.x - PITCH.cx) * 0.34;
  const shiftY = (ball.y - PITCH.cy) * 0.22;
  let x = p.home.x + shiftX;
  let y = p.home.y + shiftY;
  if (teamHasBall && p.role === 'forward') {
    // Forwards stretch the defence: run beyond the ball into the channel.
    x += dir * 130;
    y += (p.home.y < PITCH.cy ? -46 : 46);
  }
  if (teamHasBall && p.role === 'midfielder') x += dir * 56;
  if (!teamHasBall && p.role !== 'keeper') x -= dir * 44;   // drop goal-side
  return {
    x: clamp(x, PITCH.left + 24, PITCH.right - 24),
    y: clamp(y, PITCH.top + 26, PITCH.bottom - 26),
  };
}

/** Keepers guard their line: across with the ball, out a step when it is far away. */
export function keeperTarget(keeper, ball) {
  const dir = TEAMS[keeper.team].attackDir;
  const lineX = dir > 0 ? PITCH.left : PITCH.right;
  const ballDist = Math.abs(ball.x - lineX);
  const out = clamp(64 - ballDist * 0.05, 16, 52);
  return {
    x: lineX + dir * out,
    y: clamp(PITCH.cy + (ball.y - PITCH.cy) * 0.62,
      PITCH.cy - PITCH.goalHalf - 26, PITCH.cy + PITCH.goalHalf + 26),
  };
}

/**
 * Pick the best pass for a carrier: open teammates, forward progress and a clear lane
 * score highest; an aim direction (the player's move keys / mouse) biases the choice.
 */
export function choosePassTarget(carrier, squad, opponents, aimDir = null) {
  let best = null, bestScore = -Infinity;
  const dir = TEAMS[carrier.team].attackDir;
  for (const mate of squad) {
    if (mate === carrier || mate.role === 'keeper') continue;
    const d = dist(carrier, mate);
    if (d < 40 || d > 560) continue;
    const nearestOpp = Math.min(...opponents.map((o) => dist(mate, o)));
    let score = nearestOpp * 1.1 + (mate.x - carrier.x) * dir * 0.55 - d * 0.22;
    if (aimDir && (aimDir.x || aimDir.y)) {
      const dot = ((mate.x - carrier.x) * aimDir.x + (mate.y - carrier.y) * aimDir.y) / d;
      score += dot * 260;
    }
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

/**
 * Move every AI player on both teams for one step. The human's controlled player and
 * any ball carrier are driven by the match instead; pressers hunt the carrier.
 */
export function updateTeamShape(state, dt) {
  const { squads, ball, controlled } = state;
  const carrier = ball.owner;
  squads.forEach((squad, teamIndex) => {
    const teamHasBall = carrier?.team === teamIndex;
    const opponents = squads[1 - teamIndex];
    // Pressing: nearest opponent always hunts; a second joins when the human calls
    // the press (L) or when the AI team is defending its own third.
    let pressers = [];
    if (carrier && !teamHasBall) {
      const first = nearestOutfielder(squad, carrier);
      if (first) pressers.push(first);
      const humanPress = teamIndex === 0 && state.humanPressing;
      const deepDefence = Math.abs(carrier.x - (TEAMS[teamIndex].attackDir > 0 ? PITCH.left : PITCH.right)) < 330;
      if (humanPress || (teamIndex === 1 && deepDefence)) {
        const second = nearestOutfielder(squad, carrier, first);
        if (second) pressers.push(second);
      }
    }
    // Loose ball: the nearest outfielder of each team goes to win it.
    let chaser = null;
    if (!carrier && ball.height < 26) chaser = nearestOutfielder(squad, ball);

    for (const p of squad) {
      p.pressing = pressers.includes(p);
      if (p === controlled || p === carrier) continue;
      if (p.role === 'keeper') {
        steerPlayer(p, keeperTarget(p, ball), TUNING.keeperSpeed, dt);
      } else if (pressers.includes(p)) {
        const tired = p.stamina < 0.18 ? 0.72 : 1;
        steerPlayer(p, carrier, TUNING.aiSpeed * 1.14 * tired, dt);
        p.stamina = clamp(p.stamina - TUNING.staminaDrain * 0.7 * dt, 0, 1);
      } else if (p === chaser) {
        steerPlayer(p, { x: ball.x + ball.vx * 0.12, y: ball.y + ball.vy * 0.12 }, TUNING.aiSpeed * 1.08, dt);
      } else {
        const target = supportPosition(p, ball, teamHasBall);
        const d = dist(p, target);
        steerPlayer(p, target, d > 130 ? TUNING.aiSpeed : TUNING.aiSpeed * 0.62, dt);
        p.stamina = clamp(p.stamina + TUNING.staminaRegen * dt, 0, 1);
      }
      void opponents;
    }
  });
}
