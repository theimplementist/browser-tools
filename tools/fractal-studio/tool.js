/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, pct, tidy, svg, canvas, pen, size } = Kit;
  const PAINT = ["Colours", "fire", [["fire", "Fire"], ["sea", "Sea"], ["grey", "Grey"], ["rainbow", "Rainbow"]]]; const INSIDE = [14, 22, 38]; const SIZE = ["Picture width, px", 480, { min: 120, max: 1200 }];
  const RAMP = { fire: [[60, 10, 20], [255, 107, 26], [255, 240, 170], [184, 72, 10]], sea: [[10, 40, 90], [47, 127, 196], [230, 245, 255], [40, 150, 160]], grey: [[40, 40, 40], [240, 240, 240]], rainbow: [[230, 60, 60], [240, 200, 50], [70, 180, 90], [60, 120, 220], [170, 80, 200]] };
  const shade = (v, set) => { const n = set.length; const p = ((v % n) + n) % n; const a = Math.floor(p) % n; const t = p - Math.floor(p); return set[a].map((c, i) => c + (set[(a + 1) % n][i] - c) * t); };
  const field = async (o, cx, cy, julia, name) => {
    const w = Math.round(o.size); const h = Math.round((w * 2) / 3); const c = canvas(w, h); const x = pen(c); const im = x.createImageData(w, h); const span = 3.3 / o.zoom; const most = Math.round(o.steps); let held = 0; const ramp = RAMP[o.paint];
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const X = cx + ((px + 0.5) / w - 0.5) * span; const Y = cy - ((py + 0.5) / h - 0.5) * span * (h / w); let a = julia ? X : 0; let b = julia ? Y : 0; const ca = julia ? o.a : X; const cb = julia ? o.b : Y; let n = 0; let p = a * a; let q = b * b;
      while (n < most && p + q <= 16) { b = 2 * a * b + cb; a = p - q + ca; p = a * a; q = b * b; n++; }
      let col = INSIDE; if (n >= most) held++; else col = shade((n + 1 - Math.log2(Math.log2(Math.max(p + q, 4)) / 2)) * 0.12, ramp); const k = (py * w + px) * 4; im.data[k] = col[0]; im.data[k + 1] = col[1]; im.data[k + 2] = col[2]; im.data[k + 3] = 255;
    }
    x.putImageData(im, 0, 0); return out.pic(c, name, { stats: [["Size", `${w} x ${h}`], ["Inside the shape", pct(held / (w * h))]] });
  };
  const VIEW = { zoom: ["Zoom", 1, { min: 0.2, max: 1e12, step: "any" }], steps: ["Steps per dot", 150, { min: 10, max: 1000 }], paint: PAINT, size: SIZE }; const INK = ["Colour", "#2f7fc4"]; const f1 = (n) => n.toFixed(1);
  multi("fractal-studio", {
    "mandelbrot-generator": ["Mandelbrot", { x: ["Centre, left to right", -0.5, { min: -3, max: 3, step: "any" }], y: ["Centre, down to up", 0, { min: -3, max: 3, step: "any" }], ...VIEW }, async (o) => ({ ...await field(o, o.x, o.y, false, "mandelbrot.png"), note: "Try centre -0.7436 and 0.1318 with zoom 500 and 400 steps." })],
    "julia-set-generator": ["Julia set", { a: ["First number", -0.8, { min: -2, max: 2, step: "any" }], b: ["Second number", 0.156, { min: -2, max: 2, step: "any" }], ...VIEW }, async (o) => ({ ...await field(o, 0, 0, true, "julia.png"), note: "Small changes to the two numbers give a very different shape." })],
    "koch-snowflake": ["Koch snowflake", { n: ["Times to repeat", 4, { min: 0, max: 7 }], ink: INK }, async (o) => { const n = Math.round(o.n); let p = [0, 1, 2].map((i) => [300 + 260 * Math.sin((i * 2 * Math.PI) / 3), 300 - 260 * Math.cos((i * 2 * Math.PI) / 3)]); for (let t = 0; t < n; t++) p = p.flatMap(([x, y], i) => { const [X, Y] = p[(i + 1) % p.length]; const dx = (X - x) / 3; const dy = (Y - y) / 3; return [[x, y], [x + dx, y + dy], [x + dx * 1.5 + dy * Math.sqrt(3) / 2, y + dy * 1.5 - dx * Math.sqrt(3) / 2], [x + dx * 2, y + dy * 2]]; }); return out.svg(svg(600, 600, `<polygon points="${p.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ")}" fill="${o.ink}"/>`), "snowflake", { stats: [["Sides", p.length.toLocaleString("en-US")], ["Edge length", `${tidy((4 / 3) ** n, 2)} times the first triangle`]] }); }],
    "sierpinski-triangle": ["Sierpinski triangle", { n: ["Times to repeat", 5, { min: 0, max: 8 }], ink: INK }, async (o) => { const n = Math.round(o.n); const H = 560 * Math.sqrt(3) / 2; let d = ""; let c = 0; const go = (x, y, s, k) => { if (!k) { c++; d += `M${x.toFixed(2)} ${y.toFixed(2)}l${s.toFixed(2)} 0l${(-s / 2).toFixed(2)} ${((-s * H) / 560).toFixed(2)}z`; return; } const m = s / 2; go(x, y, m, k - 1); go(x + m, y, m, k - 1); go(x + m / 2, y - (m * H) / 560, m, k - 1); }; go(20, 20 + H, 560, n); return out.svg(svg(600, H + 40, `<path d="${d}" fill="${o.ink}"/>`), "sierpinski", { stats: [["Triangles", c.toLocaleString("en-US")], ["Filled", pct(0.75 ** n)]] }); }],
    "fractal-tree-generator": ["Tree", { n: ["Times to branch", 9, { min: 1, max: 13 }], turn: ["Branch angle", 25, { min: 1, max: 120 }], less: ["Each branch is this much of the last, %", 75, { min: 30, max: 85 }], bark: ["Branch colour", "#6b3d1e"], leaf: ["Tip colour", "#7a9b2e"] }, async (o) => {
      const n = Math.round(o.n); const by = []; let c = 0; let [l, t, r, b] = [0, 0, 0, 0]; const go = (x, y, a, s, k) => { const X = x + s * Math.sin(a); const Y = y - s * Math.cos(a); c++; l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, Y); b = Math.max(b, Y); by[k] = `${by[k] || ""}M${f1(x)} ${f1(y)}L${f1(X)} ${f1(Y)}`; if (k + 1 < n) { const u = (o.turn * Math.PI) / 180; go(X, Y, a - u, (s * o.less) / 100, k + 1); go(X, Y, a + u, (s * o.less) / 100, k + 1); } };
      go(0, 0, 0, 130, 0); const w = r - l + 40; const h = b - t + 40; return out.svg(svg(w, h, `<g transform="translate(${f1(20 - l)} ${f1(20 - t)})" fill="none" stroke-linecap="round">${by.map((d, k) => `<path d="${d}" stroke="${k >= n - 2 && n > 2 ? o.leaf : o.bark}" stroke-width="${Math.max(0.8, 14 * 0.7 ** k).toFixed(1)}"/>`).join("")}</g>`), "tree", { stats: [["Branches", c.toLocaleString("en-US")]] });
    }],
  }, { ask: "Draw a" });
})();
