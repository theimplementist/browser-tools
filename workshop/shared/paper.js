/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
// For photos of paper: find the sheet, straighten it, take the shadows out, lift the ink off.
(() => {
  const { canvas, pen, draw, clamp } = Kit;
  const greys = (c) => { const d = pen(c).getImageData(0, 0, c.width, c.height).data; const g = new Float32Array(c.width * c.height); for (let i = 0, a = 0; i < g.length; i++, a += 4) g[i] = d[a] * 0.299 + d[a + 1] * 0.587 + d[a + 2] * 0.114; return g; };
  // How bright the bare paper is around every point: the lightest value in each small square, smoothed out.
  const paperOf = (c) => {
    const cell = Math.max(8, Math.round(Math.max(c.width, c.height) / 60)); const w = Math.ceil(c.width / cell); const h = Math.ceil(c.height / cell); const d = pen(c).getImageData(0, 0, c.width, c.height).data; const top = new Float32Array(w * h * 3); const bins = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      bins.forEach((b) => b.fill(0)); let n = 0;
      for (let j = y * cell; j < Math.min(c.height, (y + 1) * cell); j += 2) for (let i = x * cell; i < Math.min(c.width, (x + 1) * cell); i += 2) { const a = (j * c.width + i) * 4; bins[0][d[a]]++; bins[1][d[a + 1]]++; bins[2][d[a + 2]]++; n++; }
      for (let k = 0; k < 3; k++) { let left = Math.max(1, n * 0.12); let v = 255; while (v > 0 && (left -= bins[k][v]) > 0) v--; top[(y * w + x) * 3 + k] = v; }
    }
    // A square full of ink looks dark. Borrow the brightest neighbour, then blur.
    const pass = (src, r, fn) => { const o = new Float32Array(src.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) { const v = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = clamp(x + i, 0, w - 1); const Y = clamp(y + j, 0, h - 1); v.push(src[(Y * w + X) * 3 + k]); } o[(y * w + x) * 3 + k] = fn(v); } return o; };
    const g = pass(pass(top, 2, (v) => Math.max(...v)), 2, (v) => v.reduce((a, b) => a + b, 0) / v.length);
    const small = canvas(w, h); const p = pen(small); const im = p.createImageData(w, h); for (let i = 0; i < w * h; i++) im.data.set([g[i * 3], g[i * 3 + 1], g[i * 3 + 2], 255], i * 4); p.putImageData(im, 0, 0);
    const big = canvas(c.width, c.height); pen(big).drawImage(small, 0, 0, c.width, c.height); return pen(big).getImageData(0, 0, c.width, c.height).data;
  };
  // look: photo (as it is), colour, grey or black. Colour and grey keep the shades but make the paper white.
  const clean = (src, look = "colour", strength = 50) => {
    const c = draw(src, src.width, src.height); if (look === "photo") return c; const p = pen(c); const im = p.getImageData(0, 0, c.width, c.height); const d = im.data; const b = paperOf(c); const dark = 0.18 + strength / 400; const cut = 0.55 + strength / 250;
    for (let a = 0; a < d.length; a += 4) {
      const f = [0, 1, 2].map((k) => clamp(d[a + k] / Math.max(40, b[a + k]), 0, 1)); const v = f[0] * 0.299 + f[1] * 0.587 + f[2] * 0.114;
      if (look === "black") { const s = clamp((v - cut + 0.07) / 0.14, 0, 1) * 255; d[a] = d[a + 1] = d[a + 2] = s; } else if (look === "grey") { const s = clamp((v - dark) / (0.93 - dark), 0, 1) * 255; d[a] = d[a + 1] = d[a + 2] = s; } else for (let k = 0; k < 3; k++) d[a + k] = clamp((f[k] - dark * 0.6) / (0.93 - dark * 0.6), 0, 1) * 255;
      d[a + 3] = 255;
    }
    p.putImageData(im, 0, 0); return c;
  };
  // Keeps the ink and makes the paper see-through. colour: null keeps the ink's own colour.
  const lift = (src, { strength = 50, colour = null, crop = true, pad = 12 } = {}) => {
    const c = Kit.flat(draw(src, src.width, src.height)); const p = pen(c); const im = p.getImageData(0, 0, c.width, c.height); const d = im.data; const b = paperOf(c); const edge = 0.62 + strength / 300; const rgb = colour && [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)); let l = c.width; let t = c.height; let r = -1; let e = -1;
    const solid = new Uint8Array(c.width * c.height);
    for (let a = 0, i = 0; a < d.length; a += 4, i++) { const v = Math.min(d[a] / Math.max(40, b[a]), d[a + 1] / Math.max(40, b[a + 1]), d[a + 2] / Math.max(40, b[a + 2])); solid[i] = clamp((edge - v) / 0.22, 0, 1) * 255; }
    // Single specks are dust, not ink.
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const i = y * c.width + x; const a = i * 4; let s = solid[i]; if (s) { let near = 0; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if ((j || k) && solid[(y + j) * c.width + x + k] > 60 && x + k >= 0 && x + k < c.width) near++; if (near < 2) s = 0; } if (rgb) { d[a] = rgb[0]; d[a + 1] = rgb[1]; d[a + 2] = rgb[2]; } d[a + 3] = s; if (s > 90) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > e) e = y; } }
    p.putImageData(im, 0, 0); if (r < 0) return null; if (!crop) return c;
    l = Math.max(0, l - pad); t = Math.max(0, t - pad); r = Math.min(c.width - 1, r + pad); e = Math.min(c.height - 1, e + pad); const o = canvas(r - l + 1, e - t + 1); pen(o).drawImage(c, -l, -t); return o;
  };
  // The four corners of the sheet, as fractions: top left, top right, bottom right, bottom left. Null when no sheet stands out.
  const corners = (src) => {
    const k = Math.min(1, 320 / Math.max(src.width, src.height)); const c = draw(src, src.width * k, src.height * k); const w = c.width; const h = c.height; const soft = canvas(w, h); const q = pen(soft); q.filter = "blur(2px)"; q.drawImage(c, 0, 0); const g = greys(soft);
    const bins = new Uint32Array(256); for (const v of g) bins[v | 0]++; let sum = 0; bins.forEach((n, i) => { sum += n * i; }); let wb = 0; let sb = 0; let best = 0; let cut = 128; for (let i = 0; i < 256; i++) { wb += bins[i]; if (!wb) continue; const wf = g.length - wb; if (!wf) break; sb += i * bins[i]; const m = wb * wf * (sb / wb - (sum - sb) / wf) ** 2; if (m > best) { best = m; cut = i; } }
    const seen = new Uint8Array(w * h); let top = null;
    for (let s = 0; s < g.length; s++) { if (seen[s] || g[s] <= cut) continue; const pile = [s]; seen[s] = 1; let n = 0; const far = [[1e9, 0], [-1e9, 0], [-1e9, 0], [1e9, 0]]; while (pile.length) { const i = pile.pop(); n++; const x = i % w; const y = (i / w) | 0; if (x + y < far[0][0]) far[0] = [x + y, i]; if (x - y > far[1][0]) far[1] = [x - y, i]; if (x + y > far[2][0]) far[2] = [x + y, i]; if (x - y < far[3][0]) far[3] = [x - y, i]; for (const [j, fine] of [[i - 1, x > 0], [i + 1, x < w - 1], [i - w, y > 0], [i + w, y < h - 1]]) if (fine && !seen[j] && g[j] > cut) { seen[j] = 1; pile.push(j); } } if (!top || n > top.n) top = { n, far }; }
    if (!top || top.n < w * h * 0.12) return null; const pts = top.far.map(([, i]) => [((i % w) + 0.5) / w, (((i / w) | 0) + 0.5) / h]); const area = Math.abs(pts.reduce((a, [x, y], i) => { const [X, Y] = pts[(i + 1) % 4]; return a + x * Y - X * y; }, 0)) / 2;
    // Paper seen from an angle still has roughly square corners and sides that nearly match. A shadow or a wall doesn't.
    const P = pts.map(([x, y]) => [x * w, y * h]); const side = P.map((p, i) => Math.hypot(P[(i + 1) % 4][0] - p[0], P[(i + 1) % 4][1] - p[1])); const even = (a, b) => Math.min(a, b) / Math.max(a, b) > 0.55; const square = P.every((p, i) => { const a = P[(i + 3) % 4]; const b = P[(i + 1) % 4]; const t = (Math.acos(clamp(((a[0] - p[0]) * (b[0] - p[0]) + (a[1] - p[1]) * (b[1] - p[1])) / (side[(i + 3) % 4] * side[i] || 1), -1, 1)) * 180) / Math.PI; return t > 55 && t < 125; });
    return area > 0.1 && top.n / (w * h) / area > 0.75 && even(side[0], side[2]) && even(side[1], side[3]) && square ? pts : null;
  };
  // Pulls a leaning sheet flat.
  const warp = (src, pts, max = 2600) => {
    const P = pts.map(([x, y]) => [x * src.width, y * src.height]); const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); let W = Math.max(far(P[0], P[1]), far(P[3], P[2])); let H = Math.max(far(P[0], P[3]), far(P[1], P[2])); const k = Math.min(1, max / Math.max(W, H)); W = Math.max(8, Math.round(W * k)); H = Math.max(8, Math.round(H * k));
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = P; const dx1 = x1 - x2; const dx2 = x3 - x2; const dy1 = y1 - y2; const dy2 = y3 - y2; const sx = x0 - x1 + x2 - x3; const sy = y0 - y1 + y2 - y3; const den = dx1 * dy2 - dx2 * dy1 || 1e-9; const g = (sx * dy2 - dx2 * sy) / den; const i = (dx1 * sy - sx * dy1) / den; const a = x1 - x0 + g * x1; const b = x3 - x0 + i * x3; const d = y1 - y0 + g * y1; const e = y3 - y0 + i * y3;
    const s = pen(src).getImageData(0, 0, src.width, src.height).data; const o = canvas(W, H); const p = pen(o); const im = p.createImageData(W, H); const D = im.data; const sw = src.width; const sh = src.height;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = (x + 0.5) / W; const v = (y + 0.5) / H; const z = g * u + i * v + 1; const X = clamp((a * u + b * v + x0) / z - 0.5, 0, sw - 1); const Y = clamp((d * u + e * v + y0) / z - 0.5, 0, sh - 1); const X0 = X | 0; const Y0 = Y | 0; const X1 = Math.min(sw - 1, X0 + 1); const Y1 = Math.min(sh - 1, Y0 + 1); const fx = X - X0; const fy = Y - Y0; const t = (y * W + x) * 4; for (let q = 0; q < 3; q++) D[t + q] = (s[(Y0 * sw + X0) * 4 + q] * (1 - fx) + s[(Y0 * sw + X1) * 4 + q] * fx) * (1 - fy) + (s[(Y1 * sw + X0) * 4 + q] * (1 - fx) + s[(Y1 * sw + X1) * 4 + q] * fx) * fy; D[t + 3] = 255; }
    p.putImageData(im, 0, 0); return o;
  };
  Kit.paper = { clean, lift, corners, warp, greys };
})();
