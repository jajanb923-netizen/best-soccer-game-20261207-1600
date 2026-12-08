// players.js — squads and formations: seven-a-side, each player with a home slot,
// a shirt number, a role, stamina, and a face/hair pairing so kits stay readable.

import { PITCH, TEAMS } from './config.js';

// Formation slots in pitch fractions (x from own goal to theirs, y across the pitch).
// 1 keeper, 2 defenders, 2 midfielders, 2 forwards: enough width to shape a move.
const FORMATION = [
  { role: 'keeper', number: 1, fx: 0.035, fy: 0.50 },
  { role: 'defender', number: 4, fx: 0.20, fy: 0.28 },
  { role: 'defender', number: 5, fx: 0.20, fy: 0.72 },
  { role: 'midfielder', number: 8, fx: 0.42, fy: 0.34 },
  { role: 'midfielder', number: 10, fx: 0.46, fy: 0.66 },
  { role: 'forward', number: 9, fx: 0.68, fy: 0.40 },
  { role: 'forward', number: 11, fx: 0.72, fy: 0.62 },
];

const SKIN = ['#f2c79b', '#c98a5a', '#8a5a38', '#f7d7b5', '#a96b42', '#6f452a', '#e8b48c'];
const HAIR = ['#241a12', '#0e0e10', '#5a3a1c', '#c9a24d', '#33302e', '#7a2d16', '#191919'];

/** The home position of a formation slot for a team, in stage pixels. */
export function homePosition(teamIndex, slot) {
  const dir = TEAMS[teamIndex].attackDir;
  const ownGoalX = dir > 0 ? PITCH.left : PITCH.right;
  return {
    x: ownGoalX + dir * slot.fx * PITCH.width,
    y: PITCH.top + slot.fy * PITCH.height,
  };
}

/** Build both squads fresh for a match. */
export function createSquads() {
  return TEAMS.map((team, teamIndex) =>
    FORMATION.map((slot, i) => {
      const home = homePosition(teamIndex, slot);
      return {
        team: teamIndex, role: slot.role, number: slot.number,
        home, x: home.x, y: home.y, vx: 0, vy: 0,
        facing: team.attackDir, runPhase: i * 1.7, speedNow: 0,
        stamina: 1, tackleCooldown: 0, dive: 0, diveDir: 0,
        celebrate: 0, skin: SKIN[(i + teamIndex * 3) % SKIN.length],
        hair: HAIR[(i * 2 + teamIndex) % HAIR.length],
        controlled: false, pressing: false,
      };
    }),
  );
}

/** Send every player back to their formation slot for a kickoff. */
export function resetToFormation(squads, kickoffTeam) {
  squads.forEach((squad, teamIndex) => {
    squad.forEach((p) => {
      p.x = p.home.x; p.y = p.home.y; p.vx = 0; p.vy = 0;
      p.dive = 0; p.celebrate = 0; p.pressing = false;
      p.facing = TEAMS[teamIndex].attackDir;
    });
    // The kickoff team's number 9 steps to the centre spot with the ball.
    if (teamIndex === kickoffTeam) {
      const striker = squad.find((p) => p.number === 9);
      striker.x = PITCH.cx - TEAMS[teamIndex].attackDir * 16;
      striker.y = PITCH.cy;
    }
  });
}

/** The outfield player of a squad nearest to a point (keepers never chase loose balls). */
export function nearestOutfielder(squad, point, exclude = null) {
  let best = null, bestD = Infinity;
  for (const p of squad) {
    if (p.role === 'keeper' || p === exclude) continue;
    const d = Math.hypot(p.x - point.x, p.y - point.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
