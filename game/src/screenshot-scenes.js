// Deterministic screenshot scenes (?shot=cover|early|tool|finish): Wren is
// walked along the true path of a seeded maze so every shot is a real render
// of the game's own code, identical on every capture.

import { breakHedgeWall, cellKey } from "./maze-generator.js";
import { recordTrailStep, revealAroundLantern } from "./fog-of-war-map.js";

export function walkAlongSolution(state, fraction) {
  const { maze, player, map, level } = state;
  const steps = Math.max(1, Math.floor(maze.solution.length * fraction));
  for (let i = 0; i < steps; i += 1) {
    const cell = maze.solution[i];
    recordTrailStep(map, cell);
    revealAroundLantern(map, maze, cell.x, cell.y, level.lanternRadius);
    for (const gem of maze.gems) {
      if (!gem.taken && gem.x === cell.x && gem.y === cell.y) {
        gem.taken = true;
        state.gemsCollected += 1;
      }
    }
  }
  const here = maze.solution[steps - 1];
  const next = maze.solution[Math.min(steps, maze.solution.length - 1)];
  player.cell = { ...here };
  player.pixelX = here.x;
  player.pixelY = here.y;
  player.fromX = here.x;
  player.fromY = here.y;
  player.moveT = 1;
  player.facing = {
    dx: Math.sign(next.x - here.x) || 1,
    dy: Math.sign(next.y - here.y),
  };
  player.lastJunction = { ...here };
  revealAroundLantern(map, maze, here.x, here.y, level.lanternRadius);
  return steps;
}

function setRunStats(state, stats) {
  Object.assign(state, stats);
}

function collectStagedGems(state, count) {
  // Wren detoured for gems on the way here; mark them taken so the sidebar
  // count and the maze agree with each other.
  let marked = state.gemsCollected;
  for (const gem of state.maze.gems) {
    if (marked >= count) break;
    if (!gem.taken) {
      gem.taken = true;
      marked += 1;
    }
  }
  state.gemsCollected = marked;
}

export function stageScreenshotScene(state, shot, startLevel) {
  if (shot === "early") {
    startLevel(0);
    const walked = walkAlongSolution(state, 0.38);
    collectStagedGems(state, 2);
    state.player.steps = walked + 9;
    setRunStats(state, {
      elapsedSeconds: 18.2, penaltySeconds: 3, oil: 91, score: 150,
      wrongTurns: 1, message: "Follow the lantern light. The golden ★ door is the way out.",
    });
    state.floaters = [{ x: state.player.cell.x, y: state.player.cell.y - 1, text: "Wrong turn +3s", colour: "#fca5a5", rise: 0.25 }];
  } else if (shot === "tool") {
    startLevel(4);
    const walked = walkAlongSolution(state, 0.46);
    collectStagedGems(state, 5);
    state.player.steps = walked + 27;
    state.player.keysHeld = 1;
    state.player.hammersHeld = 1;
    // Break the hedge Wren faces: the hammer makes a route that was not there.
    const { x, y } = state.player.cell;
    const broke = breakHedgeWall(state.maze, x, y, state.player.facing.dx, state.player.facing.dy)
      || breakHedgeWall(state.maze, x, y, 0, -1)
      || breakHedgeWall(state.maze, x, y, 1, 0);
    setRunStats(state, {
      elapsedSeconds: 64.7, penaltySeconds: 8, oil: 63, score: 520,
      wrongTurns: 2,
      message: broke
        ? "🔨 Hammer swung! Space breaks a hedge and makes your own shortcut."
        : "🔨 Space swings the hedge hammer and opens a shortcut.",
    });
    state.floaters = [{ x, y: y - 1, text: "NEW ROUTE!", colour: "#fde68a", rise: 0.2 }];
  } else if (shot === "finish") {
    startLevel(7);
    const walked = walkAlongSolution(state, 1);
    collectStagedGems(state, 13);
    state.player.steps = walked + 38;
    state.player.keysHeld = 0;
    state.player.hammersHeld = 1;
    setRunStats(state, {
      elapsedSeconds: 141.6, penaltySeconds: 13, oil: 44, score: 1840,
      wrongTurns: 3, screen: "victory",
      message: "Sunrise. Every hedge in Embermere is mapped at last.",
    });
    state.totalScore = 6920;
    state.totalSeconds = 612.4;
    state.totalSteps = 1187;
    state.stars = [3, 3, 2, 3, 2, 2, 2, 3];
  } else {
    // Cover: mid-run in Wraith Hollow — key in hand, wraith on the corridor,
    // map half filled, timer running, golden door burning through the fog.
    startLevel(3);
    const walked = walkAlongSolution(state, 0.56);
    collectStagedGems(state, 4);
    state.player.steps = walked + 31;
    state.player.keysHeld = 1;
    state.player.hammersHeld = 1;
    const ahead = state.maze.solution[Math.min(walked + 5, state.maze.solution.length - 2)];
    if (state.wraiths[0] && ahead) {
      state.wraiths[0].pixelX = ahead.x;
      state.wraiths[0].pixelY = ahead.y;
      state.wraiths[0].cell = { ...ahead };
      revealAroundLantern(state.map, state.maze, ahead.x, ahead.y, 2.2);
    }
    setRunStats(state, {
      elapsedSeconds: 83.4, penaltySeconds: 8, oil: 68, score: 640,
      wrongTurns: 2,
      message: "🗝 Key in hand — but a wraith holds the corridor to the locked gate.",
    });
    state.floaters = [{ x: state.player.cell.x, y: state.player.cell.y - 1, text: "+50 ◆ gem", colour: "#99f6e4", rise: 0.22 }];
  }
  state.frozenTime = 12.34;
  return state;
}

export function exploredCellCount(state) {
  return state.map.seen.size;
}

export function sceneSummary(state) {
  return `${state.level.name} explored=${state.map.exploredPercent}% `
    + `player=${cellKey(state.player.cell.x, state.player.cell.y)}`;
}
