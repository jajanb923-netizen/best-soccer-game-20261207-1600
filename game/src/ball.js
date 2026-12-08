// ball.js — ball physics: a pass travels along the grass, a charged shot rises off it,
// the ball spins, leaves a short trail at speed, and rattles the net when it crosses.

import { PITCH, TUNING, clamp } from './config.js';

export function createBall() {
  return {
    x: PITCH.cx, y: PITCH.cy, vx: 0, vy: 0,
    height: 0, vHeight: 0, spin: 0, trail: [],
    owner: null,          // player dribbling it, or null when loose / in flight
    lastTouchTeam: 0, intendedFor: null, shotBy: null,
  };
}

/** Put the ball at a point, dead still, owned by nobody. */
export function placeBall(ball, x, y) {
  ball.x = x; ball.y = y; ball.vx = 0; ball.vy = 0;
  ball.height = 0; ball.vHeight = 0; ball.owner = null;
  ball.intendedFor = null; ball.shotBy = null; ball.trail.length = 0;
}

/** Strike the ball toward a target point. lift > 0 sends a shot rising off the turf. */
export function strikeBall(ball, from, target, speed, lift = 0) {
  const dx = target.x - from.x, dy = target.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.x = from.x; ball.y = from.y;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vHeight = lift;
  ball.owner = null;
  ball.trail.length = 0;
}

export function ballSpeed(ball) { return Math.hypot(ball.vx, ball.vy); }

/**
 * Advance a loose ball one step. Returns 'goal-left' / 'goal-right' when it crosses a
 * goal line inside the mouth, 'post' when it clangs a post, else null. Lines other
 * than the goal mouth are handled by the match (throw-ins, corners, goal kicks).
 */
export function stepLooseBall(ball, dt) {
  ball.trail.push({ x: ball.x, y: ball.y, h: ball.height });
  if (ball.trail.length > 14) ball.trail.shift();

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const keep = Math.pow(TUNING.ballFriction, dt);
  ball.vx *= keep; ball.vy *= keep;
  ball.spin += ballSpeed(ball) * dt * 0.045;

  if (ball.height > 0 || ball.vHeight > 0) {
    ball.height += ball.vHeight * dt;
    ball.vHeight -= 620 * dt;                    // gravity pulls a rising shot down
    if (ball.height <= 0) { ball.height = 0; ball.vHeight = 0; }
  }

  // Posts: two small circles on each goal line. A rising ball can clear the bar.
  for (const lineX of [PITCH.left, PITCH.right]) {
    for (const postY of [PITCH.cy - PITCH.goalHalf, PITCH.cy + PITCH.goalHalf]) {
      if (Math.hypot(ball.x - lineX, ball.y - postY) < 13 && ball.height < 34) {
        ball.vx = -ball.vx * 0.62;
        ball.vy += (ball.y < postY ? -90 : 90);
        ball.x += Math.sign(ball.vx || 1) * 6;
        return 'post';
      }
    }
  }

  const inMouth = Math.abs(ball.y - PITCH.cy) < PITCH.goalHalf - 4 && ball.height < 40;
  if (inMouth && ball.x < PITCH.left - 6) return 'goal-left';
  if (inMouth && ball.x > PITCH.right + 6) return 'goal-right';
  return null;
}

/** Keep a dribbled ball glued just ahead of its carrier's boots. */
export function dribbleBall(ball, carrier, dt) {
  const ahead = 17;
  const tx = carrier.x + Math.cos(carrier.heading ?? 0) * ahead;
  const ty = carrier.y + Math.sin(carrier.heading ?? 0) * ahead;
  ball.x += (tx - ball.x) * Math.min(1, dt * 14);
  ball.y += (ty - ball.y) * Math.min(1, dt * 14);
  ball.height = 0; ball.vHeight = 0;
  ball.spin += carrier.speedNow * dt * 0.05;
  ball.trail.length = 0;
  ball.x = clamp(ball.x, PITCH.left - 30, PITCH.right + 30);
  ball.y = clamp(ball.y, PITCH.top - 30, PITCH.bottom + 30);
}
