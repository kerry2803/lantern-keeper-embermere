// The run, counted: a big tabular timer, steps, score, lantern oil, keys and
// hammers in hand, the filling parchment map, and the level's stated reason.

import { SIDEBAR } from "./maze-renderer.js";
import { drawParchmentMap, roundRect } from "./fog-of-war-map.js";

export function formatRunTime(totalSeconds) {
  const clamped = Math.max(0, totalSeconds);
  const minutes = Math.floor(clamped / 60);
  const seconds = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped % 1) * 10);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenths}`;
}

export function drawSidebarHud(ctx, state) {
  const { level, player, map } = state;
  ctx.save();
  ctx.fillStyle = "#0e2a3a";
  roundRect(ctx, SIDEBAR.x, SIDEBAR.y, SIDEBAR.width, SIDEBAR.height, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(240,199,110,.45)";
  ctx.lineWidth = 2;
  ctx.stroke();
  const left = SIDEBAR.x + 20;
  const width = SIDEBAR.width - 40;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = "#f0c76e";
  ctx.font = "bold 21px Georgia, serif";
  ctx.fillText("🏮 THE LANTERN KEEPER", left, SIDEBAR.y + 38);
  ctx.fillStyle = "#cfe3d8";
  ctx.font = "italic 17px Georgia, serif";
  ctx.fillText("of Embermere · Episode One", left, SIDEBAR.y + 62);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 23px Georgia, serif";
  wrapText(ctx, level.name, left, SIDEBAR.y + 98, width, 27);
  ctx.fillStyle = "#ffd98a";
  ctx.font = "italic 18px Georgia, serif";
  wrapText(ctx, level.reason, left, SIDEBAR.y + 150, width, 23);

  // Timer first and largest: the run is timed, and it must read at a glance.
  ctx.fillStyle = "#9fd8c9";
  ctx.font = "bold 16px Georgia, serif";
  ctx.fillText("⏱ RUN TIME", left, SIDEBAR.y + 212);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 52px 'Courier New', monospace";
  ctx.fillText(formatRunTime(state.elapsedSeconds), left, SIDEBAR.y + 262);
  ctx.fillStyle = "#cfe3d8";
  ctx.font = "17px Georgia, serif";
  ctx.fillText(`Par ${formatRunTime(level.parSeconds)} · penalties +${state.penaltySeconds}s`,
    left, SIDEBAR.y + 288);

  drawStatRow(ctx, left, SIDEBAR.y + 326, width, [
    ["👣 STEPS", String(player.steps)],
    ["◆ SCORE", String(state.score)],
    ["✦ GEMS", `${state.gemsCollected}/${state.maze.gems.length}`],
  ]);

  // Lantern oil is the run's life: wrong turns and wraiths burn it faster.
  ctx.fillStyle = "#9fd8c9";
  ctx.font = "bold 16px Georgia, serif";
  ctx.fillText("🏮 LANTERN OIL", left, SIDEBAR.y + 392);
  ctx.fillStyle = "rgba(255,255,255,.16)";
  roundRect(ctx, left, SIDEBAR.y + 402, width, 20, 10);
  ctx.fill();
  const oilFraction = Math.max(0, Math.min(1, state.oil / 100));
  ctx.fillStyle = oilFraction > 0.32 ? "#f5b921" : "#ef4444";
  if (oilFraction > 0.01) {
    roundRect(ctx, left, SIDEBAR.y + 402, width * oilFraction, 20, 10);
    ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 16px 'Courier New', monospace";
  ctx.fillText(`${Math.ceil(state.oil)}%`, left + width - 44, SIDEBAR.y + 418);

  drawStatRow(ctx, left, SIDEBAR.y + 452, width, [
    ["🗝 KEYS", String(player.keysHeld)],
    ["🔨 HAMMERS", String(player.hammersHeld)],
    ["↩ WRONG", String(state.wrongTurns)],
  ]);

  ctx.fillStyle = "#9fd8c9";
  ctx.font = "bold 16px Georgia, serif";
  ctx.fillText(`🗺 MAP — fills as you walk · ${map.exploredPercent}% explored`,
    left, SIDEBAR.y + 522);
  drawParchmentMap(ctx, state.maze, map, player,
    { x: left, y: SIDEBAR.y + 532, width, height: 148 });

  ctx.fillStyle = "#f7ead0";
  ctx.font = "16px Georgia, serif";
  wrapText(ctx, state.message, left, SIDEBAR.y + 700, width, 20);
  ctx.fillStyle = "#a8c3b8";
  ctx.font = "15px Georgia, serif";
  ctx.fillText("WASD / arrows / click · Space = hammer", left, SIDEBAR.y + 744);
  ctx.restore();
}

function drawStatRow(ctx, left, y, width, stats) {
  const column = width / stats.length;
  stats.forEach(([label, value], index) => {
    const x = left + index * column;
    ctx.fillStyle = "#9fd8c9";
    ctx.font = "bold 14px Georgia, serif";
    ctx.fillText(label, x, y);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 30px 'Courier New', monospace";
    ctx.fillText(value, x, y + 34);
  });
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(" ");
  let line = "";
  let cursorY = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cursorY);
      line = word;
      cursorY += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, x, cursorY);
  return cursorY;
}
