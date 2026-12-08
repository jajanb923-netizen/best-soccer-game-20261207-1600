// main.js — boots Lantern League: Dusk Derby, letterboxes the 1280x800 stage to the
// window, runs the match loop, and paints stadium, pitch, players, ball and HUD.

import { STAGE } from './config.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { createMatch, updateMatch } from './match.js';
import { createCrowd, drawStadium, drawPitch, drawGoalNets, drawGoalPosts } from './render-pitch.js';
import { drawPlayers, drawBall, drawConfetti } from './render-players.js';
import {
  drawScoreboard, drawBanner, drawAimAndPower, drawControls,
  drawTitle, drawFullTime, drawPaused, clockText,
} from './render-hud.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const state = createMatch();
const crowd = createCrowd();
const sound = createSound();

let scale = 1, offsetX = 0, offsetY = 0;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  scale = Math.min(canvas.width / STAGE.width, canvas.height / STAGE.height);
  offsetX = (canvas.width - STAGE.width * scale) / 2;
  offsetY = (canvas.height - STAGE.height * scale) / 2;
}
addEventListener('resize', resize);
resize();

const input = createInput(canvas, (clientX, clientY) => {
  const rect = canvas.getBoundingClientRect();
  const px = (clientX - rect.left) * (canvas.width / rect.width);
  const py = (clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
});

// Screenshot scenes stage a real moment and hold it still for the camera.
const shotName = new URLSearchParams(location.search).get('shot');
let shotAim = null;
if (shotName) {
  const staged = stageShot(state, shotName);
  shotAim = staged.aim;
  input.aim = shotAim;
  state.time = 12.5;
}

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1f16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  drawStadium(ctx, crowd, state.time, state.excitement);
  drawPitch(ctx);
  drawGoalNets(ctx);
  drawPlayers(ctx, state.squads, state.phase === 'play' ? state.controlled : null, state.time);
  drawBall(ctx, state.ball);
  drawGoalPosts(ctx);
  drawConfetti(ctx, state.confetti);
  drawAimAndPower(ctx, state, input.aim);
  drawScoreboard(ctx, state);
  drawBanner(ctx, state);
  drawTitle(ctx, state);
  drawFullTime(ctx, state);
  drawPaused(ctx, state);
  drawControls(ctx, state);
}

let last = performance.now();
let announced = '';
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) {
    if (input.wasPressed('p') && state.phase === 'play') state.paused = !state.paused;
    if (input.wasPressed('m')) sound.toggleMute();
    if (input.pressed.size > 0) sound.unlock();
    updateMatch(state, state.paused ? 0 : dt, input, sound);
    input.endFrame();
    const line = `${state.phase} ${state.score[0]}-${state.score[1]} ${clockText(state)}`;
    if (line !== announced) {
      announced = line;
      status.textContent = `Ember Foxes ${state.score[0]}, Tide Herons ${state.score[1]}, clock ${clockText(state)}, ${state.phase}.`;
    }
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
