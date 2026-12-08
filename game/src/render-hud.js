// render-hud.js — scoreboard and clock, banners, aim reticle and shot power,
// title and full-time screens: the match can visibly start, run, and end.

import { STAGE, TEAMS } from './config.js';

/** Match clock as football minutes:seconds from elapsed real seconds. */
export function clockText(state) {
  const minutes = Math.min(90, Math.floor((state.elapsed / state.matchSeconds) * 90));
  const seconds = Math.floor(((state.elapsed / state.matchSeconds) * 90 - minutes) * 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}

/** Broadcast-style scoreboard: club chips, score, clock, and the half. */
export function drawScoreboard(ctx, state) {
  const w = 476, x = STAGE.width / 2 - w / 2, y = 12;
  ctx.fillStyle = 'rgba(8,14,20,0.92)';
  panel(ctx, x, y, w, 58, 14); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.4; ctx.stroke();

  for (const [i, team] of TEAMS.entries()) {
    const chipX = i === 0 ? x + 14 : x + w - 104;
    ctx.fillStyle = team.shirt;
    panel(ctx, chipX, y + 11, 90, 36, 9); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(team.short, chipX + 45, y + 30);
  }
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`${state.score[0]} – ${state.score[1]}`, STAGE.width / 2 - 48, y + 30);
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 25px ui-monospace, monospace';
  ctx.fillText(clockText(state), STAGE.width / 2 + 62, y + 28);
  ctx.fillStyle = '#cfe8d8'; ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText(state.phase === 'fulltime' ? 'FULL TIME' : state.elapsed < state.matchSeconds / 2 ? '1ST HALF' : '2ND HALF',
    STAGE.width / 2 + 62, y + 51);
}

/** Big centre banner for goals, kickoffs, restarts and the final whistle. */
export function drawBanner(ctx, state) {
  if (!state.banner) return;
  const { title, sub, colour } = state.banner;
  const w = 560, x = STAGE.width / 2 - w / 2, y = 292;
  ctx.fillStyle = 'rgba(6,12,16,0.88)';
  panel(ctx, x, y, w, 118, 20); ctx.fill();
  ctx.strokeStyle = colour; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = colour; ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(title, STAGE.width / 2, y + 46);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillText(sub, STAGE.width / 2, y + 92);
}

/** Mouse aim reticle plus the shot-charge meter beside the carrier. */
export function drawAimAndPower(ctx, state, aim) {
  if (state.phase !== 'play' || !state.ball.owner || state.ball.owner.team !== 0) return;
  ctx.strokeStyle = 'rgba(255,210,63,0.95)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(aim.x, aim.y, 13, 0, 6.29); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(aim.x - 20, aim.y); ctx.lineTo(aim.x - 7, aim.y);
  ctx.moveTo(aim.x + 7, aim.y); ctx.lineTo(aim.x + 20, aim.y);
  ctx.moveTo(aim.x, aim.y - 20); ctx.lineTo(aim.x, aim.y - 7);
  ctx.moveTo(aim.x, aim.y + 7); ctx.lineTo(aim.x, aim.y + 20);
  ctx.stroke();
  // Dotted lane from the carrier to the aim point.
  const c = state.ball.owner;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.setLineDash([3, 9]);
  ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(aim.x, aim.y); ctx.stroke();
  ctx.setLineDash([]);
  if (state.shotCharge > 0.02) {
    const w = 78, x = c.x - w / 2, y = c.y - 80;
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; panel(ctx, x, y, w, 13, 6); ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7CFC9A'); grad.addColorStop(0.65, '#ffd23f'); grad.addColorStop(1, '#ff5a4e');
    ctx.fillStyle = grad;
    panel(ctx, x + 2, y + 2, (w - 4) * state.shotCharge, 9, 4); ctx.fill();
  }
}

/** Controls strip along the bottom boards. */
export function drawControls(ctx, state) {
  ctx.fillStyle = 'rgba(6,12,16,0.82)';
  panel(ctx, STAGE.width / 2 - 468, 762, 936, 30, 10); ctx.fill();
  ctx.fillStyle = '#e8f4ec'; ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const text = state.phase === 'title'
    ? 'ENTER kick off  •  WASD move  •  SHIFT sprint  •  J pass  •  I through ball  •  hold K / mouse shoot  •  L press  •  Q switch'
    : 'WASD move • SHIFT sprint • J pass • I through ball • hold K/mouse: rising shot • L press • Q switch • P pause • M mute';
  ctx.fillText(text, STAGE.width / 2, 778);
}

/** Title screen over the staged pitch: name, clubs, and how the match is won. */
export function drawTitle(ctx, state) {
  if (state.phase !== 'title') return;
  ctx.fillStyle = 'rgba(4,10,8,0.52)';
  ctx.fillRect(0, 84, STAGE.width, 632);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('🏮  L A N T E R N   L E A G U E  🏮', STAGE.width / 2, 196);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('DUSK DERBY', STAGE.width / 2, 272);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[0].shirt; ctx.fillText('EMBER FOXES', STAGE.width / 2 - 218, 348);
  ctx.fillStyle = '#ffffff'; ctx.fillText('vs', STAGE.width / 2, 348);
  ctx.fillStyle = '#35c4d4'; ctx.fillText('TIDE HERONS', STAGE.width / 2 + 218, 348);
  ctx.fillStyle = '#e8f4ec'; ctx.font = '21px system-ui, sans-serif';
  ctx.fillText('Seven-a-side under the floodlights. Shape the move: pass, press, sprint —', STAGE.width / 2, 404);
  ctx.fillText('then let the shot rise. Most goals in 90 minutes lifts the lantern.', STAGE.width / 2, 434);
  const pulse = 0.75 + Math.sin(state.time * 4) * 0.25;
  ctx.fillStyle = `rgba(255,210,63,${pulse})`; ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO KICK OFF', STAGE.width / 2, 512);
}

/** Full-time screen: result, scorers' tally and match stats prove the match ended. */
export function drawFullTime(ctx, state) {
  if (state.phase !== 'fulltime') return;
  ctx.fillStyle = 'rgba(4,10,8,0.55)';
  ctx.fillRect(0, 84, STAGE.width, 632);
  const w = 620, x = STAGE.width / 2 - w / 2, y = 168;
  ctx.fillStyle = 'rgba(8,16,22,0.94)';
  panel(ctx, x, y, w, 408, 24); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('FULL TIME', STAGE.width / 2, y + 44);
  const winner = state.score[0] === state.score[1] ? 'A DRAW UNDER THE LANTERNS'
    : `${TEAMS[state.score[0] > state.score[1] ? 0 : 1].name.toUpperCase()} WIN THE DERBY!`;
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText(winner, STAGE.width / 2, y + 88);
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[0].shirt; ctx.fillText(String(state.score[0]), STAGE.width / 2 - 150, y + 162);
  ctx.fillStyle = '#ffffff'; ctx.fillText('–', STAGE.width / 2, y + 162);
  ctx.fillStyle = '#35c4d4'; ctx.fillText(String(state.score[1]), STAGE.width / 2 + 150, y + 162);
  ctx.font = 'bold 19px system-ui, sans-serif'; ctx.fillStyle = '#cfe8d8';
  ctx.fillText('EMBER FOXES', STAGE.width / 2 - 150, y + 208);
  ctx.fillText('TIDE HERONS', STAGE.width / 2 + 150, y + 208);

  const s = state.stats;
  const rows = [
    ['Shots', s.shots[0], s.shots[1]],
    ['Passes completed', s.passes[0], s.passes[1]],
    ['Possession', `${Math.round(s.possession[0])}%`, `${Math.round(s.possession[1])}%`],
    ['Tackles won', s.tackles[0], s.tackles[1]],
  ];
  ctx.font = 'bold 20px system-ui, sans-serif';
  rows.forEach(([label, a, b], i) => {
    const ry = y + 244 + i * 32;
    ctx.fillStyle = '#9fb8aa'; ctx.fillText(label, STAGE.width / 2, ry);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(a), STAGE.width / 2 - 190, ry);
    ctx.fillText(String(b), STAGE.width / 2 + 190, ry);
  });
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillText('ENTER — REMATCH', STAGE.width / 2, y + 382);
}

export function drawPaused(ctx, state) {
  if (!state.paused) return;
  ctx.fillStyle = 'rgba(4,10,8,0.55)'; ctx.fillRect(0, 84, STAGE.width, 632);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED — P to resume', STAGE.width / 2, 400);
}
