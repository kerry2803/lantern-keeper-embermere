// Drawing Embermere: moonlit stone paths, deep-green hedges you can read at
// a glance, a golden exit door that never hides, and Wren's warm lantern pool.

import { cellKey } from "./maze-generator.js";
import { roundRect } from "./fog-of-war-map.js";

export const MAZE_VIEW = { x: 22, y: 22, width: 886, height: 756 };
export const SIDEBAR = { x: 926, y: 22, width: 332, height: 756 };

export function mazeGeometry(maze) {
  const cell = Math.min(MAZE_VIEW.width / maze.cols, MAZE_VIEW.height / maze.rows);
  return {
    cell,
    originX: MAZE_VIEW.x + (MAZE_VIEW.width - cell * maze.cols) / 2,
    originY: MAZE_VIEW.y + (MAZE_VIEW.height - cell * maze.rows) / 2,
  };
}

function leafHash(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return ((h * 1274126177) >>> 0) / 4294967296;
}

export function drawMazeScene(ctx, state, nowSeconds) {
  const { maze, player, map } = state;
  const geo = mazeGeometry(maze);
  ctx.save();
  ctx.fillStyle = "#0b2231";
  roundRect(ctx, MAZE_VIEW.x - 6, MAZE_VIEW.y - 6, MAZE_VIEW.width + 12, MAZE_VIEW.height + 12, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(240,199,110,.4)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.rect(geo.originX, geo.originY, geo.cell * maze.cols, geo.cell * maze.rows);
  ctx.clip();
  drawStonePaths(ctx, maze, geo);
  drawHedges(ctx, maze, geo);
  drawExitDoor(ctx, maze, geo, nowSeconds);
  drawStartMarker(ctx, maze, geo);
  drawMazeItems(ctx, maze, geo, nowSeconds);
  drawFogVeil(ctx, state, geo);
  drawExitLabel(ctx, maze, geo);
  drawWraiths(ctx, state, geo, nowSeconds);
  drawLanternKeeper(ctx, state, geo, nowSeconds);
  drawFloaters(ctx, state, geo);
  ctx.restore();
  return geo;
}

function drawStonePaths(ctx, maze, geo) {
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const px = geo.originX + x * geo.cell;
      const py = geo.originY + y * geo.cell;
      ctx.fillStyle = (x + y) % 2 === 0 ? "#d9c493" : "#cdb37f";
      ctx.fillRect(px, py, geo.cell + 1, geo.cell + 1);
      ctx.fillStyle = "rgba(120,90,40,.18)";
      const speck = leafHash(x, y, 7);
      ctx.beginPath();
      ctx.arc(px + geo.cell * (0.25 + speck * 0.5), py + geo.cell * (0.3 + speck * 0.4),
        Math.max(1.2, geo.cell * 0.045), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHedges(ctx, maze, geo) {
  const thickness = Math.max(5, geo.cell * 0.34);
  ctx.lineCap = "round";
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const walls = maze.walls[y][x];
      const px = geo.originX + x * geo.cell;
      const py = geo.originY + y * geo.cell;
      const segments = [];
      if (walls & 1) segments.push([px, py, px + geo.cell, py]);
      if (walls & 2) segments.push([px + geo.cell, py, px + geo.cell, py + geo.cell]);
      if (walls & 4) segments.push([px, py + geo.cell, px + geo.cell, py + geo.cell]);
      if (walls & 8) segments.push([px, py, px, py + geo.cell]);
      for (const [x1, y1, x2, y2] of segments) {
        ctx.strokeStyle = "#14532d";
        ctx.lineWidth = thickness;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = "#1e7a3c";
        ctx.lineWidth = thickness * 0.62;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        // Deterministic leaf sparkle so hedges feel grown, not ruled.
        for (let i = 0; i < 3; i += 1) {
          const t = leafHash(x + i * 31, y + i * 17, x1 + y1);
          ctx.fillStyle = t > 0.6 ? "#3fae5a" : "#2c8a46";
          ctx.beginPath();
          ctx.arc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t,
            Math.max(1.6, thickness * 0.16), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}

function cellCentre(geo, cell) {
  return {
    x: geo.originX + (cell.x + 0.5) * geo.cell,
    y: geo.originY + (cell.y + 0.5) * geo.cell,
  };
}

function drawExitDoor(ctx, maze, geo, nowSeconds) {
  const { x, y } = cellCentre(geo, maze.exit);
  const pulse = 0.75 + Math.sin(nowSeconds * 2.4) * 0.25;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, geo.cell * 1.9);
  glow.addColorStop(0, `rgba(255,214,90,${0.75 * pulse})`);
  glow.addColorStop(1, "rgba(255,214,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - geo.cell * 2, y - geo.cell * 2, geo.cell * 4, geo.cell * 4);
  const w = geo.cell * 0.72;
  const h = geo.cell * 0.92;
  ctx.fillStyle = "#8a5a12";
  roundRect(ctx, x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, 8);
  ctx.fill();
  ctx.fillStyle = "#f5b921";
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 7);
  ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.fillRect(x - 2, y - h / 2 + 4, 4, h - 8);
  ctx.fillStyle = "#5c3a06";
  ctx.beginPath(); ctx.arc(x + w * 0.28, y, Math.max(2.4, geo.cell * 0.07), 0, Math.PI * 2); ctx.fill();
}

function drawExitLabel(ctx, maze, geo) {
  const { x, y } = cellCentre(geo, maze.exit);
  const labelY = Math.max(geo.originY + geo.cell * 0.34, y - geo.cell * 0.82);
  ctx.font = `bold ${Math.max(14, geo.cell * 0.46)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(60,36,4,.92)";
  ctx.strokeText("★ EXIT", x, labelY);
  ctx.fillStyle = "#ffe27a";
  ctx.fillText("★ EXIT", x, labelY);
}

function drawStartMarker(ctx, maze, geo) {
  const { x, y } = cellCentre(geo, maze.start);
  ctx.fillStyle = "rgba(140,47,18,.9)";
  ctx.font = `bold ${Math.max(11, geo.cell * 0.36)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(255,244,214,.9)";
  ctx.strokeText("⌂ START", x, y - geo.cell * 0.36);
  ctx.fillText("⌂ START", x, y - geo.cell * 0.36);
}

function drawMazeItems(ctx, maze, geo, nowSeconds) {
  for (const gem of maze.gems) {
    if (gem.taken) continue;
    const { x, y } = cellCentre(geo, gem);
    const r = geo.cell * 0.2;
    ctx.fillStyle = "#0e7c86";
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.8, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.8, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#bff3f7";
    ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.3, r * 0.22, 0, Math.PI * 2); ctx.fill();
  }
  for (const snare of maze.snares) {
    const { x, y } = cellCentre(geo, snare);
    ctx.strokeStyle = snare.sprung ? "rgba(90,60,120,.45)" : "#6d28a8";
    ctx.lineWidth = Math.max(2, geo.cell * 0.08);
    ctx.beginPath();
    for (let t = 0; t <= Math.PI * 4; t += 0.35) {
      const r = geo.cell * 0.05 + t * geo.cell * 0.028;
      const px = x + Math.cos(t + nowSeconds) * r;
      const py = y + Math.sin(t + nowSeconds) * r;
      if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    if (!snare.sprung) {
      ctx.fillStyle = "#4c1d95";
      ctx.font = `bold ${Math.max(10, geo.cell * 0.3)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.fillText("−5s", x, y - geo.cell * 0.36);
    }
  }
  for (const key of maze.keys) {
    if (key.taken) continue;
    drawBrassKey(ctx, cellCentre(geo, key), geo.cell, nowSeconds);
  }
  for (const hammer of maze.hammers) {
    if (hammer.taken) continue;
    const { x, y } = cellCentre(geo, hammer);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.6);
    ctx.fillStyle = "#7c4a21";
    ctx.fillRect(-geo.cell * 0.06, -geo.cell * 0.05, geo.cell * 0.12, geo.cell * 0.46);
    ctx.fillStyle = "#475569";
    roundRect(ctx, -geo.cell * 0.3, -geo.cell * 0.32, geo.cell * 0.6, geo.cell * 0.28, 4);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#334155";
    ctx.font = `bold ${Math.max(10, geo.cell * 0.3)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.fillText("HAMMER", x, y + geo.cell * 0.44);
  }
  for (const gate of maze.gates) {
    if (gate.open) continue;
    const px = geo.originX + gate.x * geo.cell;
    const py = geo.originY + gate.y * geo.cell;
    ctx.fillStyle = "rgba(30,41,59,.88)";
    ctx.fillRect(px + 3, py + 3, geo.cell - 6, geo.cell - 6);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = Math.max(2, geo.cell * 0.07);
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(px + (geo.cell * i) / 4, py + 4);
      ctx.lineTo(px + (geo.cell * i) / 4, py + geo.cell - 4);
      ctx.stroke();
    }
    const { x, y } = cellCentre(geo, gate);
    ctx.font = `${Math.max(15, geo.cell * 0.52)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🔒", x, y);
  }
}

export function drawBrassKey(ctx, centre, cell, nowSeconds) {
  const bob = Math.sin(nowSeconds * 3) * cell * 0.05;
  ctx.save();
  ctx.translate(centre.x, centre.y + bob);
  ctx.rotate(0.7);
  ctx.strokeStyle = "#b45309";
  ctx.lineWidth = Math.max(3, cell * 0.11);
  ctx.beginPath(); ctx.arc(-cell * 0.16, 0, cell * 0.17, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(cell * 0.34, 0);
  ctx.moveTo(cell * 0.24, 0); ctx.lineTo(cell * 0.24, cell * 0.16);
  ctx.moveTo(cell * 0.34, 0); ctx.lineTo(cell * 0.34, cell * 0.2);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "#92400e";
  ctx.font = `bold ${Math.max(10, cell * 0.3)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillText("KEY", centre.x, centre.y + cell * 0.46);
}

function drawFogVeil(ctx, state, geo) {
  const { maze, map, player, level } = state;
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const distance = Math.hypot(x - player.pixelX, y - player.pixelY);
      const seen = map.seen.has(cellKey(x, y));
      let alpha = 0;
      if (!seen) alpha = 0.58;
      else if (distance > level.lanternRadius) alpha = 0.3;
      else if (distance > level.lanternRadius * 0.72) alpha = 0.14;
      if (alpha <= 0) continue;
      // The exit door's glow always burns through the fog: worth finding.
      if (x === maze.exit.x && y === maze.exit.y) alpha = Math.min(alpha, 0.08);
      ctx.fillStyle = `rgba(7,24,38,${alpha})`;
      ctx.fillRect(geo.originX + x * geo.cell, geo.originY + y * geo.cell,
        geo.cell + 1, geo.cell + 1);
    }
  }
}

function drawWraiths(ctx, state, geo, nowSeconds) {
  for (const wraith of state.wraiths) {
    const x = geo.originX + (wraith.pixelX + 0.5) * geo.cell;
    const y = geo.originY + (wraith.pixelY + 0.5) * geo.cell + Math.sin(nowSeconds * 3.2) * 3;
    const r = geo.cell * 0.36;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, r * 2.2);
    glow.addColorStop(0, "rgba(167,139,250,.55)");
    glow.addColorStop(1, "rgba(167,139,250,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
    ctx.fillStyle = "rgba(76,29,149,.92)";
    ctx.beginPath();
    ctx.arc(x, y - r * 0.25, r * 0.78, Math.PI, 0);
    ctx.lineTo(x + r * 0.78, y + r * 0.85);
    for (let i = 0; i < 4; i += 1) {
      ctx.lineTo(x + r * (0.45 - i * 0.3), y + r * (i % 2 === 0 ? 0.55 : 0.9));
    }
    ctx.lineTo(x - r * 0.78, y + r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ede9fe";
    ctx.beginPath();
    ctx.arc(x - r * 0.28, y - r * 0.3, r * 0.13, 0, Math.PI * 2);
    ctx.arc(x + r * 0.28, y - r * 0.3, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `bold ${Math.max(11, geo.cell * 0.32)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(46,16,101,.92)";
    ctx.strokeText("WRAITH −10s", x, y - r - geo.cell * 0.24);
    ctx.fillStyle = "#ede9fe";
    ctx.fillText("WRAITH −10s", x, y - r - geo.cell * 0.24);
  }
}

function drawLanternKeeper(ctx, state, geo, nowSeconds) {
  const { player } = state;
  const x = geo.originX + (player.pixelX + 0.5) * geo.cell;
  const y = geo.originY + (player.pixelY + 0.5) * geo.cell;
  const flicker = 1 + Math.sin(nowSeconds * 9) * 0.05;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, geo.cell * 2.1 * flicker);
  glow.addColorStop(0, "rgba(255,205,90,.62)");
  glow.addColorStop(0.55, "rgba(255,180,70,.22)");
  glow.addColorStop(1, "rgba(255,180,70,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - geo.cell * 2.2, y - geo.cell * 2.2, geo.cell * 4.4, geo.cell * 4.4);
  const r = geo.cell * 0.34;
  const blink = nowSeconds < player.invulnerableUntil && Math.floor(nowSeconds * 10) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath(); ctx.ellipse(x, y + r * 0.95, r * 0.85, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#9a3412";
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.15);
  ctx.quadraticCurveTo(x + r * 0.95, y - r * 0.2, x + r * 0.8, y + r * 0.95);
  ctx.lineTo(x - r * 0.8, y + r * 0.95);
  ctx.quadraticCurveTo(x - r * 0.95, y - r * 0.2, x, y - r * 1.15);
  ctx.fill();
  ctx.fillStyle = "#f2c894";
  ctx.beginPath(); ctx.arc(x, y - r * 0.45, r * 0.46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7c2d12";
  ctx.beginPath(); ctx.arc(x, y - r * 0.72, r * 0.5, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#1f2937";
  ctx.beginPath();
  ctx.arc(x - r * 0.17, y - r * 0.45, r * 0.07, 0, Math.PI * 2);
  ctx.arc(x + r * 0.17, y - r * 0.45, r * 0.07, 0, Math.PI * 2);
  ctx.fill();
  // The lantern itself, held toward the facing direction.
  const lx = x + player.facing.dx * r * 1.05;
  const ly = y + player.facing.dy * r * 0.7 + r * 0.25;
  ctx.strokeStyle = "#713f12";
  ctx.lineWidth = Math.max(2, geo.cell * 0.06);
  ctx.beginPath(); ctx.moveTo(x, y + r * 0.2); ctx.lineTo(lx, ly - r * 0.35); ctx.stroke();
  ctx.fillStyle = "#fbbf24";
  roundRect(ctx, lx - r * 0.3, ly - r * 0.35, r * 0.6, r * 0.72, 4);
  ctx.fill();
  ctx.strokeStyle = "#713f12";
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "#fff7d6";
  ctx.font = `bold ${Math.max(11, geo.cell * 0.32)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(60,30,4,.85)";
  ctx.strokeText("WREN", x, y - r * 1.45);
  ctx.fillText("WREN", x, y - r * 1.45);
}

function drawFloaters(ctx, state, geo) {
  ctx.textAlign = "center";
  for (const floater of state.floaters) {
    const x = geo.originX + (floater.x + 0.5) * geo.cell;
    const y = geo.originY + (floater.y + 0.5) * geo.cell - floater.rise * 44;
    ctx.globalAlpha = Math.max(0, 1 - floater.rise);
    ctx.font = `bold ${Math.max(15, geo.cell * 0.5)}px Georgia, serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(20,16,8,.9)";
    ctx.strokeText(floater.text, x, y);
    ctx.fillStyle = floater.colour;
    ctx.fillText(floater.text, x, y);
    ctx.globalAlpha = 1;
  }
}

export function drawBanner(ctx, title, lines, accent = "#f0c76e") {
  ctx.save();
  ctx.fillStyle = "rgba(5,17,26,.72)";
  ctx.fillRect(0, 0, 1280, 800);
  const box = { x: 290, y: 196, width: 700, height: 120 + lines.length * 44 };
  ctx.fillStyle = "#102a3a";
  roundRect(ctx, box.x, box.y, box.width, box.height, 18);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = accent;
  ctx.font = "bold 46px Georgia, serif";
  ctx.fillText(title, 640, box.y + 66);
  ctx.fillStyle = "#f7ead0";
  ctx.font = "25px Georgia, serif";
  lines.forEach((line, index) => {
    ctx.fillText(line, 640, box.y + 122 + index * 44);
  });
  ctx.restore();
}
