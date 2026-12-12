// Fog wraiths drift along fixed patrol routes on the true path. You can hear
// one coming before you see it; touching one costs ten seconds and your place.

export function createWraiths(routes, speedScale = 1) {
  return routes.map((route, index) => ({
    route,
    legIndex: index * 2 % Math.max(1, route.length - 1),
    legT: (index * 0.37) % 1,
    direction: 1,
    speed: 1.55 * speedScale,
    pixelX: route[0].x,
    pixelY: route[0].y,
    cell: { ...route[0] },
  }));
}

export function advanceWraiths(wraiths, dtSeconds) {
  for (const wraith of wraiths) {
    if (wraith.route.length < 2) continue;
    wraith.legT += dtSeconds * wraith.speed;
    while (wraith.legT >= 1) {
      wraith.legT -= 1;
      wraith.legIndex += wraith.direction;
      if (wraith.legIndex >= wraith.route.length - 1) {
        wraith.legIndex = wraith.route.length - 2;
        wraith.direction = -1;
      } else if (wraith.legIndex < 0) {
        wraith.legIndex = 0;
        wraith.direction = 1;
      }
    }
    const from = wraith.route[wraith.direction > 0 ? wraith.legIndex : wraith.legIndex + 1];
    const to = wraith.route[wraith.direction > 0 ? wraith.legIndex + 1 : wraith.legIndex];
    wraith.pixelX = from.x + (to.x - from.x) * wraith.legT;
    wraith.pixelY = from.y + (to.y - from.y) * wraith.legT;
    wraith.cell = wraith.legT < 0.5 ? { ...from } : { ...to };
  }
}

export function wraithCaughtPlayer(wraiths, player) {
  return wraiths.some((wraith) =>
    Math.hypot(wraith.pixelX - player.pixelX, wraith.pixelY - player.pixelY) < 0.42);
}

export function nearestWraithDistance(wraiths, player) {
  if (wraiths.length === 0) return Infinity;
  return Math.min(...wraiths.map((wraith) =>
    Math.hypot(wraith.pixelX - player.pixelX, wraith.pixelY - player.pixelY)));
}
