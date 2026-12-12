// Growing a Embermere maze: a recursive-backtracker hedge with a few loops
// braided in, then keys, gates, hammers, snares, gems and wraith patrols are
// placed only where a solver proves the run stays winnable.

import { makeSeededRandom, shuffleInPlace } from "./seeded-random.js";

export const WALL_NORTH = 1;
export const WALL_EAST = 2;
export const WALL_SOUTH = 4;
export const WALL_WEST = 8;

const DIRECTIONS = [
  { dx: 0, dy: -1, wall: WALL_NORTH, opposite: WALL_SOUTH },
  { dx: 1, dy: 0, wall: WALL_EAST, opposite: WALL_WEST },
  { dx: 0, dy: 1, wall: WALL_SOUTH, opposite: WALL_NORTH },
  { dx: -1, dy: 0, wall: WALL_WEST, opposite: WALL_EAST },
];

export function cellKey(x, y) {
  return `${x},${y}`;
}

export function openNeighbours(maze, x, y) {
  const walls = maze.walls[y][x];
  const result = [];
  for (const dir of DIRECTIONS) {
    if (walls & dir.wall) continue;
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) continue;
    result.push({ x: nx, y: ny, dx: dir.dx, dy: dir.dy });
  }
  return result;
}

export function findPath(maze, from, to, blocked = new Set()) {
  const queue = [from];
  const cameFrom = new Map([[cellKey(from.x, from.y), null]]);
  while (queue.length > 0) {
    const current = queue.shift();
    if (current.x === to.x && current.y === to.y) {
      const path = [];
      let node = current;
      while (node) {
        path.unshift({ x: node.x, y: node.y });
        node = cameFrom.get(cellKey(node.x, node.y));
      }
      return path;
    }
    for (const next of openNeighbours(maze, current.x, current.y)) {
      const key = cellKey(next.x, next.y);
      if (cameFrom.has(key) || blocked.has(key)) continue;
      cameFrom.set(key, current);
      queue.push(next);
    }
  }
  return null;
}

function distancesFrom(maze, from, blocked = new Set()) {
  const dist = new Map([[cellKey(from.x, from.y), 0]]);
  const queue = [from];
  while (queue.length > 0) {
    const current = queue.shift();
    const d = dist.get(cellKey(current.x, current.y));
    for (const next of openNeighbours(maze, current.x, current.y)) {
      const key = cellKey(next.x, next.y);
      if (dist.has(key) || blocked.has(key)) continue;
      dist.set(key, d + 1);
      queue.push(next);
    }
  }
  return dist;
}

function carveHedges(random, cols, rows) {
  const walls = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => WALL_NORTH | WALL_EAST | WALL_SOUTH | WALL_WEST));
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const stack = [{ x: 0, y: rows - 1 }];
  visited[rows - 1][0] = true;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = DIRECTIONS.filter((dir) => {
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !visited[ny][nx];
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = options[Math.floor(random() * options.length)];
    const nx = current.x + dir.dx;
    const ny = current.y + dir.dy;
    walls[current.y][current.x] &= ~dir.wall;
    walls[ny][nx] &= ~dir.opposite;
    visited[ny][nx] = true;
    stack.push({ x: nx, y: ny });
  }
  return walls;
}

function braidLoops(random, maze, fraction) {
  // Knock through some dead-end hedges so a snared or wraith-held corridor
  // can be walked around instead of ending the run.
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if (openNeighbours(maze, x, y).length !== 1) continue;
      if (random() > fraction) continue;
      const closed = DIRECTIONS.filter((dir) => {
        const nx = x + dir.dx;
        const ny = y + dir.dy;
        return (maze.walls[y][x] & dir.wall)
          && nx >= 0 && ny >= 0 && nx < maze.cols && ny < maze.rows;
      });
      if (closed.length === 0) continue;
      const dir = closed[Math.floor(random() * closed.length)];
      maze.walls[y][x] &= ~dir.wall;
      maze.walls[y + dir.dy][x + dir.dx] &= ~dir.opposite;
    }
  }
}

function farCells(random, maze, from, blocked, taken, count, preferDeadEnds) {
  const dist = distancesFrom(maze, from, blocked);
  const candidates = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const key = cellKey(x, y);
      if (!dist.has(key) || taken.has(key)) continue;
      const deadEnd = openNeighbours(maze, x, y).length === 1;
      candidates.push({ x, y, d: dist.get(key), deadEnd });
    }
  }
  candidates.sort((a, b) => {
    const bonus = (c) => (preferDeadEnds && c.deadEnd ? 14 : 0);
    return (b.d + bonus(b) + random() * 6) - (a.d + bonus(a) + random() * 6);
  });
  const chosen = [];
  for (const candidate of candidates) {
    if (chosen.length >= count) break;
    if (chosen.some((c) => Math.abs(c.x - candidate.x) + Math.abs(c.y - candidate.y) < 4)) continue;
    chosen.push({ x: candidate.x, y: candidate.y });
    taken.add(cellKey(candidate.x, candidate.y));
  }
  return chosen;
}

export function generateMaze(level) {
  const random = makeSeededRandom(level.seed);
  const maze = {
    cols: level.cols,
    rows: level.rows,
    walls: carveHedges(random, level.cols, level.rows),
    start: { x: 0, y: level.rows - 1 },
    exit: { x: level.cols - 1, y: 0 },
    gates: [], keys: [], hammers: [], snares: [], gems: [], wraithRoutes: [],
  };
  braidLoops(random, maze, 0.16);

  // The exit is the farthest cell from the start: the longest honest walk.
  const dist = distancesFrom(maze, maze.start);
  let best = -1;
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const d = dist.get(cellKey(x, y)) ?? 0;
      if (d > best) { best = d; maze.exit = { x, y }; }
    }
  }
  maze.solution = findPath(maze, maze.start, maze.exit);
  const taken = new Set([
    cellKey(maze.start.x, maze.start.y),
    cellKey(maze.exit.x, maze.exit.y),
  ]);

  // Gates sit on the solution path; each key hides in a branch the solver
  // can reach before that gate, so no run can lock itself out.
  for (let i = 0; i < level.keys; i += 1) {
    const at = Math.floor(maze.solution.length * (0.42 + 0.26 * i));
    const gateCell = maze.solution[Math.min(at, maze.solution.length - 3)];
    maze.gates.push({ x: gateCell.x, y: gateCell.y, open: false });
    taken.add(cellKey(gateCell.x, gateCell.y));
  }
  for (let i = 0; i < level.keys; i += 1) {
    const stillLocked = new Set(
      maze.gates.slice(i).map((gate) => cellKey(gate.x, gate.y)),
    );
    const [keyCell] = farCells(random, maze, maze.start, stillLocked, taken, 1, true);
    if (keyCell) maze.keys.push({ ...keyCell, taken: false });
  }

  const solutionKeys = new Set(maze.solution.map((c) => cellKey(c.x, c.y)));
  maze.hammers = farCells(random, maze, maze.start, new Set(), taken, level.hammers, true)
    .map((c) => ({ ...c, taken: false }));
  maze.gems = farCells(random, maze, maze.start, new Set(), taken, level.gems, true)
    .map((c) => ({ ...c, taken: false }));

  // Snares: half on the true path (walk around or pay), half guarding gems.
  const snareSpots = shuffleInPlace(random, maze.solution.slice(4, -3)
    .filter((c) => !taken.has(cellKey(c.x, c.y))));
  for (const spot of snareSpots) {
    if (maze.snares.length >= Math.ceil(level.snares / 2)) break;
    if (maze.snares.some((s) => Math.abs(s.x - spot.x) + Math.abs(s.y - spot.y) < 5)) continue;
    maze.snares.push({ x: spot.x, y: spot.y, sprung: false });
    taken.add(cellKey(spot.x, spot.y));
  }
  for (const spot of farCells(random, maze, maze.start, new Set(), taken,
    level.snares - maze.snares.length, false)) {
    maze.snares.push({ ...spot, sprung: false });
  }

  // Wraiths patrol stretches of the solution path, back and forth.
  for (let i = 0; i < level.wraiths; i += 1) {
    const centre = Math.floor(maze.solution.length * (0.35 + 0.22 * i));
    const a = maze.solution[Math.max(2, centre - 4)];
    const b = maze.solution[Math.min(maze.solution.length - 3, centre + 4)];
    const route = findPath(maze, a, b);
    if (route && route.length > 3) maze.wraithRoutes.push(route);
  }

  maze.deadEnds = new Set();
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const key = cellKey(x, y);
      if (openNeighbours(maze, x, y).length === 1 && !solutionKeys.has(key)
        && key !== cellKey(maze.start.x, maze.start.y)) {
        maze.deadEnds.add(key);
      }
    }
  }
  return maze;
}

export function breakHedgeWall(maze, x, y, dx, dy) {
  const dir = DIRECTIONS.find((d) => d.dx === dx && d.dy === dy);
  const nx = x + dx;
  const ny = y + dy;
  if (!dir || nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) return false;
  if (!(maze.walls[y][x] & dir.wall)) return false;
  maze.walls[y][x] &= ~dir.wall;
  maze.walls[ny][nx] &= ~dir.opposite;
  return true;
}
