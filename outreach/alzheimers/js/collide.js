/* Two molecules that meet, as two billiard balls. Nothing else but a wall ever turns a molecule (crowd.js, cloud.js).
   (dx, dy): from the first to the second; (vx, vy): the velocity of the first less that of the second. Returns
   how fast they come together, in parts of (dx, dy), or 0 if they do not. Of the same mass, the first one loses
   that much and the second one wins it; against a wall, or something very heavy, the first one loses it twice. */
export function hit(dx, dy, vx, vy) {
  const closing = vx * dx + vy * dy;
  return closing > 0 ? closing / (dx * dx + dy * dy || 1) : 0;
}
