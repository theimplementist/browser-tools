/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, ext, rename, canvas, pen, picture, draw, save } = Kit;
  const LOOKS = [["none", "Original"], ["grey", "Greyscale"], ["sepia", "Sepia"], ["noir", "Noir"], ["faded", "Faded"], ["warm", "Warm"], ["cool", "Cool"], ["negative", "Negative"], ["duo", "Two colours"], ["tint", "Tint"], ["poster", "Poster"], ["ink", "Black or white"], ["solar", "Solarise"], ["emboss", "Emboss"], ["edges", "Edges"], ["sketch", "Pencil"], ["dots", "Halftone"], ["pixels", "Pixel art"], ["comic", "Comic"], ["protan", "Red-blind view"], ["deutan", "Green-blind view"], ["tritan", "Blue-blind view"], ["mono", "No-colour view"], ["dither", "Dithered"], ["fewer", "Fewer colours"], ["retro", "Old computer"], ["swirl", "Swirl"], ["glitch", "Glitch"], ["mosaic", "Mosaic"], ["stencil", "Stencil"], ["silhouette", "Silhouette"], ["symmetry", "Symmetry"], ["sorted", "Sorted pixels"], ["low", "Low quality"]];
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
  const EYES = { protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998], deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881], tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039] };
  const lin = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  const unlin = (c) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.max(0, c) ** (1 / 2.4) - 0.055);
  const each = (c, fn) => { const x = pen(c); const d = x.getImageData(0, 0, c.width, c.height); const p = d.data; for (let i = 0; i < p.length; i += 4) { const r = fn(p[i], p[i + 1], p[i + 2], i); p[i] = r[0]; p[i + 1] = r[1]; p[i + 2] = r[2]; } x.putImageData(d, 0, 0); return c; };
  const kernel = (c, fn) => { // fn sees the brightness of the 3 by 3 pixels around each one
    const { width: w, height: h } = c; const x = pen(c); const d = x.getImageData(0, 0, w, h); const p = d.data; const g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = lum(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]);
    for (let y = 0; y < h; y++) { const u = Math.max(0, y - 1) * w; const m = y * w; const b = Math.min(h - 1, y + 1) * w; for (let i = 0; i < w; i++) { const l = Math.max(0, i - 1); const r = Math.min(w - 1, i + 1); const v = fn(g[u + l], g[u + i], g[u + r], g[m + l], g[m + i], g[m + r], g[b + l], g[b + i], g[b + r]); const k = (m + i) * 4; p[k] = p[k + 1] = p[k + 2] = v; } }
    x.putImageData(d, 0, 0); return c;
  };
  const blurred = (c, r) => { const o = canvas(c.width, c.height); const x = pen(o); if (r < 0.3) { x.drawImage(c, 0, 0); return o; } const m = Math.ceil(r * 3); x.filter = `blur(${r}px)`; x.drawImage(c, -m, -m, c.width + m * 2, c.height + m * 2); x.drawImage(c, 0, 0); return o; };
  /* ---------- Looks that move things about. Each one works at a size set by the picture, not the screen, so the saved copy matches what you saw. ---------- */
  const PALETTES = { green: ["Old handheld green", "#0f380f #306230 #8bac0f #9bbc0f"], sixteen: ["Early computer, 16 colours", "#000000 #0000aa #00aa00 #00aaaa #aa0000 #aa00aa #aa5500 #aaaaaa #555555 #5555ff #55ff55 #55ffff #ff5555 #ff55ff #ffff55 #ffffff"], pink: ["Early computer, pink and blue", "#000000 #55ffff #ff55ff #ffffff"], bold: ["Home computer, eight bold", "#000000 #0000d7 #d70000 #d700d7 #00d700 #00d7d7 #d7d700 #d7d7d7"], amber: ["Amber screen", "#1a0d00 #7a4300 #d17a00 #ffb000"], web: ["Old web, 216 colours", ""] };
  const pals = Object.fromEntries(Object.entries(PALETTES).map(([k, v]) => [k, v[1] ? v[1].split(" ").map(rgb) : Array.from({ length: 216 }, (_, i) => [Math.floor(i / 36) * 51, (Math.floor(i / 6) % 6) * 51, (i % 6) * 51])]));
  const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const halve = (c, w, h) => { let t = c; while (t.width > w * 2 && t.height > h * 2) t = draw(t, t.width / 2, t.height / 2); return draw(t, w, h); };
  const blow = (t, w, h, smooth = false) => { const n = canvas(w, h); const x = pen(n); x.imageSmoothingEnabled = smooth; x.drawImage(t, 0, 0, w, h); return n; };
  const near = (pal, r, g, b) => { let at = 0; let best = Infinity; for (let i = 0; i < pal.length; i++) { const p = pal[i]; const d = (r - p[0]) ** 2 * 0.3 + (g - p[1]) ** 2 * 0.59 + (b - p[2]) ** 2 * 0.11; if (d < best) { best = d; at = i; } } return pal[at]; };
  // The few colours that stand for a picture best: start far apart, then settle each into the middle of its group.
  const few = (c, n) => {
    const k = Math.min(1, 120 / Math.max(c.width, c.height)); const d = pen(halve(c, c.width * k, c.height * k)); const p = d.getImageData(0, 0, d.canvas.width, d.canvas.height).data; const px = []; for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 125) px.push([p[i], p[i + 1], p[i + 2]]); if (!px.length) return [[255, 255, 255]];
    const far = (a, b) => (a[0] - b[0]) ** 2 * 0.3 + (a[1] - b[1]) ** 2 * 0.59 + (a[2] - b[2]) ** 2 * 0.11; const mid = [px[px.length >> 1]]; const gap = px.map((q) => far(q, mid[0])); while (mid.length < n) { let at = 0; gap.forEach((v, i) => { if (v > gap[at]) at = i; }); if (gap[at] < 4) break; const m = px[at]; mid.push(m); px.forEach((q, i) => { gap[i] = Math.min(gap[i], far(q, m)); }); }
    for (let r = 0; r < 10; r++) { const sum = mid.map(() => [0, 0, 0, 0]); for (const q of px) { let b = 0; let bd = Infinity; for (let i = 0; i < mid.length; i++) { const v = far(q, mid[i]); if (v < bd) { bd = v; b = i; } } const s = sum[b]; s[0] += q[0]; s[1] += q[1]; s[2] += q[2]; s[3]++; } sum.forEach((s, i) => { if (s[3]) mid[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; }); } return mid.map((m) => m.map(Math.round));
  };
  const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  // way: "flat" picks the nearest colour, "scatter" passes each mistake on to the next dots, "grid" uses a fixed pattern.
  const paletteOn = (c, pal, way) => {
    const { width: w, height: h } = c; const x = pen(c); const d = x.getImageData(0, 0, w, h); const p = d.data; const spread = 150 / Math.cbrt(pal.length);
    if (way === "scatter") { let row = new Float32Array((w + 2) * 3); let next = new Float32Array((w + 2) * 3); for (let y = 0; y < h; y++) { for (let i = 0; i < w; i++) { const k = (y * w + i) * 4; const e = (i + 1) * 3; const v = [p[k] + row[e], p[k + 1] + row[e + 1], p[k + 2] + row[e + 2]]; const q = near(pal, ...v); for (let j = 0; j < 3; j++) { const m = Math.max(-160, Math.min(160, v[j] - q[j])); row[e + 3 + j] += (m * 7) / 16; next[e - 3 + j] += (m * 3) / 16; next[e + j] += (m * 5) / 16; next[e + 3 + j] += m / 16; p[k + j] = q[j]; } } [row, next] = [next, row]; next.fill(0); } }
    else for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const k = (y * w + i) * 4; const t = way === "grid" ? (BAYER[(y % 8) * 8 + (i % 8)] / 63 - 0.5) * spread : 0; const q = near(pal, p[k] + t, p[k + 1] + t, p[k + 2] + t); p[k] = q[0]; p[k + 1] = q[1]; p[k + 2] = q[2]; }
    x.putImageData(d, 0, 0); return c;
  };
  // Move every pixel: fn says where in the old picture each new one comes from.
  const moved = (c, fn) => { const { width: w, height: h } = c; const s = pen(c).getImageData(0, 0, w, h).data; const n = canvas(w, h); const x = pen(n); const d = x.createImageData(w, h); const p = d.data; for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const k = (y * w + i) * 4; let [a, b] = fn(i, y); a = Math.max(0, Math.min(w - 1.001, a)); b = Math.max(0, Math.min(h - 1.001, b)); const l = a | 0; const t = b | 0; const u = a - l; const v = b - t; const o = (t * w + l) * 4; const r = l + 1 < w ? 4 : 0; const q = t + 1 < h ? w * 4 : 0; for (let j = 0; j < 4; j++) p[k + j] = (s[o + j] * (1 - u) + s[o + r + j] * u) * (1 - v) + (s[o + q + j] * (1 - u) + s[o + q + r + j] * u) * v; } x.putImageData(d, 0, 0); return n; };
  const COS = Float32Array.from({ length: 64 }, (_, i) => Math.cos(((2 * (i % 8) + 1) * (i >> 3) * Math.PI) / 16) * ((i >> 3) ? 0.5 : Math.SQRT1_2 / 2));
  const TRICKS = {
    dither: (c, o, W, H) => { const k = Math.max(1, (o.dot * Math.min(W, H)) / 1000); const t = halve(c, Math.round(W / k), Math.round(H / k)); return blow(paletteOn(t, o.pal === "two" ? [rgb(o.c1), rgb(o.c2)] : o.pal === "few" ? few(t, o.n) : [[0, 0, 0], [255, 255, 255]], o.way), c.width, c.height); },
    fewer: (c, o) => paletteOn(c, few(c, o.n), "flat"),
    retro: (c, o, W, H) => { const k = Math.max(1, (o.cell * Math.min(W, H)) / 1000); const t = halve(c, Math.round(W / k), Math.round(H / k)); return blow(paletteOn(t, pals[o.old], o.speck ? "grid" : "flat"), c.width, c.height); },
    swirl: (c, o) => { const { width: w, height: h } = c; const R = (Math.hypot(w, h) / 2) * (o.reach / 100); const a = (o.twist * Math.PI) / 180; return moved(c, (x, y) => { const dx = x - w / 2; const dy = y - h / 2; const r = Math.hypot(dx, dy); if (r >= R) return [x, y]; const t = a * (1 - r / R) ** 2; const s = Math.sin(t); const e = Math.cos(t); return [w / 2 + dx * e - dy * s, h / 2 + dx * s + dy * e]; }); },
    glitch: (c, o) => { const { width: w, height: h } = c; const r = dice(o.seed * 991); const x = pen(c); const s = x.getImageData(0, 0, w, h); const was = new Uint8ClampedArray(s.data); const split = Math.round(w * o.break * 0.0004); const move = new Int32Array(h); for (let n = 0; n < 4 + o.break / 5; n++) { const top = Math.floor(r() * h); const tall = Math.max(1, Math.round(h * (0.005 + r() * 0.06))); const by = Math.round((r() - 0.5) * w * o.break * 0.005); move.fill(by, top, Math.min(h, top + tall)); } for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const k = (y * w + i) * 4; const at = (v) => (y * w + ((((i + move[y] + v) % w) + w) % w)) * 4; s.data[k] = was[at(split)]; s.data[k + 1] = was[at(0) + 1]; s.data[k + 2] = was[at(-split) + 2]; s.data[k + 3] = was[at(0) + 3]; } x.putImageData(s, 0, 0); return c; },
    mosaic: (c, o, W, H) => {
      const { width: w, height: h } = c; const cell = (Math.min(w, h) * o.tile) / 100; const cols = Math.ceil(w / cell) + 2; const rows = Math.ceil(h / cell) + 2; const r = dice(7); const sx = new Float32Array(cols * rows); const sy = new Float32Array(cols * rows); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { sx[j * cols + i] = (i - 1 + 0.15 + r() * 0.7) * cell; sy[j * cols + i] = (j - 1 + 0.15 + r() * 0.7) * cell; }
      const x = pen(c); const d = x.getImageData(0, 0, w, h); const p = d.data; const own = new Int32Array(w * h); const sum = new Float64Array(cols * rows * 4); const edge = cell * 0.07; const line = rgb(o.c1);
      for (let y = 0; y < h; y++) { const cj = Math.floor(y / cell) + 1; for (let i = 0; i < w; i++) { const ci = Math.floor(i / cell) + 1; let a = Infinity; let b = Infinity; let at = 0; for (let v = Math.max(0, cj - 2); v <= Math.min(rows - 1, cj + 2); v++) for (let u = Math.max(0, ci - 2); u <= Math.min(cols - 1, ci + 2); u++) { const s = v * cols + u; const q = (i - sx[s]) ** 2 + (y - sy[s]) ** 2; if (q < a) { b = a; a = q; at = s; } else if (q < b) b = q; } const k = y * w + i; sum[at * 4] += p[k * 4]; sum[at * 4 + 1] += p[k * 4 + 1]; sum[at * 4 + 2] += p[k * 4 + 2]; sum[at * 4 + 3]++; own[k] = o.lead && Math.sqrt(b) - Math.sqrt(a) < edge ? -1 : at; } }
      for (let k = 0; k < own.length; k++) { const s = own[k]; for (let j = 0; j < 3; j++) p[k * 4 + j] = s < 0 ? line[j] : sum[s * 4 + j] / sum[s * 4 + 3]; } x.putImageData(d, 0, 0); return c;
    },
    stencil: (c, o) => { const s = blurred(c, (Math.min(c.width, c.height) / 1000) * o.soft); const a = rgb(o.c1); const b = rgb(o.c2); const cut = o.cut * 2.55; const x = pen(s); const d = x.getImageData(0, 0, s.width, s.height); const p = d.data; for (let i = 0; i < p.length; i += 4) { const l = lum(p[i], p[i + 1], p[i + 2]); const step = l >= cut ? 0 : Math.ceil(((cut - l) / cut) * o.layers - 1e-6) / o.layers; for (let j = 0; j < 3; j++) p[i + j] = b[j] + (a[j] - b[j]) * Math.max(step, 0); if (!step && o.clear) p[i + 3] = 0; } x.putImageData(d, 0, 0); return s; },
    silhouette: (c, o, W, H) => {
      const k = Math.min(1, 700 / Math.max(W, H)); const w = Math.max(1, Math.round(W * k)); const h = Math.max(1, Math.round(H * k)); const t = halve(c, w, h); const x = pen(t); const d = x.getImageData(0, 0, w, h); const p = d.data; let see = 0; for (let i = 3; i < p.length; i += 4) if (p[i] < 128) see++; const bare = new Uint8Array(w * h);
      if (see > w * h * 0.01) for (let i = 0; i < bare.length; i++) bare[i] = p[i * 4 + 3] < 128 ? 1 : 0;
      else { const todo = []; const lim = (o.loose * 2.2) ** 2; const put = (i, from) => { if (bare[i]) return; const e = (p[i * 4] - p[from * 4]) ** 2 + (p[i * 4 + 1] - p[from * 4 + 1]) ** 2 + (p[i * 4 + 2] - p[from * 4 + 2]) ** 2; if (e <= lim) { bare[i] = 1; todo.push(i, from); } }; for (let i = 0; i < w; i++) { put(i, 0); put(i, w - 1); put((h - 1) * w + i, (h - 1) * w); put((h - 1) * w + i, h * w - 1); } for (let y = 0; y < h; y++) { put(y * w, 0); put(y * w, (h - 1) * w); put(y * w + w - 1, w - 1); put(y * w + w - 1, h * w - 1); } while (todo.length) { const from = todo.pop(); const i = todo.pop(); const a = i % w; if (a) put(i - 1, from); if (a < w - 1) put(i + 1, from); if (i >= w) put(i - w, from); if (i < w * (h - 1)) put(i + w, from); } }
      for (let i = 0; i < bare.length; i++) { p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = 0; p[i * 4 + 3] = bare[i] ? 0 : 255; } x.putImageData(d, 0, 0); const n = blow(blurred(t, 0.9), c.width, c.height, true); const y = pen(n); const q = y.getImageData(0, 0, n.width, n.height); const ink = rgb(o.c1); const sharp = Math.max(2, (n.width / w) * 2.2); for (let i = 0; i < q.data.length; i += 4) { q.data[i] = ink[0]; q.data[i + 1] = ink[1]; q.data[i + 2] = ink[2]; q.data[i + 3] = (q.data[i + 3] - 128) * sharp + 128; } y.putImageData(q, 0, 0); if (o.clear) return n; const z = canvas(n.width, n.height); const f = pen(z); f.fillStyle = o.c2; f.fillRect(0, 0, z.width, z.height); f.drawImage(n, 0, 0); return z;
    },
    symmetry: (c, o) => { const { width: w, height: h } = c; const n = draw(c); const x = pen(n); const flip = (sx, sy, a, b, e, f) => { x.save(); x.beginPath(); x.rect(a, b, e, f); x.clip(); x.clearRect(a, b, e, f); x.translate(sx < 0 ? w : 0, sy < 0 ? h : 0); x.scale(sx, sy); x.drawImage(c, 0, 0); x.restore(); }; const l = Math.floor(w / 2); const t = Math.floor(h / 2); if (o.keep === "left") flip(-1, 1, w - l, 0, l, h); if (o.keep === "right") flip(-1, 1, 0, 0, l, h); if (o.keep === "top") flip(1, -1, 0, h - t, w, t); if (o.keep === "bottom") flip(1, -1, 0, 0, w, t); if (o.keep === "four") { flip(-1, 1, w - l, 0, l, h - t); flip(1, -1, 0, h - t, w - l, t); flip(-1, -1, w - l, h - t, l, t); } return n; },
    sorted: (c, o, W, H) => {
      const { width: w, height: h } = c; const k = Math.min(1, 800 / Math.max(W, H)); const mw = Math.max(1, Math.round(W * k)); const mh = Math.max(1, Math.round(H * k)); const m = pen(halve(c, mw, mh)).getImageData(0, 0, mw, mh).data; const lo = o.from * 2.55; const hi = o.to * 2.55; const x = pen(c); const d = x.getImageData(0, 0, w, h); const p = d.data; const v = new Uint32Array(p.buffer); const down = o.dir === "down"; const L = down ? h : w; const N = down ? w : h; const at = down ? (i, n) => i * w + n : (i, n) => n * w + i; const inside = (i, n) => { const a = Math.min(mw - 1, Math.floor(((down ? n : i) * mw) / w)); const b = Math.min(mh - 1, Math.floor(((down ? i : n) * mh) / h)); const q = (b * mw + a) * 4; const l = lum(m[q], m[q + 1], m[q + 2]); return l >= lo && l <= hi; }; const bright = (u) => lum(u & 255, (u >> 8) & 255, (u >> 16) & 255);
      for (let n = 0; n < N; n++) for (let i = 0; i < L;) { if (!inside(i, n)) { i++; continue; } let e = i + 1; while (e < L && inside(e, n)) e++; if (e - i > 2) { const run = Array.from({ length: e - i }, (_, j) => { const u = v[at(i + j, n)]; return [bright(u), u]; }).sort((a, b) => a[0] - b[0]); run.forEach((r, j) => { v[at(i + j, n)] = r[1]; }); } i = e; } x.putImageData(d, 0, 0); return c;
    },
    // Shrink it, then lose detail in blocks of 8 by 8, the way a photo does when it's saved too many times.
    low: (c, o, W, H) => { const k = Math.min(1, (720 - o.bad * 6.2) / Math.max(W, H)); const w = Math.max(8, Math.round(W * k)); const h = Math.max(8, Math.round(H * k)); const t = halve(c, w, h); const x = pen(t); const d = x.getImageData(0, 0, w, h); const p = d.data; const f = new Float32Array(64); const g = new Float32Array(64); const q = 3 + o.bad * 0.75; for (let by = 0; by < h; by += 8) for (let bx = 0; bx < w; bx += 8) for (let j = 0; j < 3; j++) { for (let y = 0; y < 8; y++) for (let i = 0; i < 8; i++) f[y * 8 + i] = p[(Math.min(h - 1, by + y) * w + Math.min(w - 1, bx + i)) * 4 + j] - 128; for (let y = 0; y < 8; y++) for (let u = 0; u < 8; u++) { let s = 0; for (let i = 0; i < 8; i++) s += f[y * 8 + i] * COS[u * 8 + i]; g[y * 8 + u] = s; } for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) { let s = 0; for (let y = 0; y < 8; y++) s += g[y * 8 + u] * COS[v * 8 + y]; const z = q * (1 + (u + v) * 0.7); f[v * 8 + u] = Math.round(s / z) * z; } for (let u = 0; u < 8; u++) for (let y = 0; y < 8; y++) { let s = 0; for (let v = 0; v < 8; v++) s += f[v * 8 + u] * COS[v * 8 + y]; g[y * 8 + u] = s; } for (let y = 0; y < 8 && by + y < h; y++) for (let i = 0; i < 8 && bx + i < w; i++) { let s = 0; for (let u = 0; u < 8; u++) s += g[y * 8 + u] * COS[u * 8 + i]; p[((by + y) * w + bx + i) * 4 + j] = s + 128; } } x.putImageData(d, 0, 0); return blow(t, c.width, c.height, true); },
  };
  const paint = (src, o, scale = 1) => {
    let c = draw(src, src.w * scale, src.h * scale); const { width: w, height: h } = c; const unit = Math.min(w, h) / 1000; const look = o.look; const a = rgb(o.c1); const b = rgb(o.c2);
    if (o.blur) c = blurred(c, o.blur * unit * 1.5);
    if (o.sharp) { const soft = pen(blurred(c, Math.max(0.6, 1.4 * unit))).getImageData(0, 0, w, h).data; const k = o.sharp / 40; each(c, (r, g, bl, i) => [r + (r - soft[i]) * k, g + (g - soft[i + 1]) * k, bl + (bl - soft[i + 2]) * k]); }
    if (o.light !== 0 || o.contrast !== 0 || o.colour !== 0 || o.hue || o.gamma !== 1) {
      const k = o.contrast < 0 ? 1 + o.contrast / 100 : 1 + o.contrast / 50; const t = Uint8ClampedArray.from({ length: 256 }, (_, i) => ((255 * (i / 255) ** (1 / o.gamma)) - 128) * k + 128 + o.light * 1.2); const s = 1 + o.colour / 100;
      const an = (o.hue * Math.PI) / 180; const cs = Math.cos(an); const sn = Math.sin(an); const m = [0.213 + cs * 0.787 - sn * 0.213, 0.715 - cs * 0.715 - sn * 0.715, 0.072 - cs * 0.072 + sn * 0.928, 0.213 - cs * 0.213 + sn * 0.143, 0.715 + cs * 0.285 + sn * 0.14, 0.072 - cs * 0.072 - sn * 0.283, 0.213 - cs * 0.213 - sn * 0.787, 0.715 - cs * 0.715 + sn * 0.715, 0.072 + cs * 0.928 + sn * 0.072];
      each(c, (r, g, bl) => { r = t[r]; g = t[g]; bl = t[bl]; if (o.hue) [r, g, bl] = [m[0] * r + m[1] * g + m[2] * bl, m[3] * r + m[4] * g + m[5] * bl, m[6] * r + m[7] * g + m[8] * bl]; const l = lum(r, g, bl); return [l + (r - l) * s, l + (g - l) * s, l + (bl - l) * s]; });
    }
    const mix = (l) => [a[0] + (b[0] - a[0]) * l, a[1] + (b[1] - a[1]) * l, a[2] + (b[2] - a[2]) * l];
    const step = 255 / (o.levels - 1);
    const by = {
      grey: (r, g, bl) => { const l = lum(r, g, bl); return [l, l, l]; },
      sepia: (r, g, bl) => [0.393 * r + 0.769 * g + 0.189 * bl, 0.349 * r + 0.686 * g + 0.168 * bl, 0.272 * r + 0.534 * g + 0.131 * bl],
      noir: (r, g, bl) => { const l = lum(r, g, bl) / 255; const v = 255 * (l * l * (3 - 2 * l)) ** 1.15; return [v, v, v]; },
      faded: (r, g, bl) => { const l = lum(r, g, bl); return [46 + (l + (r - l) * 0.7) * 0.78, 42 + (l + (g - l) * 0.7) * 0.78, 52 + (l + (bl - l) * 0.7) * 0.74]; },
      warm: (r, g, bl) => [r * 1.1 + 8, g * 1.02 + 2, bl * 0.84], cool: (r, g, bl) => [r * 0.86, g * 1.0, bl * 1.12 + 8],
      negative: (r, g, bl) => [255 - r, 255 - g, 255 - bl], duo: (r, g, bl) => mix(lum(r, g, bl) / 255),
      tint: (r, g, bl) => { const l = lum(r, g, bl) / 255; return l < 0.5 ? a.map((v) => v * l * 2) : a.map((v) => v + (255 - v) * (l - 0.5) * 2); },
      poster: (r, g, bl) => [Math.round(r / step) * step, Math.round(g / step) * step, Math.round(bl / step) * step],
      ink: (r, g, bl) => { const v = lum(r, g, bl) >= o.cut * 2.55 ? 255 : 0; return [v, v, v]; },
      solar: (r, g, bl) => [r > 128 ? 255 - r : r, g > 128 ? 255 - g : g, bl > 128 ? 255 - bl : bl].map((v) => v * 2),
      mono: (r, g, bl) => { const v = unlin(0.2126 * lin[r] + 0.7152 * lin[g] + 0.0722 * lin[bl]); return [v, v, v]; },
    };
    if (by[look]) each(c, by[look]);
    else if (EYES[look]) { const m = EYES[look]; each(c, (r, g, bl) => { r = lin[r]; g = lin[g]; bl = lin[bl]; return [unlin(m[0] * r + m[1] * g + m[2] * bl), unlin(m[3] * r + m[4] * g + m[5] * bl), unlin(m[6] * r + m[7] * g + m[8] * bl)]; }); }
    else if (look === "emboss") kernel(c, (p, q, r, s, t, u, v, y, z) => 128 + (2 * z + y + u - 2 * p - q - s) * 0.7);
    if (look === "edges") { const e = blurred(draw(c), 0.8 * unit); c = kernel(e, (p, q, r, s, t, u, v, y, z) => 255 - Math.hypot(r + 2 * u + z - p - 2 * s - v, v + 2 * y + z - p - 2 * q - r) * 0.9); }
    else if (look === "sketch") { each(c, by.grey); const soft = pen(blurred(c, 9 * unit)).getImageData(0, 0, w, h).data; each(c, (r, g, bl, i) => { const v = 255 * Math.min(1, r / Math.max(1, soft[i])) ** 2.4; return [v, v, v]; }); }
    else if (look === "comic") { const lines = kernel(blurred(c, 1.6 * unit), (p, q, r, s, t, u, v, y, z) => (Math.hypot(r + 2 * u + z - p - 2 * s - v, v + 2 * y + z - p - 2 * q - r) > 95 ? 0 : 255)); each(c, (r, g, bl) => { const l = lum(r, g, bl); return [r, g, bl].map((v) => Math.round((l + (v - l) * 1.5) / 51) * 51); }); const x = pen(c); x.globalCompositeOperation = "multiply"; x.drawImage(lines, 0, 0); x.globalCompositeOperation = "source-over"; }
    else if (look === "pixels" || look === "dots") {
      const cell = Math.max(2, o.cell * unit * 2); const cols = Math.max(1, Math.round(w / cell)); const rows = Math.max(1, Math.round(h / cell));
      // Halve it step by step first, so every block is a true average.
      let t = c; while (t.width > cols * 2 && t.height > rows * 2) t = draw(t, t.width / 2, t.height / 2); t = draw(t, cols, rows);
      const n = canvas(w, h); const x = pen(n);
      if (look === "pixels") { x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, w, h); }
      else { const d = pen(t).getImageData(0, 0, cols, rows).data; const cw = w / cols; const ch = h / rows; x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.fillStyle = "#0e1626"; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = (j * cols + i) * 4; const r = Math.sqrt(1 - lum(d[k], d[k + 1], d[k + 2]) / 255) * Math.min(cw, ch) * 0.72; if (r > 0.3) { x.beginPath(); x.arc((i + 0.5) * cw, (j + 0.5) * ch, r, 0, 7); x.fill(); } } }
      c = n;
    }
    if (TRICKS[look]) c = TRICKS[look](c, o, src.w, src.h);
    if (o.grain) { let n = 1234567; each(c, (r, g, bl) => { n = (n * 1103515245 + 12345) & 0x7fffffff; const v = ((n >> 8) % 256 - 128) * (o.grain / 220); return [r + v, g + v, bl + v]; }); }
    if (o.vignette) { const x = pen(c); const v = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.hypot(w, h) / 2); v.addColorStop(0, "#0000"); v.addColorStop(1, `rgba(0,0,0,${o.vignette / 110})`); x.globalCompositeOperation = "source-atop"; x.fillStyle = v; x.fillRect(0, 0, w, h); }
    return c;
  };
  const exact = (look) => ["dither", "fewer", "retro"].includes(look);
  const START = { light: 0, contrast: 0, colour: 0, hue: 0, gamma: 1, blur: 0, sharp: 0, vignette: 0, grain: 0 };
  Workshop.tool("photo-filters", {
    sample: "photo",
    compare: true,
    jobs: { "image-dithering": { look: "dither" }, "reduce-image-colors": { look: "fewer" }, "retro-palette-image": { look: "retro" }, "swirl-image": { look: "swirl" }, "glitch-image-maker": { look: "glitch" }, "mosaic-image-maker": { look: "mosaic" }, "stencil-maker": { look: "stencil" }, "silhouette-maker": { look: "silhouette" }, "symmetrical-photo-maker": { look: "symmetry" }, "pixel-sorting": { look: "sorted" }, "low-quality-image-maker": { look: "low" } },
    options: [
      { id: "look", type: "select", label: "Look", value: "faded", of: LOOKS },
      { id: "c1", type: "colour", label: "Dark parts, tint or lines", value: "#0e1626", show: (o) => ["duo", "tint", "stencil", "silhouette"].includes(o.look) || (o.look === "dither" && o.pal === "two") || (o.look === "mosaic" && o.lead) },
      { id: "c2", type: "colour", label: "Light parts", value: "#ffcf33", show: (o) => o.look === "duo" || (["stencil", "silhouette"].includes(o.look) && !o.clear) || (o.look === "dither" && o.pal === "two") },
      { id: "levels", type: "range", label: "Steps of colour", min: 2, max: 12, value: 5, show: (o) => o.look === "poster" },
      { id: "cut", type: "range", label: "Cut-off", min: 5, max: 95, value: 50, unit: "%", show: (o) => o.look === "ink" || o.look === "stencil" },
      { id: "cell", type: "range", label: "Block size", min: 2, max: 40, value: 9, show: (o) => ["pixels", "dots", "retro"].includes(o.look) },
      { id: "pal", type: "pick", label: "Made of", value: "bw", of: [["bw", "Black and white"], ["two", "My two colours"], ["few", "The picture’s own colours"]], show: (o) => o.look === "dither" },
      { id: "n", type: "range", label: "How many colours", min: 2, max: 32, value: 8, show: (o) => o.look === "fewer" || (o.look === "dither" && o.pal === "few") },
      { id: "way", type: "pick", label: "Dots", value: "scatter", of: [["scatter", "Scattered"], ["grid", "In a pattern"]], show: (o) => o.look === "dither" },
      { id: "dot", type: "range", label: "Dot size", min: 1, max: 20, value: 4, show: (o) => o.look === "dither" },
      { id: "old", type: "select", label: "Which screen", value: "green", of: Object.entries(PALETTES).map(([k, v]) => [k, v[0]]), show: (o) => o.look === "retro" },
      { id: "speck", type: "toggle", label: "Mix colours with dots", value: true, show: (o) => o.look === "retro" },
      { id: "twist", type: "range", label: "Twist", min: -720, max: 720, step: 10, value: 240, unit: "°", show: (o) => o.look === "swirl" },
      { id: "reach", type: "range", label: "How far out", min: 10, max: 100, value: 70, unit: "%", show: (o) => o.look === "swirl" },
      { id: "break", type: "range", label: "How broken", min: 1, max: 100, value: 35, show: (o) => o.look === "glitch" },
      { id: "seed", type: "range", label: "Which breaks", min: 1, max: 200, value: 12, show: (o) => o.look === "glitch" },
      { id: "tile", type: "range", label: "Tile size", min: 1, max: 20, value: 5, show: (o) => o.look === "mosaic" },
      { id: "lead", type: "toggle", label: "Lines between tiles", value: true, show: (o) => o.look === "mosaic" },
      { id: "layers", type: "range", label: "Layers of paint", min: 1, max: 5, value: 1, show: (o) => o.look === "stencil" },
      { id: "soft", type: "range", label: "Smooth the shapes", min: 0, max: 20, value: 5, show: (o) => o.look === "stencil" },
      { id: "loose", type: "range", label: "How much counts as background", min: 2, max: 100, value: 25, show: (o) => o.look === "silhouette" },
      { id: "clear", type: "toggle", label: "See-through background", value: false, show: (o) => o.look === "stencil" || o.look === "silhouette" },
      { id: "keep", type: "pick", label: "Copy this half", value: "left", of: [["left", "Left"], ["right", "Right"], ["top", "Top"], ["bottom", "Bottom"], ["four", "Top left, four times"]], show: (o) => o.look === "symmetry" },
      { id: "dir", type: "pick", label: "Sort", value: "across", of: [["across", "Across"], ["down", "Down"]], show: (o) => o.look === "sorted" },
      { id: "from", type: "range", label: "From this dark", min: 0, max: 100, value: 25, unit: "%", show: (o) => o.look === "sorted" },
      { id: "to", type: "range", label: "To this light", min: 0, max: 100, value: 85, unit: "%", show: (o) => o.look === "sorted" },
      { id: "bad", type: "range", label: "How bad", min: 1, max: 100, value: 70, show: (o) => o.look === "low" },
      { id: "light", type: "range", label: "Brightness", min: -100, max: 100, value: 0 },
      { id: "contrast", type: "range", label: "Contrast", min: -100, max: 100, value: 0 },
      { id: "colour", type: "range", label: "Colour", min: -100, max: 100, value: 0 },
      { id: "hue", type: "range", label: "Colour shift", min: -180, max: 180, value: 0, unit: "°" },
      { id: "gamma", type: "range", label: "Mid-tones", min: 0.3, max: 3, step: 0.05, value: 1 },
      { id: "blur", type: "range", label: "Blur", min: 0, max: 40, value: 0 },
      { id: "sharp", type: "range", label: "Sharpen", min: 0, max: 100, value: 0 },
      { id: "vignette", type: "range", label: "Dark corners", min: 0, max: 100, value: 0 },
      { id: "grain", type: "range", label: "Film grain", min: 0, max: 100, value: 0 },
      { type: "button", label: "Start again", press: (o) => Object.assign(o, START, { look: "none" }) },
    ],
    async stage(host, files, o, api) {
      const img = await picture(files[0]); const small = Math.min(1, 900 / Math.max(img.w, img.h)); const tiny = Math.min(1, 150 / Math.max(img.w, img.h));
      const view = el("div", { class: "one" }); const row = el("div", { class: "looks", role: "group", "aria-label": "Looks" }); let due;
      const show = () => { due = 0; const c = paint(img, o, small); c.className = "see-through"; view.replaceChildren(c); row.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.look === o.look))); };
      const soon = () => { due ||= requestAnimationFrame(show); };
      host.append(view, row); show();
      const plain = { ...o, ...START, c1: o.c1, c2: o.c2 };
      LOOKS.forEach(([id, name]) => { const b = el("button", { type: "button", "data-look": id, "aria-pressed": String(o.look === id), onclick: () => { o.look = id; api.refresh(); soon(); } }, paint(img, { ...plain, look: id, cell: 14 }, tiny), el("span", {}, name)); row.append(b); });
      return { changed: soon };
    },
    async run(files, o, job) {
      const out = await job.each(files, async (f) => { if (o.look === "sorted" && o.from >= o.to) throw new Error("Make “From this dark” smaller than “To this light”."); const r = await save(paint(await picture(f), o), f.name, exact(o.look) || (o.clear && (o.look === "stencil" || o.look === "silhouette")) ? "png" : undefined); return { ...r, name: rename(f, o.look === "none" ? "edited" : o.look, ext(r.name)) }; });
      return { files: out, ...(exact(o.look) && { note: "Saved as PNG, because a JPG would blur the colours back together." }) };
    },
  });
})();
