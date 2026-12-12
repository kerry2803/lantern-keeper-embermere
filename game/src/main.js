// Episode One: The Lantern Keeper of Embermere — Wren carries the last
// lantern through eight foggy hedge mazes. Every run is timed and counted:
// steps, gems, wrong turns and penalties all land on the sidebar ledger.

import { LEVELS, levelByIndex, starsForRun } from "./level-progression.js";
import {
  breakHedgeWall, cellKey, findPath, generateMaze, openNeighbours,
} from "./maze-generator.js";
import {
  advancePlayerMotion, createPlayer, isGateBlocking,
  knockPlayerBackToJunction, tryStepPlayer,
} from "./player-controller.js";
import {
  advanceWraiths, createWraiths, nearestWraithDistance, wraithCaughtPlayer,
} from "./wraith-patrol.js";
import {
  createExploredMap, recordTrailStep, revealAroundLantern,
} from "./fog-of-war-map.js";
import { drawBanner, drawMazeScene, mazeGeometry } from "./maze-renderer.js";
import { drawSidebarHud, formatRunTime } from "./hud-timer.js";
import { createSoundBank } from "./sound-effects.js";
import { stageScreenshotScene } from "./screenshot-scenes.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusLine = document.getElementById("status");
const sounds = createSoundBank();
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = {
  screen: "title",
  levelIndex: 0,
  level: levelByIndex(0),
  maze: null, player: null, wraiths: [], map: null,
  elapsedSeconds: 0, penaltySeconds: 0, oil: 100, score: 0,
  gemsCollected: 0, wrongTurns: 0, message: "",
  floaters: [], visitedDeadEnds: new Set(),
  totalScore: 0, totalSeconds: 0, totalSteps: 0, stars: [],
  frozenTime: null, bannerLines: [],
};

function startLevel(index) {
  state.levelIndex = index;
  state.level = levelByIndex(index);
  state.maze = generateMaze(state.level);
  state.player = createPlayer(state.maze.start);
  state.wraiths = createWraiths(state.maze.wraithRoutes, state.level.wraithSpeed ?? 1);
  state.map = createExploredMap(state.maze);
  state.elapsedSeconds = 0;
  state.penaltySeconds = 0;
  state.oil = 100;
  state.score = 0;
  state.gemsCollected = 0;
  state.wrongTurns = 0;
  state.floaters = [];
  state.visitedDeadEnds = new Set();
  state.message = `${state.level.reason}. Reach the golden ★ EXIT door.`;
  revealAroundLantern(state.map, state.maze,
    state.maze.start.x, state.maze.start.y, state.level.lanternRadius);
  recordTrailStep(state.map, state.maze.start);
  announce(`${state.level.name}. ${state.level.reason}.`);
}

function announce(text) {
  statusLine.textContent = text;
}

function addFloater(text, colour) {
  state.floaters.push({
    x: state.player.cell.x, y: state.player.cell.y - 0.6,
    text, colour, rise: 0,
  });
}

function applyPenalty(seconds, oilCost, label) {
  state.elapsedSeconds += seconds;
  state.penaltySeconds += seconds;
  state.oil = Math.max(0, state.oil - oilCost);
  addFloater(`${label} +${seconds}s`, "#fca5a5");
}

function onArriveAtCell(nowSeconds) {
  const { player, maze } = state;
  revealAroundLantern(state.map, maze, player.cell.x, player.cell.y,
    state.level.lanternRadius);
  recordTrailStep(state.map, player.cell);
  sounds.footstep();

  for (const gem of maze.gems) {
    if (!gem.taken && gem.x === player.cell.x && gem.y === player.cell.y) {
      gem.taken = true;
      state.gemsCollected += 1;
      state.score += 50;
      addFloater("+50 ◆", "#99f6e4");
      sounds.pickUpGem();
    }
  }
  for (const key of maze.keys) {
    if (!key.taken && key.x === player.cell.x && key.y === player.cell.y) {
      key.taken = true;
      player.keysHeld += 1;
      state.score += 25;
      state.message = "🗝 Brass key in hand. Walk into the locked gate to open it.";
      addFloater("KEY!", "#fde68a");
      sounds.pickUpKey();
    }
  }
  for (const hammer of maze.hammers) {
    if (!hammer.taken && hammer.x === player.cell.x && hammer.y === player.cell.y) {
      hammer.taken = true;
      player.hammersHeld += 1;
      state.score += 25;
      state.message = "🔨 Hedge hammer! Face a hedge and press Space to break through.";
      addFloater("HAMMER!", "#fde68a");
      sounds.pickUpKey();
    }
  }
  for (const snare of maze.snares) {
    if (!snare.sprung && snare.x === player.cell.x && snare.y === player.cell.y) {
      snare.sprung = true;
      player.slowUntil = nowSeconds + 2.5;
      state.message = "🕸 Mist snare! Five seconds gone and your boots are heavy.";
      applyPenalty(5, 6, "Snare");
      sounds.snareSprung();
    }
  }
  const key = cellKey(player.cell.x, player.cell.y);
  if (maze.deadEnds.has(key) && !state.visitedDeadEnds.has(key)) {
    state.visitedDeadEnds.add(key);
    state.wrongTurns += 1;
    state.message = "↩ Dead end. The lantern burns lower — wrong turns cost time.";
    applyPenalty(3, 4, "Wrong turn");
    sounds.wrongTurn();
  }
  if (player.cell.x === maze.exit.x && player.cell.y === maze.exit.y) {
    completeLevel();
  }
}

function completeLevel() {
  const timeBonus = Math.max(0, Math.round(state.level.parSeconds - state.elapsedSeconds)) * 10;
  const oilBonus = Math.round(state.oil) * 2;
  state.score += 300 + timeBonus + oilBonus;
  const stars = starsForRun(state.elapsedSeconds, state.level.parSeconds, state.wrongTurns);
  state.stars[state.levelIndex] = stars;
  state.totalScore += state.score;
  state.totalSeconds += state.elapsedSeconds;
  state.totalSteps += state.player.steps;
  sounds.levelComplete();
  if (state.levelIndex >= LEVELS.length - 1) {
    state.screen = "victory";
    announce("Dawn over Embermere. You finished all eight mazes.");
  } else {
    state.screen = "levelComplete";
    announce(`${state.level.name} complete in ${formatRunTime(state.elapsedSeconds)}.`);
  }
}

function gameOver() {
  state.screen = "gameOver";
  sounds.gameOver();
  announce("The lantern went out. Press R to try the level again.");
}

function attemptStep(dx, dy, nowSeconds) {
  const result = tryStepPlayer(state.player, state.maze, dx, dy, nowSeconds);
  if (result === "hedge") {
    sounds.bumpHedge();
    state.message = state.player.hammersHeld > 0
      ? "🌿 Solid hedge. Press Space to swing the hammer through it."
      : "🌿 Solid hedge. The lantern shows no way through here.";
  } else if (result === "locked") {
    state.message = "🔒 Locked gate. Somewhere in the fog is a brass key.";
    sounds.bumpHedge();
  } else if (result === "unlocked") {
    state.message = "🗝 The gate swings open. The way out is closer now.";
    state.score += 40;
    addFloater("GATE OPEN!", "#fde68a");
    sounds.unlockGate();
  }
  return result;
}

function swingHammer() {
  const { player, maze } = state;
  if (player.hammersHeld <= 0) {
    state.message = "🔨 No hammer in hand. Hammers hide in dead ends.";
    return;
  }
  const { dx, dy } = player.facing;
  if (breakHedgeWall(maze, player.cell.x, player.cell.y, dx, dy)) {
    player.hammersHeld -= 1;
    state.score += 30;
    state.message = "🔨 Hedge broken! You made a route the garden never planned.";
    addFloater("NEW ROUTE!", "#fde68a");
    sounds.hammerBreak();
    revealAroundLantern(state.map, maze, player.cell.x + dx, player.cell.y + dy, 1.6);
  } else {
    state.message = "🔨 Nothing to break that way — face a hedge first.";
  }
}

function planClickPath(targetX, targetY) {
  const blocked = new Set(state.maze.gates
    .filter((gate) => !gate.open && state.player.keysHeld <= 0)
    .map((gate) => cellKey(gate.x, gate.y)));
  const path = findPath(state.maze, state.player.cell, { x: targetX, y: targetY }, blocked);
  if (path && path.length > 1) {
    state.player.clickPath = path.slice(1);
    state.message = "🏮 Wren follows the lantern light…";
  } else if (isGateBlocking(state.maze, targetX, targetY)) {
    state.message = "🔒 That gate needs a brass key first.";
  } else {
    state.message = "🌿 No open path there. A hammer could make one.";
  }
}

const heldDirections = [];
const KEY_DIRECTIONS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

window.addEventListener("keydown", (event) => {
  sounds.unlock();
  if (KEY_DIRECTIONS[event.code]) {
    event.preventDefault();
    if (!heldDirections.some(([dx, dy]) => dx === KEY_DIRECTIONS[event.code][0]
      && dy === KEY_DIRECTIONS[event.code][1])) {
      heldDirections.push(KEY_DIRECTIONS[event.code]);
    }
    state.player.clickPath = [];
    return;
  }
  if (event.code === "Space") {
    event.preventDefault();
    if (state.screen === "playing") swingHammer();
  } else if (event.code === "Enter") {
    advanceScreen();
  } else if (event.code === "KeyR") {
    if (state.screen !== "title") { startLevel(state.levelIndex); state.screen = "playing"; }
  } else if (event.code === "KeyP" || event.code === "Escape") {
    togglePause();
  } else if (event.code === "KeyM") {
    toggleSound();
  }
});
window.addEventListener("keyup", (event) => {
  const dir = KEY_DIRECTIONS[event.code];
  if (!dir) return;
  const index = heldDirections.findIndex(([dx, dy]) => dx === dir[0] && dy === dir[1]);
  if (index >= 0) heldDirections.splice(index, 1);
});

function advanceScreen() {
  if (state.screen === "title") {
    startLevel(0);
    state.screen = "playing";
  } else if (state.screen === "levelComplete") {
    startLevel(state.levelIndex + 1);
    state.screen = "playing";
  } else if (state.screen === "gameOver") {
    startLevel(state.levelIndex);
    state.screen = "playing";
  } else if (state.screen === "victory") {
    state.totalScore = 0; state.totalSeconds = 0; state.totalSteps = 0; state.stars = [];
    startLevel(0);
    state.screen = "playing";
  }
}

function togglePause() {
  if (state.screen === "playing") state.screen = "paused";
  else if (state.screen === "paused") state.screen = "playing";
}

function toggleSound() {
  const on = sounds.toggle();
  document.getElementById("btn-sound").textContent = `Sound: ${on ? "on" : "off"}`;
}

canvas.addEventListener("pointerdown", (event) => {
  sounds.unlock();
  canvas.focus();
  if (state.screen !== "playing") { advanceScreen(); return; }
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (1280 / rect.width);
  const py = (event.clientY - rect.top) * (800 / rect.height);
  const geo = mazeGeometry(state.maze);
  const cellX = Math.floor((px - geo.originX) / geo.cell);
  const cellY = Math.floor((py - geo.originY) / geo.cell);
  if (cellX < 0 || cellY < 0 || cellX >= state.maze.cols || cellY >= state.maze.rows) return;
  const dx = cellX - state.player.cell.x;
  const dy = cellY - state.player.cell.y;
  const adjacentWall = Math.abs(dx) + Math.abs(dy) === 1
    && !openNeighbours(state.maze, state.player.cell.x, state.player.cell.y)
      .some((n) => n.dx === dx && n.dy === dy);
  if (adjacentWall && state.player.hammersHeld > 0) {
    state.player.facing = { dx, dy };
    swingHammer();
    return;
  }
  planClickPath(cellX, cellY);
});

document.getElementById("btn-pause").addEventListener("click", togglePause);
document.getElementById("btn-restart").addEventListener("click", () => {
  if (state.screen !== "title") { startLevel(state.levelIndex); state.screen = "playing"; }
});
document.getElementById("btn-sound").addEventListener("click", toggleSound);

function updateGame(dtSeconds, nowSeconds) {
  if (state.screen !== "playing") return;
  state.elapsedSeconds += dtSeconds;
  state.oil = Math.max(0, state.oil - dtSeconds * (100 / (state.level.parSeconds * 2.4)));
  if (state.oil <= 0) { gameOver(); return; }

  if (state.player.moveT >= 1) {
    if (heldDirections.length > 0) {
      const [dx, dy] = heldDirections[heldDirections.length - 1];
      attemptStep(dx, dy, nowSeconds);
    } else if (state.player.clickPath.length > 0) {
      const next = state.player.clickPath[0];
      const dx = next.x - state.player.cell.x;
      const dy = next.y - state.player.cell.y;
      const result = attemptStep(dx, dy, nowSeconds);
      if (result === "stepped" || result === "unlocked") state.player.clickPath.shift();
      else state.player.clickPath = [];
    }
  }
  const arrived = advancePlayerMotion(state.player, state.maze, dtSeconds, nowSeconds);
  if (arrived) onArriveAtCell(nowSeconds);

  advanceWraiths(state.wraiths, dtSeconds);
  if (nowSeconds >= state.player.invulnerableUntil
    && wraithCaughtPlayer(state.wraiths, state.player)) {
    state.player.invulnerableUntil = nowSeconds + 3;
    state.message = "👻 The wraith drinks your light! Back to the last junction.";
    applyPenalty(10, 12, "Wraith");
    knockPlayerBackToJunction(state.player);
    revealAroundLantern(state.map, state.maze,
      state.player.cell.x, state.player.cell.y, state.level.lanternRadius);
    sounds.wraithTouch();
  } else if (nearestWraithDistance(state.wraiths, state.player) < 2.6
    && state.screen === "playing") {
    state.message = "👻 Cold air — a wraith is close. Time your crossing.";
  }

  for (const floater of state.floaters) floater.rise += dtSeconds * (reducedMotion ? 0.9 : 0.55);
  state.floaters = state.floaters.filter((floater) => floater.rise < 1);
}

function drawFrame(nowSeconds) {
  ctx.fillStyle = "#07131c";
  ctx.fillRect(0, 0, 1280, 800);
  drawMazeScene(ctx, state, nowSeconds);
  drawSidebarHud(ctx, state);
  if (state.screen === "title") {
    drawBanner(ctx, "🏮 The Lantern Keeper", [
      "Episode One: Wren and the eight hedges of Embermere",
      "Reach the golden ★ EXIT before the lantern oil runs out.",
      "The parchment map fills as you walk — wrong turns cost time.",
      "Keys open gates · hammers break hedges · wraiths steal light.",
      "",
      "▶ Press Enter or click to light the lantern",
    ]);
  } else if (state.screen === "paused") {
    drawBanner(ctx, "⏸ Paused", ["The fog waits with you.", "Press P to keep walking."]);
  } else if (state.screen === "levelComplete") {
    const stars = "★★★".slice(0, state.stars[state.levelIndex])
      + "☆☆☆".slice(0, 3 - state.stars[state.levelIndex]);
    drawBanner(ctx, "★ Door reached!", [
      `${state.level.name} — ${stars}`,
      `Time ${formatRunTime(state.elapsedSeconds)} · Steps ${state.player.steps} · Score ${state.score}`,
      `Gems ${state.gemsCollected}/${state.maze.gems.length} · Wrong turns ${state.wrongTurns} · Oil left ${Math.ceil(state.oil)}%`,
      "",
      `▶ Enter: ${levelByIndex(state.levelIndex + 1).name}`,
    ]);
  } else if (state.screen === "gameOver") {
    drawBanner(ctx, "🕯 The lantern went out", [
      `${state.level.name} swallowed the light at ${formatRunTime(state.elapsedSeconds)}.`,
      `Steps ${state.player.steps} · Map ${state.map.exploredPercent}% explored · Score ${state.score}`,
      "",
      "▶ Press Enter or R to relight and retry",
    ], "#fca5a5");
  } else if (state.screen === "victory") {
    const totalStars = state.stars.reduce((sum, value) => sum + (value || 0), 0);
    drawBanner(ctx, "🌅 Dawn Over Embermere", [
      "All eight hedges mapped. The keeper can rest.",
      `Total time ${formatRunTime(state.totalSeconds)} · Total steps ${state.totalSteps}`,
      `Total score ${state.totalScore} · Stars ${totalStars}/24`,
      "",
      "▶ Press Enter to walk the gardens again",
    ]);
  }
}

// A solver proves every level winnable (keys before gates) and Wren is walked
// to the first exit through the real step code. Used by ?autotest=1 captures.
function runAutotest() {
  const results = [];
  for (let index = 0; index < LEVELS.length; index += 1) {
    const level = levelByIndex(index);
    const maze = generateMaze(level);
    const startState = {
      cell: maze.start, keys: new Set(), gates: new Set(),
    };
    const seen = new Set([`${cellKey(maze.start.x, maze.start.y)}|0|0`]);
    const queue = [startState];
    let solved = false;
    while (queue.length > 0 && !solved) {
      const current = queue.shift();
      if (current.cell.x === maze.exit.x && current.cell.y === maze.exit.y) {
        solved = true;
        break;
      }
      for (const next of openNeighbours(maze, current.cell.x, current.cell.y)) {
        const keys = new Set(current.keys);
        const gates = new Set(current.gates);
        const keyIndex = maze.keys.findIndex((k) => k.x === next.x && k.y === next.y);
        if (keyIndex >= 0) keys.add(keyIndex);
        const gateIndex = maze.gates.findIndex((g) => g.x === next.x && g.y === next.y);
        if (gateIndex >= 0 && !gates.has(gateIndex)) {
          if (keys.size <= gates.size) continue;
          gates.add(gateIndex);
        }
        const id = `${cellKey(next.x, next.y)}|${[...keys].sort().join("")}|${[...gates].sort().join("")}`;
        if (seen.has(id)) continue;
        seen.add(id);
        queue.push({ cell: { x: next.x, y: next.y }, keys, gates });
      }
    }
    results.push(`${level.name.split("·")[0].trim()}:${solved ? "solvable" : "UNSOLVABLE"}`);
  }
  startLevel(0);
  state.screen = "playing";
  const path = findPath(state.maze, state.maze.start, state.maze.exit);
  let clock = 0;
  for (let i = 1; i < path.length; i += 1) {
    const dx = path[i].x - state.player.cell.x;
    const dy = path[i].y - state.player.cell.y;
    attemptStep(dx, dy, clock);
    for (let tick = 0; tick < 40 && state.player.moveT < 1; tick += 1) {
      clock += 0.05;
      if (advancePlayerMotion(state.player, state.maze, 0.05, clock)) onArriveAtCell(clock);
    }
  }
  const verdict = results.every((r) => r.endsWith("solvable"))
    && state.screen === "levelComplete"
    ? "AUTOTEST PASS" : "AUTOTEST FAIL";
  const report = `${verdict} ${results.join(" ")} walked-to-exit=${state.screen} steps=${state.player.steps}`;
  statusLine.textContent = report;
  document.title = report;
  return report;
}

const params = new URLSearchParams(window.location.search);
startLevel(0);
if (params.get("autotest") === "1") {
  runAutotest();
} else if (params.has("shot")) {
  stageScreenshotScene(state, params.get("shot"), startLevel);
  state.screen = params.get("shot") === "finish" ? "victory" : "playing";
  drawFrame(state.frozenTime);
} else {
  state.screen = "title";
  let lastTimestamp = performance.now();
  const frame = (timestamp) => {
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;
    updateGame(dt, timestamp / 1000);
    drawFrame(timestamp / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
canvas.focus();
