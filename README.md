# Episode One: The Lantern Keeper of Embermere

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/kerry2803/lantern-keeper-embermere/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/kerry2803/lantern-keeper-embermere/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Wren keeps the last lantern in Embermere, a village of eight fog-bound hedge
mazes. Carry the light to the golden exit door of each garden before the oil
runs out. The parchment map fills in as you walk; wrong turns, mist snares
and fog wraiths all burn time and oil. Brass keys open locked gates, hedge
hammers break a wall and make a route the garden never planned, and every
level is harder for one stated reason — bigger hedges, thinner light, faster
wraiths — until dawn breaks over the last maze.

Every run is timed and counted: run time against par, steps, score, gems,
wrong turns and penalties all sit on the sidebar ledger next to the map.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes the entry dossier
```

- **Move:** WASD / arrow keys, or click a path and Wren follows the lantern
- **Space:** swing the hedge hammer through the hedge you face
- **P** pause · **R** restart level · **M** sound on/off

The game is static files with no network request: canvas, ES modules and
procedural WebAudio, all under `game/`. Mazes grow from fixed seeds, so every
player walks the same eight gardens.

## Layout

- `game/src/maze-generator.js` — seeded hedge mazes, keys, gates, snares, wraith routes
- `game/src/player-controller.js` — Wren's smooth movement and step counting
- `game/src/wraith-patrol.js` — fog wraith patrols and catch checks
- `game/src/fog-of-war-map.js` — lantern fog and the filling parchment map
- `game/src/hud-timer.js` — the timed, counted run ledger
- `game/src/maze-renderer.js` — hedges, golden door, lantern light
- `game/src/level-progression.js` — the eight gardens and why each is harder
- `game/src/sound-effects.js` — procedural WebAudio
- `game/src/screenshot-scenes.js` — deterministic `?shot=` capture scenes

<sub>Entered on [make.fun](https://make.fun/?ref=kerry&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
