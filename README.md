# Lantern League: Dusk Derby

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/jajanb923-netizen/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/jajanb923-netizen/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete soccer game for the [make.fun best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

Seven-a-side under the floodlights: the **Ember Foxes** (you, in orange, attacking
right) against the **Tide Herons** (teal). A full marked pitch with both goals and
nets, a broadcast scoreboard, a 90-minute clock, kickoffs after every goal, and a
full-time screen with match stats. The crowd murmurs, swells as the ball nears a
goal, and roars — confetti and all — when it crosses the line.

Shape the move rather than chasing the ball:

- **Passing that travels** — J plays it to the best open teammate, I slides a
  through ball into the channel for a runner. Passes can be intercepted.
- **Pressing** — hold L and a second Fox joins the hunt; tackles win the ball or
  leave the presser beaten for a beat.
- **Stamina** — Shift sprints and drains the ring around your player; tired legs
  are slower legs, for both teams.
- **Shots that rise** — hold K or the mouse to charge, release to strike toward
  the aim reticle. The ball lifts, trails, can clang the post, and keepers dive.
- Throw-ins, corners, goal kicks, keeper parries and punts, celebrations,
  rematches — the match starts, runs, and ends.

## Play

- **Enter** kick off / rematch, **WASD / arrows** move, **Shift** sprint
- **J** pass, **I** through ball, **hold K / mouse** charge a shot, release to shoot
- **L** press / tackle, **Q** switch player, **P** pause, **M** mute
- Mouse aims the shot; the dotted lane shows where it is going

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files (canvas, ES modules,
WebAudio stadium sound) and plays offline in a desktop browser. The source is
split by job — `match.js` runs the game, `ai.js` the team shape and pressing,
`ball.js` the physics, `render-*.js` the stadium, kits and scoreboard.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library.

## License

MIT — see [LICENSE](LICENSE).
