/* The line that a thread follows: a list of points [x, y], in cells. */

/* A smooth line through some points, straight at both ends along the directions t0 and t1 (each [x, y]):
   the cubic spline, the curve that a thin springy rod takes when it is held at those points. */
export function spline(knots, t0, t1) {
  const n = knots.length - 1;
  // the parameter grows with the distance between the points
  const h = Array.from({ length: n }, (_, i) => Math.max(1e-3, Math.hypot(knots[i + 1][0] - knots[i][0], knots[i + 1][1] - knots[i][1])));
  const tangents = [0, 1].map((axis) => {
    // the slope at every point, from the condition that the curvature does not jump (a tridiagonal system)
    const p = knots.map((k) => k[axis]);
    const above = [0];
    const right = [t0[axis]];
    for (let i = 1; i < n; i += 1) {
      const a = 1 / h[i - 1];
      const c = 1 / h[i];
      const b = 2 * (a + c);
      const d = 3 * ((p[i] - p[i - 1]) * a * a + (p[i + 1] - p[i]) * c * c);
      const m = b - a * above[i - 1];
      above[i] = c / m;
      right[i] = (d - a * right[i - 1]) / m;
    }
    const slopes = new Array(n + 1);
    slopes[n] = t1[axis];
    for (let i = n - 1; i >= 0; i -= 1) slopes[i] = right[i] - above[i] * slopes[i + 1];
    slopes[0] = t0[axis];
    return slopes;
  });
  const points = [];
  for (let i = 0; i < n; i += 1) {
    const pieces = Math.max(2, Math.ceil(h[i] / 2));
    for (let q = i ? 1 : 0; q <= pieces; q += 1) {
      const u = q / pieces;
      points.push([0, 1].map((axis) => {
        const [a, b] = [knots[i][axis], knots[i + 1][axis]];
        const [ta, tb] = [tangents[axis][i] * h[i], tangents[axis][i + 1] * h[i]];
        return a * (1 + 2 * u) * (1 - u) ** 2 + b * u * u * (3 - 2 * u) + ta * u * (1 - u) ** 2 - tb * u * u * (1 - u);
      }));
    }
  }
  return points;
}

/* An arc of a circle around (cx, cy), from angle a0 to a1 (radians; 0 to the right, π/2 downwards). */
export function arc(cx, cy, r, a0, a1) {
  const pieces = Math.max(8, Math.ceil((r * Math.abs(a1 - a0)) / 2));
  return Array.from({ length: pieces + 1 }, (_, n) => {
    const a = a0 + ((a1 - a0) * n) / pieces;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

/* The same line with its points every step cells. */
export function evenly(points, step = 2) {
  const out = [points[0]];
  let left = step;
  for (let n = 1; n < points.length; n += 1) {
    let [x, y] = points[n - 1];
    const [x1, y1] = points[n];
    let d = Math.hypot(x1 - x, y1 - y);
    while (d >= left) {
      x += ((x1 - x) * left) / d;
      y += ((y1 - y) * left) / d;
      out.push([x, y]);
      d = Math.hypot(x1 - x, y1 - y);
      left = step;
    }
    left -= d;
  }
  return out;
}

/* A line drawn by hand, without the trembling: every point becomes the average of its neighbours, a few
   times; the two ends stay. */
export function smooth(points, times = 40) {
  let p = points;
  for (let n = 0; n < times; n += 1) {
    p = p.map((q, i) => (i === 0 || i === p.length - 1 ? q
      : [0, 1].map((a) => 0.25 * p[i - 1][a] + 0.5 * q[a] + 0.25 * p[i + 1][a])));
  }
  return p;
}

/* The lengths along the line up to each point. */
export function lengths(points) {
  const s = [0];
  for (let n = 1; n < points.length; n += 1) s.push(s[n - 1] + Math.hypot(points[n][0] - points[n - 1][0], points[n][1] - points[n - 1][1]));
  return s;
}

/* The place at a length d along the line: { x, y, tx, ty }, with its direction. */
export function at(points, d) {
  let left = d;
  for (let n = 1; n < points.length; n += 1) {
    const dx = points[n][0] - points[n - 1][0];
    const dy = points[n][1] - points[n - 1][1];
    const piece = Math.hypot(dx, dy);
    if (left <= piece || n === points.length - 1) {
      return { x: points[n - 1][0] + (dx * left) / piece, y: points[n - 1][1] + (dy * left) / piece, tx: dx / piece, ty: dy / piece };
    }
    left -= piece;
  }
  return null;
}

/* The tightest place of a line with even points: the radius of the circle through three points span apart,
   its centre, and the point itself. */
export function tightest(points, span = 5) {
  let best = { r: Infinity };
  for (let n = span; n < points.length - span; n += 1) {
    const [ax, ay] = points[n - span];
    const [bx, by] = points[n];
    const [cx, cy] = points[n + span];
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(d) < 1e-6) continue;
    const [a2, b2, c2] = [ax * ax + ay * ay, bx * bx + by * by, cx * cx + cy * cy];
    const x = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
    const y = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
    const r = Math.hypot(bx - x, by - y);
    if (r < best.r) best = { r, x, y, at: points[n] };
  }
  return best;
}
