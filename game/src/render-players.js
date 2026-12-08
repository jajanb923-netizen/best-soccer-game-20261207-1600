// render-players.js — readable kits at speed: striped shirts with numbers, animated
// legs, keeper colours, a selection ring with stamina, and a ball that reads in flight.

import { TEAMS, clamp } from './config.js';

function drawPlayer(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y + 20);
  ctx.scale(1.34, 1.34);
  ctx.translate(-p.x, -(p.y + 20));
  drawPlayerBody(ctx, p, time);
  ctx.restore();
}

function drawPlayerBody(ctx, p, time) {
  const team = TEAMS[p.team];
  const shirt = p.role === 'keeper' ? team.keeper : team.shirt;
  const running = p.speedNow > 24;
  const stride = running ? Math.sin(p.runPhase) * 9 : 0;
  const bob = running ? Math.abs(Math.cos(p.runPhase)) * 2.4 : Math.sin(time * 2 + p.number) * 0.7;
  const diveLean = p.dive > 0 ? p.diveDir * 15 : 0;
  const celebrateLift = p.celebrate > 0 ? Math.abs(Math.sin(time * 9 + p.number)) * 9 : 0;
  const x = p.x + diveLean, y = p.y - bob - celebrateLift;

  // Ground shadow stays on the turf while the body bobs, dives or jumps.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(p.x + diveLean * 0.6, p.y + 17, 15, 5.5, 0, 0, 6.29); ctx.fill();

  // Legs and boots, scissoring with the stride.
  ctx.strokeStyle = p.skin; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 8); ctx.lineTo(x - 4 + stride, y + 19);
  ctx.moveTo(x + 4, y + 8); ctx.lineTo(x + 4 - stride, y + 19);
  ctx.stroke();
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath(); ctx.arc(x - 4 + stride, y + 20, 3.6, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 4 - stride, y + 20, 3.6, 0, 6.29); ctx.fill();
  // Socks.
  ctx.strokeStyle = p.role === 'keeper' ? '#222' : team.socks; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 4 + stride * 0.72, y + 15); ctx.lineTo(x - 4 + stride, y + 19);
  ctx.moveTo(x + 4 - stride * 0.72, y + 15); ctx.lineTo(x + 4 - stride, y + 19);
  ctx.stroke();

  // Shorts.
  ctx.fillStyle = p.role === 'keeper' ? '#22242c' : team.shorts;
  ctx.beginPath(); ctx.roundRect(x - 10, y + 2, 20, 10, 3); ctx.fill();

  // Arms: swinging while running, thrown up in celebration, stretched in a dive.
  ctx.strokeStyle = shirt; ctx.lineWidth = 6;
  ctx.beginPath();
  if (p.celebrate > 0) {
    ctx.moveTo(x - 9, y - 8); ctx.lineTo(x - 16, y - 22);
    ctx.moveTo(x + 9, y - 8); ctx.lineTo(x + 16, y - 22);
  } else if (p.dive > 0) {
    ctx.moveTo(x - 9, y - 8); ctx.lineTo(x + diveLean * 1.7, y - 16);
    ctx.moveTo(x + 9, y - 8); ctx.lineTo(x + diveLean * 1.5, y - 6);
  } else {
    ctx.moveTo(x - 10, y - 9); ctx.lineTo(x - 14, y + 2 - stride * 0.5);
    ctx.moveTo(x + 10, y - 9); ctx.lineTo(x + 14, y + 2 + stride * 0.5);
  }
  ctx.stroke();
  ctx.strokeStyle = p.skin; ctx.lineWidth = 5;
  ctx.beginPath();
  if (p.celebrate <= 0 && p.dive <= 0) {
    ctx.moveTo(x - 14, y + 2 - stride * 0.5); ctx.lineTo(x - 15, y + 7 - stride * 0.5);
    ctx.moveTo(x + 14, y + 2 + stride * 0.5); ctx.lineTo(x + 15, y + 7 + stride * 0.5);
  }
  ctx.stroke();

  // Shirt with a chest stripe and a big readable number.
  ctx.fillStyle = shirt;
  ctx.beginPath(); ctx.roundRect(x - 12, y - 15, 24, 19, 6); ctx.fill();
  ctx.fillStyle = p.role === 'keeper' ? 'rgba(0,0,0,0.28)' : team.stripe;
  ctx.fillRect(x - 12, y - 8, 24, 5);
  ctx.fillStyle = p.role === 'keeper' ? '#1c1c22' : '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), x, y - 10.5);

  // Head with hair.
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(x, y - 23, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = p.hair;
  ctx.beginPath(); ctx.arc(x, y - 25.5, 8, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillRect(x - 8, y - 27, 16, 3.4);
}

/** Selection ring, stamina arc and press marker under the human's player. */
function drawControlledMarker(ctx, p, time) {
  const pulse = 1 + Math.sin(time * 6) * 0.06;
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 19, 27 * pulse, 10.5 * pulse, 0, 0, 6.29); ctx.stroke();
  // Stamina arc: green when fresh, red when spent.
  ctx.strokeStyle = p.stamina > 0.35 ? '#7CFC9A' : '#ff5a4e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 27, 16, -Math.PI / 2, -Math.PI / 2 + p.stamina * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 52); ctx.lineTo(p.x - 8, p.y - 63); ctx.lineTo(p.x + 8, p.y - 63);
  ctx.closePath(); ctx.fill();
}

/** All 14 players, sorted by depth so nearer bodies overlap farther ones. */
export function drawPlayers(ctx, squads, controlled, time) {
  const all = [...squads[0], ...squads[1]].sort((a, b) => a.y - b.y);
  for (const p of all) {
    if (p.pressing && p.team === 0) {
      ctx.strokeStyle = 'rgba(255,210,63,0.75)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, 19, 8, 0, 0, 6.29); ctx.stroke();
    }
    drawPlayer(ctx, p, time);
  }
  if (controlled) drawControlledMarker(ctx, controlled, time);
}

/** The ball: trail at speed, shadow that separates as a shot rises, spinning panels. */
export function drawBall(ctx, ball) {
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i], f = i / ball.trail.length;
    ctx.fillStyle = `rgba(255,255,255,${f * 0.28})`;
    ctx.beginPath(); ctx.arc(t.x, t.y - t.h, 4 + f * 6, 0, 6.29); ctx.fill();
  }
  const lift = clamp(ball.height, 0, 90);
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(ball.x + lift * 0.35, ball.y + 8, 11 - lift * 0.04, 4.4, 0, 0, 6.29);
  ctx.fill();
  const r = 12.5 + lift * 0.055;
  const by = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#20242a'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(ball.x, by, r, 0, 6.29); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#20242a';
  for (let i = 0; i < 5; i++) {
    const a = ball.spin + (i * Math.PI * 2) / 5;
    const px = ball.x + Math.cos(a) * r * 0.62, py = by + Math.sin(a) * r * 0.62;
    ctx.beginPath(); ctx.arc(px, py, r * 0.24, 0, 6.29); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(ball.x, by, r * 0.3, 0, 6.29); ctx.fill();
  // A bright rim so the ball reads against striped grass at full speed.
  ctx.strokeStyle = 'rgba(255,210,63,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ball.x, by, r + 2.5, ball.spin, ball.spin + 2.2); ctx.stroke();
}

/** Confetti burst over the scoring end while the crowd roars. */
export function drawConfetti(ctx, particles) {
  for (const c of particles) {
    ctx.save();
    ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = c.colour;
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
}
