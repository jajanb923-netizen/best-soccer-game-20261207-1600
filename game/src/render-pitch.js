// render-pitch.js — the stadium bowl and the marked pitch: striped mowing, every line
// and area, both goals with nets, advertising boards, floodlights and a living crowd.

import { PITCH, STAGE, TEAMS, seededRandom } from './config.js';

const CROWD_COLOURS = ['#f2d5a0', '#e4572e', '#2e86ab', '#f6f7eb', '#393e41', '#e9c46a', '#7fb069', '#bc4b51', '#5e548e', '#f4a261'];

/** A fixed crowd of little supporters in the top and bottom stands. */
export function createCrowd() {
  const rand = seededRandom(20261208);
  const crowd = [];
  for (let row = 0; row < 7; row++) {
    for (let x = 26; x < STAGE.width - 20; x += 17) {
      crowd.push({ x: x + rand() * 7, y: 14 + row * 13 + rand() * 4, c: CROWD_COLOURS[(rand() * CROWD_COLOURS.length) | 0], phase: rand() * 6.28, stand: 0 });
      crowd.push({ x: x + rand() * 7, y: 728 + row * 10 + rand() * 3, c: CROWD_COLOURS[(rand() * CROWD_COLOURS.length) | 0], phase: rand() * 6.28, stand: 1 });
    }
  }
  return crowd;
}

function drawCrowd(ctx, crowd, time, excitement) {
  for (const fan of crowd) {
    const bounce = Math.abs(Math.sin(time * (2.2 + excitement * 5) + fan.phase)) * (1.6 + excitement * 6);
    ctx.fillStyle = fan.c;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - bounce, 4.6, 0, 6.29);
    ctx.fill();
    if (excitement > 0.35) {   // arms up when a goal goes in
      ctx.strokeStyle = fan.c; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fan.x - 5, fan.y - bounce - 6); ctx.lineTo(fan.x, fan.y - bounce - 1);
      ctx.lineTo(fan.x + 5, fan.y - bounce - 6); ctx.stroke();
    }
  }
}

function drawBoards(ctx) {
  const slogans = ['LANTERN LEAGUE', 'DUSK DERBY', 'EMBER FOXES', 'TIDE HERONS', 'PASS • PRESS • SHOOT', 'FLOODLIGHT FOOTBALL'];
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const boardW = 214;
  for (let i = 0; i < 6; i++) {
    const x = 26 + i * boardW;
    for (const y of [103, 701]) {
      ctx.fillStyle = i % 2 ? '#123c2b' : '#f4f1de';
      ctx.fillRect(x, y, boardW - 4, 15);
      ctx.fillStyle = i % 2 ? '#ffd23f' : '#123c2b';
      ctx.fillText(slogans[i], x + boardW / 2 - 2, y + 8);
    }
  }
  // Club banners hanging in the stands.
  for (const [team, x] of [[TEAMS[0], 238], [TEAMS[1], 1042]]) {
    ctx.fillStyle = team.banner;
    ctx.fillRect(x - 92, 30, 184, 34);
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.strokeRect(x - 92, 30, 184, 34);
    ctx.fillStyle = '#fff8e7'; ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(team.name.toUpperCase(), x, 48);
  }
}

function drawFloodlights(ctx) {
  for (const [x, y] of [[52, 44], [1228, 44], [52, 756], [1228, 756]]) {
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 190);
    glow.addColorStop(0, 'rgba(255,244,190,0.5)');
    glow.addColorStop(1, 'rgba(255,244,190,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 190, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#20242a'; ctx.fillRect(x - 22, y - 13, 44, 26);
    ctx.fillStyle = '#fff6cf';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
      ctx.beginPath(); ctx.arc(x - 15 + c * 10, y - 6 + r * 12, 3.6, 0, 6.29); ctx.fill();
    }
  }
}

/** Stands, crowd, boards and floodlight glow behind everything. */
export function drawStadium(ctx, crowd, time, excitement) {
  ctx.fillStyle = '#101820';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  const standGrad = ctx.createLinearGradient(0, 0, 0, 118);
  standGrad.addColorStop(0, '#1d2a3a'); standGrad.addColorStop(1, '#2c405a');
  ctx.fillStyle = standGrad; ctx.fillRect(0, 0, STAGE.width, 103);
  ctx.fillStyle = '#24344a'; ctx.fillRect(0, 716, STAGE.width, 84);
  drawCrowd(ctx, crowd, time, excitement);
  drawBoards(ctx);
  drawFloodlights(ctx);
}

/** The striped pitch with every marking: boxes, spots, arcs, centre circle, corners. */
export function drawPitch(ctx) {
  const { left, right, top, bottom, cx, cy } = PITCH;
  // Apron of darker grass around the lines.
  ctx.fillStyle = '#1e6b34';
  ctx.fillRect(left - 58, top, PITCH.width + 116, PITCH.height);
  // Mowing stripes.
  const stripes = 14, sw = PITCH.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#2f9e4f' : '#37b357';
    ctx.fillRect(left + i * sw, top, sw + 1, PITCH.height);
  }
  // A soft worn patch in each goalmouth and at the centre spot.
  for (const [x, y, r] of [[left + 30, cy, 66], [right - 30, cy, 66], [cx, cy, 54]]) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, 'rgba(190,170,90,0.30)'); g.addColorStop(1, 'rgba(190,170,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.94)';
  ctx.lineWidth = 3;
  ctx.strokeRect(left, top, PITCH.width, PITCH.height);
  ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, bottom); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, PITCH.centreRadius, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 6.29); ctx.fill();

  for (const side of [-1, 1]) {
    const lineX = side < 0 ? left : right;
    const inward = -side;
    // Penalty box and six-yard box.
    ctx.strokeRect(side < 0 ? lineX : lineX - PITCH.boxWidth, cy - PITCH.boxHalf, PITCH.boxWidth, PITCH.boxHalf * 2);
    ctx.strokeRect(side < 0 ? lineX : lineX - PITCH.sixWidth, cy - PITCH.sixHalf, PITCH.sixWidth, PITCH.sixHalf * 2);
    // Penalty spot and arc.
    const spotX = lineX + inward * PITCH.spotDist;
    ctx.beginPath(); ctx.arc(spotX, cy, 5, 0, 6.29); ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, cy, 74, side < 0 ? -0.93 : Math.PI - 0.93, side < 0 ? 0.93 : Math.PI + 0.93, side > 0);
    ctx.stroke();
    // Corner arcs.
    for (const cornerY of [top, bottom]) {
      ctx.beginPath();
      ctx.arc(lineX, cornerY, 16,
        cornerY === top ? (side < 0 ? 0 : Math.PI / 2) : (side < 0 ? -Math.PI / 2 : Math.PI),
        cornerY === top ? (side < 0 ? Math.PI / 2 : Math.PI) : (side < 0 ? 0 : Math.PI * 1.5));
      ctx.stroke();
    }
  }
}

/** Goal nets behind each line, drawn before the players. */
export function drawGoalNets(ctx) {
  for (const side of [-1, 1]) {
    const lineX = side < 0 ? PITCH.left : PITCH.right;
    const backX = lineX + side * PITCH.goalDepth;
    const topY = PITCH.cy - PITCH.goalHalf, botY = PITCH.cy + PITCH.goalHalf;
    ctx.fillStyle = 'rgba(240,248,255,0.20)';
    ctx.beginPath();
    ctx.moveTo(lineX, topY); ctx.lineTo(backX, topY + 12);
    ctx.lineTo(backX, botY - 12); ctx.lineTo(lineX, botY);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      ctx.beginPath();
      ctx.moveTo(lineX + (backX - lineX) * t, topY + 12 * t);
      ctx.lineTo(lineX + (backX - lineX) * t, botY - 12 * t);
      ctx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      const y = topY + (PITCH.goalHalf * 2 * i) / 8;
      ctx.beginPath(); ctx.moveTo(lineX, y); ctx.lineTo(backX, y + (PITCH.cy - y) * 0.18); ctx.stroke();
    }
  }
}

/** White posts and crossbar, drawn over the players so the mouth reads clearly. */
export function drawGoalPosts(ctx) {
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const lineX = side < 0 ? PITCH.left : PITCH.right;
    const backX = lineX + side * PITCH.goalDepth;
    ctx.beginPath();
    ctx.moveTo(backX, PITCH.cy - PITCH.goalHalf + 12);
    ctx.lineTo(lineX, PITCH.cy - PITCH.goalHalf);
    ctx.lineTo(lineX, PITCH.cy + PITCH.goalHalf);
    ctx.lineTo(backX, PITCH.cy + PITCH.goalHalf - 12);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    for (const y of [PITCH.cy - PITCH.goalHalf, PITCH.cy + PITCH.goalHalf]) {
      ctx.beginPath(); ctx.arc(lineX, y, 5.5, 0, 6.29); ctx.fill();
    }
  }
}
