// The keeper's map: fog hides what the lantern has not touched, and the
// parchment map in the sidebar fills in cell by cell as Wren walks.

import { cellKey } from "./maze-generator.js";

export function createExploredMap(maze) {
  return { seen: new Set(), trail: [], exploredPercent: 0, total: maze.cols * maze.rows };
}

export function revealAroundLantern(map, maze, centreX, centreY, radius) {
  let changed = false;
  const reach = Math.ceil(radius);
  for (let y = Math.floor(centreY) - reach; y <= Math.floor(centreY) + reach; y += 1) {
    for (let x = Math.floor(centreX) - reach; x <= Math.floor(centreX) + reach; x += 1) {
      if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) continue;
      if (Math.hypot(x - centreX, y - centreY) > radius) continue;
      const key = cellKey(x, y);
      if (!map.seen.has(key)) {
        map.seen.add(key);
        changed = true;
      }
    }
  }
  if (changed) map.exploredPercent = Math.round((map.seen.size / map.total) * 100);
  return changed;
}

export function recordTrailStep(map, cell) {
  const last = map.trail[map.trail.length - 1];
  if (!last || last.x !== cell.x || last.y !== cell.y) map.trail.push({ ...cell });
}

export function drawParchmentMap(ctx, maze, map, player, box) {
  const cell = Math.min(box.width / maze.cols, box.height / maze.rows);
  const originX = box.x + (box.width - cell * maze.cols) / 2;
  const originY = box.y + (box.height - cell * maze.rows) / 2;
  ctx.save();
  ctx.fillStyle = "#e8d5a8";
  roundRect(ctx, box.x, box.y, box.width, box.height, 10);
  ctx.fill();
  ctx.strokeStyle = "#8a6b35";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Unexplored parchment stays blank; walked ground inks itself in.
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if (!map.seen.has(cellKey(x, y))) continue;
      ctx.fillStyle = "#c9e4c5";
      ctx.fillRect(originX + x * cell, originY + y * cell, cell, cell);
    }
  }
  ctx.strokeStyle = "rgba(46,94,52,.85)";
  ctx.lineWidth = Math.max(1.4, cell * 0.16);
  ctx.lineCap = "round";
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if (!map.seen.has(cellKey(x, y))) continue;
      const walls = maze.walls[y][x];
      const px = originX + x * cell;
      const py = originY + y * cell;
      ctx.beginPath();
      if (walls & 1) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (walls & 2) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
      if (walls & 4) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (walls & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      ctx.stroke();
    }
  }
  // The walked trail is drawn as a dotted ink line over the filled map.
  ctx.strokeStyle = "#b3541e";
  ctx.lineWidth = Math.max(1.6, cell * 0.2);
  ctx.setLineDash([cell * 0.34, cell * 0.26]);
  ctx.beginPath();
  map.trail.forEach((step, index) => {
    const px = originX + (step.x + 0.5) * cell;
    const py = originY + (step.y + 0.5) * cell;
    if (index === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  drawMapMarker(ctx, originX, originY, cell, maze.exit, "#d9940d", "★");
  drawMapMarker(ctx, originX, originY, cell, player.cell, "#8c2f12", "●");
  ctx.restore();
}

function drawMapMarker(ctx, originX, originY, cell, at, colour, glyph) {
  ctx.fillStyle = colour;
  ctx.font = `bold ${Math.max(11, cell * 0.95)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(glyph, originX + (at.x + 0.5) * cell, originY + (at.y + 0.5) * cell);
}

export function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}
