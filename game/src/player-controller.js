// Wren the lantern keeper: smooth cell-to-cell movement that answers at once,
// counts every step, and remembers the last junction for wraith knock-backs.

import { cellKey, openNeighbours } from "./maze-generator.js";

export function createPlayer(start) {
  return {
    cell: { ...start },
    pixelX: start.x, pixelY: start.y,
    fromX: start.x, fromY: start.y,
    moveT: 1, facing: { dx: 1, dy: 0 },
    steps: 0, keysHeld: 0, hammersHeld: 0,
    lastJunction: { ...start },
    slowUntil: 0, invulnerableUntil: 0,
    clickPath: [],
  };
}

export function isGateBlocking(maze, x, y) {
  return maze.gates.some((gate) => !gate.open && gate.x === x && gate.y === y);
}

export function tryStepPlayer(player, maze, dx, dy, nowSeconds) {
  if (player.moveT < 1) return "moving";
  player.facing = { dx, dy };
  const next = openNeighbours(maze, player.cell.x, player.cell.y)
    .find((n) => n.dx === dx && n.dy === dy);
  if (!next) return "hedge";
  if (isGateBlocking(maze, next.x, next.y)) {
    if (player.keysHeld <= 0) return "locked";
    player.keysHeld -= 1;
    const gate = maze.gates.find((g) => g.x === next.x && g.y === next.y);
    gate.open = true;
    beginStep(player, next);
    return "unlocked";
  }
  beginStep(player, next);
  return "stepped";
}

function beginStep(player, next) {
  player.fromX = player.cell.x;
  player.fromY = player.cell.y;
  player.cell = { x: next.x, y: next.y };
  player.moveT = 0;
  player.steps += 1;
}

export function advancePlayerMotion(player, maze, dtSeconds, nowSeconds) {
  if (player.moveT >= 1) {
    player.pixelX = player.cell.x;
    player.pixelY = player.cell.y;
    return false;
  }
  const slowed = nowSeconds < player.slowUntil;
  const cellsPerSecond = slowed ? 3.2 : 6.4;
  player.moveT = Math.min(1, player.moveT + dtSeconds * cellsPerSecond);
  const eased = 1 - Math.pow(1 - player.moveT, 2);
  player.pixelX = player.fromX + (player.cell.x - player.fromX) * eased;
  player.pixelY = player.fromY + (player.cell.y - player.fromY) * eased;
  if (player.moveT >= 1) {
    if (openNeighbours(maze, player.cell.x, player.cell.y).length >= 3) {
      player.lastJunction = { ...player.cell };
    }
    return true;
  }
  return false;
}

export function knockPlayerBackToJunction(player) {
  player.cell = { ...player.lastJunction };
  player.pixelX = player.cell.x;
  player.pixelY = player.cell.y;
  player.fromX = player.cell.x;
  player.fromY = player.cell.y;
  player.moveT = 1;
  player.clickPath = [];
}

export function playerCellKey(player) {
  return cellKey(player.cell.x, player.cell.y);
}
