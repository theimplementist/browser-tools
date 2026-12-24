/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, ext, rename, canvas, pen, picture, draw, save } = Kit;
  const LOOKS = [["none", "Original"], ["grey", "Greyscale"], ["sepia", "Sepia"], ["noir", "Noir"], ["faded", "Faded"], ["warm", "Warm"], ["cool", "Cool"], ["negative", "Negative"], ["duo", "Two colours"], ["tint", "Tint"], ["poster", "Poster"], ["ink", "Black or white"], ["solar", "Solarise"], ["emboss", "Emboss"], ["edges", "Edges"], ["sketch", "Pencil"], ["dots", "Halftone"], ["pixels", "Pixel art"], ["comic", "Comic"], ["protan", "Red-blind view"], ["deutan", "Green-blind view"], ["tritan", "Blue-blind view"], ["mono", "No-colour view"]];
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
    if (o.grain) { let n = 1234567; each(c, (r, g, bl) => { n = (n * 1103515245 + 12345) & 0x7fffffff; const v = ((n >> 8) % 256 - 128) * (o.grain / 220); return [r + v, g + v, bl + v]; }); }
    if (o.vignette) { const x = pen(c); const v = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.hypot(w, h) / 2); v.addColorStop(0, "#0000"); v.addColorStop(1, `rgba(0,0,0,${o.vignette / 110})`); x.globalCompositeOperation = "source-atop"; x.fillStyle = v; x.fillRect(0, 0, w, h); }
    return c;
  };
  const START = { light: 0, contrast: 0, colour: 0, hue: 0, gamma: 1, blur: 0, sharp: 0, vignette: 0, grain: 0 };
  Workshop.tool("photo-filters", {
    sample: "photo",
    compare: true,
    options: [
      { id: "look", type: "select", label: "Look", value: "faded", of: LOOKS },
      { id: "c1", type: "colour", label: "Dark parts, or the tint", value: "#0e1626", show: (o) => o.look === "duo" || o.look === "tint" },
      { id: "c2", type: "colour", label: "Light parts", value: "#ffcf33", show: (o) => o.look === "duo" },
      { id: "levels", type: "range", label: "Steps of colour", min: 2, max: 12, value: 5, show: (o) => o.look === "poster" },
      { id: "cut", type: "range", label: "Cut-off", min: 5, max: 95, value: 50, unit: "%", show: (o) => o.look === "ink" },
      { id: "cell", type: "range", label: "Block size", min: 2, max: 40, value: 9, show: (o) => o.look === "pixels" || o.look === "dots" },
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
      const out = await job.each(files, async (f) => { const r = await save(paint(await picture(f), o), f.name); return { ...r, name: rename(f, o.look === "none" ? "edited" : o.look, ext(r.name)) }; });
      return { files: out };
    },
  });
})();
