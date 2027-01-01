/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, tidy, svg, pic, hex6, canvas, pen, picture, size, copy } = Kit;
  const DETAIL = ["Detail, px across", 400, { min: 50, max: 1000 }]; const SMOOTH = ["Smoothing", 1, { min: 0, max: 5, step: 0.1 }]; const SPECK = ["Drop specks under, px", 8, { min: 0, max: 500 }];
  const small = async (files, most) => { const p = await pic(files); const k = Math.min(1, most / Math.max(p.width, p.height)); const c = canvas(Math.max(1, Math.round(p.width * k)), Math.max(1, Math.round(p.height * k))); const x = pen(c); x.fillStyle = "#ffffff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(p, 0, 0, c.width, c.height); return { d: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; };
  // Walks round the edge of every filled area. The filled side is always on the right.
  const loops = (on, w, h) => {
    const W = w + 1; const next = new Map(); const add = (a, b) => { const l = next.get(a); if (l) l.push(b); else next.set(a, [b]); }; const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && on(y * w + x);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(y * w + x)) { const p = y * W + x; if (!at(x, y - 1)) add(p, p + 1); if (!at(x + 1, y)) add(p + 1, p + 1 + W); if (!at(x, y + 1)) add(p + 1 + W, p + W); if (!at(x - 1, y)) add(p + W, p); }
    const all = [];
    for (const start of next.keys()) while (next.get(start)?.length) { const pts = []; let p = start; let was = 0; let first = 0; do { const l = next.get(p); const q = l.pop(); const dir = q - p; first ||= dir; if (dir !== was) pts.push([p % W, Math.floor(p / W)]); was = dir; p = q; } while (p !== start); if (was === first) pts.shift(); all.push(pts); }
    return all;
  };
  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const [x, y] = p[i]; const [X, Y] = p[(i + 1) % p.length]; a += x * Y - X * y; } return Math.abs(a / 2); };
  const far = (p, a, b) => { const dx = b[0] - a[0]; const dy = b[1] - a[1]; const l = Math.hypot(dx, dy); return l ? Math.abs(dy * (p[0] - a[0]) - dx * (p[1] - a[1])) / l : Math.hypot(p[0] - a[0], p[1] - a[1]); };
  const simple = (pts, tol) => { if (!tol || pts.length < 5) return pts; let m = 0; let md = 0; pts.forEach((p, i) => { const d = Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]); if (d > md) { md = d; m = i; } }); const ring = [...pts, pts[0]]; const kept = new Set([0, m]); const todo = [[0, m], [m, pts.length]]; while (todo.length) { const [a, b] = todo.pop(); let k = -1; let kd = tol; for (let i = a + 1; i < b; i++) { const d = far(ring[i], ring[a], ring[b]); if (d > kd) { kd = d; k = i; } } if (k > 0) { kept.add(k); todo.push([a, k], [k, b]); } } const r = [...kept].sort((a, b) => a - b).map((i) => pts[i]); return r.length > 2 ? r : pts; };
  const trace = (on, i, o) => loops(on, i.w, i.h).filter((p) => area(p) >= o.speck).map((p) => simple(p, o.smooth)); const path = (l) => l.map((p) => `M${p.map((q) => q.join(" ")).join("L")}Z`).join("");
  // Picks the main colours, then nudges each to the middle of the dots nearest to it.
  const layers = (i, n) => {
    const seen = new Map(); for (let k = 0; k < i.d.length; k += 4) { const key = ((i.d[k] >> 4) << 8) | ((i.d[k + 1] >> 4) << 4) | (i.d[k + 2] >> 4); const s = seen.get(key) || [0, 0, 0, 0]; s[0]++; s[1] += i.d[k]; s[2] += i.d[k + 1]; s[3] += i.d[k + 2]; seen.set(key, s); }
    const bins = [...seen.values()].map(([c, r, g, b]) => [r / c, g / c, b / c, c]); const gap = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; const near = (c, set) => { let k = 0; let m = Infinity; set.forEach((s, j) => { const d = gap(c, s); if (d < m) { m = d; k = j; } }); return [k, m]; };
    let mid = [bins.reduce((a, b) => (b[3] > a[3] ? b : a))]; while (mid.length < Math.min(n, bins.length)) { let top = null; let best = 0; for (const b of bins) { const v = near(b, mid)[1] * b[3]; if (v > best) { best = v; top = b; } } if (!top) break; mid.push(top); }
    for (let t = 0; t < 8; t++) { const s = mid.map(() => [0, 0, 0, 0]); for (const b of bins) { const q = s[near(b, mid)[0]]; q[0] += b[0] * b[3]; q[1] += b[1] * b[3]; q[2] += b[2] * b[3]; q[3] += b[3]; } mid = s.map((q, j) => (q[3] ? [q[0] / q[3], q[1] / q[3], q[2] / q[3], q[3]] : mid[j])); }
    const tag = new Uint8Array(i.w * i.h); const count = mid.map(() => 0); for (let k = 0; k < tag.length; k++) { tag[k] = near([i.d[k * 4], i.d[k * 4 + 1], i.d[k * 4 + 2]], mid)[0]; count[tag[k]]++; } return { tag, set: mid.map((c, j) => ({ j, c: hex6(...c), n: count[j] })).filter((x) => x.n).sort((a, b) => b.n - a.n) };
  };
  const done = (i, body, back, stats) => { const d = svg(i.w, i.h, body, back); return out.svg(d, "traced", { copy: d, stats: [...stats, ["SVG size", `${tidy(d.length / 1024, 1)} KB`]] }); }; const none = () => { throw new Error("Nothing to trace at these settings. Change the darkness level or drop fewer specks."); };
  multi("picture-tracer", {
    "image-to-svg-black-and-white": ["Black and white", { level: ["Darkness level", 128, { min: 1, max: 255 }], flip: ["Trace the light parts", false], detail: DETAIL, smooth: SMOOTH, speck: SPECK, ink: ["Colour", "#000000"], clear: ["See-through back", false] }, async (o, f) => { const i = await small(f, o.detail); const l = trace((k) => (i.d[k * 4] * 0.299 + i.d[k * 4 + 1] * 0.587 + i.d[k * 4 + 2] * 0.114 < o.level) !== o.flip, i, o); if (!l.length) none(); return done(i, `<path fill="${o.ink}" fill-rule="evenodd" d="${path(l)}"/>`, o.clear ? "" : "#ffffff", [["Shapes", l.length], ["Points", l.reduce((a, p) => a + p.length, 0)]]); }],
    "image-to-colour-svg": ["Colour layers", { n: ["Colours", 6, { min: 2, max: 24 }], detail: DETAIL, smooth: SMOOTH, speck: SPECK }, async (o, f) => { const i = await small(f, o.detail); const { tag, set } = layers(i, Math.round(o.n)); let sum = 0; const body = set.map((s) => { const l = trace((k) => tag[k] === s.j, i, o); sum += l.length; return l.length ? `<path fill="${s.c}" stroke="${s.c}" stroke-width="1" stroke-linejoin="round" fill-rule="evenodd" d="${path(l)}"/>` : ""; }).join("\n"); if (!sum) none(); return done(i, body, set[0].c, [["Layers", (body.match(/<path/g) || []).length], ["Shapes", sum]]); }],
    "image-to-outline-svg": ["Outline only", { n: ["Colours to look for", 4, { min: 2, max: 16 }], thick: ["Line width", 1.5, { min: 0.2, max: 12, step: 0.1 }], ink: ["Line colour", "#0e1626"], detail: DETAIL, smooth: SMOOTH, speck: ["Drop specks under, px", 30, { min: 0, max: 500 }], clear: ["See-through back", false] }, async (o, f) => { const i = await small(f, o.detail); const { tag, set } = layers(i, Math.round(o.n)); const l = set.flatMap((s) => trace((k) => tag[k] === s.j, i, o)); if (!l.length) none(); return done(i, `<path fill="none" stroke="${o.ink}" stroke-width="${o.thick}" stroke-linejoin="round" d="${path(l)}"/>`, o.clear ? "" : "#ffffff", [["Shapes", l.length]]); }],
  }, { ask: "Trace as", noFile: "Or choose a picture" });
})();
