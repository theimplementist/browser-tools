/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, size, ext, rename, canvas, pen, picture, save, boxes } = Kit;
  const turned = (img, s, max = Infinity) => {
    const k = Math.min(1, max / Math.max(img.w, img.h)); const w = img.w * k; const h = img.h * k; const odd = s.turn % 2;
    const c = canvas(odd ? h : w, odd ? w : h); const x = pen(c); const a = (s.tilt * Math.PI) / 180;
    // Tilting leaves empty corners, so zoom in just enough to hide them.
    const zoom = Math.max((c.width * Math.cos(a) + c.height * Math.abs(Math.sin(a))) / c.width, (c.height * Math.cos(a) + c.width * Math.abs(Math.sin(a))) / c.height);
    x.translate(c.width / 2, c.height / 2); x.rotate(a); x.scale(zoom, zoom); x.scale(s.fx ? -1 : 1, s.fy ? -1 : 1); x.rotate((s.turn * Math.PI) / 2); x.drawImage(img, -w / 2, -h / 2, w, h);
    return c;
  };
  const s = {};
  /* ---------- One more thing to do to the cut-out picture. Each takes a canvas and gives one back. k is how much smaller than real size it is. ---------- */
  const sheet = (w, h, o, clear) => { const c = canvas(w, h); if (!clear) { const x = pen(c); x.fillStyle = o.paper; x.fillRect(0, 0, c.width, c.height); } return c; };
  const edges = (c, loose) => {
    const { width: w, height: h } = c; const p = pen(c).getImageData(0, 0, w, h).data; const d = [0, 1, 2, 3].map((i) => p[i]); const bare = (i) => (d[3] < 20 ? p[i + 3] < 20 + loose : p[i + 3] > 20 && Math.max(Math.abs(p[i] - d[0]), Math.abs(p[i + 1] - d[1]), Math.abs(p[i + 2] - d[2])) <= loose * 2.55); const row = (y) => { for (let x = 0; x < w; x++) if (!bare((y * w + x) * 4)) return false; return true; }; let t = 0; while (t < h && row(t)) t++; if (t === h) return null; let b = h; while (row(b - 1)) b--; const col = (x) => { for (let y = t; y < b; y++) if (!bare((y * w + x) * 4)) return false; return true; }; let l = 0; while (col(l)) l++; let r = w; while (col(r - 1)) r--; return [l, t, r - l, b - t];
  };
  const MORE = {
    skew: (c, o) => { const a = Math.tan((o.lean * Math.PI) / 180); const b = Math.tan((o.rise * Math.PI) / 180); const { width: w, height: h } = c; const n = sheet(w + Math.abs(a) * h, h + Math.abs(b) * w, o, o.clear); const x = pen(n); x.transform(1, b, -a, 1, a > 0 ? a * h : 0, b < 0 ? -b * w : 0); x.drawImage(c, 0, 0); return n; },
    shift: (c, o) => { const { width: w, height: h } = c; const n = sheet(w, h, o, o.bare); const x = pen(n); const dx = Math.round((w * o.sx) / 100); const dy = Math.round((h * o.sy) / 100); const at = o.wrap ? [-1, 0, 1] : [0]; if (o.wrap) x.clearRect(0, 0, w, h); for (const i of at) for (const j of at) x.drawImage(c, dx + i * w, dy + j * h); return n; },
    mirror: (c, o) => { const { width: w, height: h } = c; const wide = o.side === "right" || o.side === "left"; const n = canvas(wide ? w * 2 : w, wide ? h : h * 2); const x = pen(n); const first = o.side === "right" || o.side === "under"; x.drawImage(c, wide && !first ? w : 0, !wide && !first ? h : 0); x.translate(wide ? (first ? w * 2 : w) : 0, wide ? 0 : first ? h * 2 : h); x.scale(wide ? -1 : 1, wide ? 1 : -1); x.drawImage(c, 0, 0); return n; },
    tile: (c, o) => { const z = Math.min(1, 8000 / (c.width * o.across), 8000 / (c.height * o.down)); const t = z < 1 ? draw(c, c.width * z, c.height * z) : c; const { width: w, height: h } = t; const n = canvas(w * o.across, h * o.down); const x = pen(n); for (let j = 0; j < o.down; j++) for (let i = 0; i < o.across; i++) { const fx = o.flip && i % 2; const fy = o.flip && j % 2; x.setTransform(fx ? -1 : 1, 0, 0, fy ? -1 : 1, (i + (fx ? 1 : 0)) * w, (j + (fy ? 1 : 0)) * h); x.drawImage(t, 0, 0); } return n; },
    star: (c, o) => { const d = Math.min(c.width, c.height); const pts = Array.from({ length: o.points * 2 }, (_, i) => { const a = (i * Math.PI) / o.points - Math.PI / 2; const r = i % 2 ? 1 - o.deep / 100 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }); const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]); const l = Math.min(...xs); const t = Math.min(...ys); const z = d / Math.max(Math.max(...xs) - l, Math.max(...ys) - t); const w = (Math.max(...xs) - l) * z; const h = (Math.max(...ys) - t) * z; const n = sheet(w, h, o, o.clear); const x = pen(n); x.beginPath(); pts.forEach((p) => x.lineTo((p[0] - l) * z, (p[1] - t) * z)); x.closePath(); x.clip(); x.drawImage(c, (w - c.width) / 2, (h - c.height) / 2); return n; },
    wavy: (c, o) => { const { width: w, height: h } = c; const n = sheet(w, h, o, o.clear); const x = pen(n); const per = Math.min(w, h) / o.waves; const nx = Math.max(1, Math.round(w / per)); const ny = Math.max(1, Math.round(h / per)); const d = (per * o.deep) / 200; const dip = (t, k) => (d * (1 - Math.cos(t * k * 2 * Math.PI))) / 2; const go = (k, fn) => { for (let i = 0; i < k * 16; i++) x.lineTo(...fn(i / (k * 16))); }; x.beginPath(); go(nx, (t) => [d + t * (w - d * 2), d - dip(t, nx)]); go(ny, (t) => [w - d + dip(t, ny), d + t * (h - d * 2)]); go(nx, (t) => [w - d - t * (w - d * 2), h - d + dip(t, nx)]); go(ny, (t) => [d - dip(t, ny), h - d - t * (h - d * 2)]); x.closePath(); x.clip(); x.drawImage(c, 0, 0); return n; },
    pad: (c, o) => { const m = Math.min(c.width, c.height) / 100; const t = m * o.pt; const l = m * o.pl; const n = sheet(c.width + l * 2, c.height + t * 2, o, o.bare); pen(n).drawImage(c, Math.round((n.width - c.width) / 2), Math.round((n.height - c.height) / 2)); return n; },
    trim: (c, o) => { const b = edges(c, o.loose); if (!b) throw new Error("This picture is all one colour, so there would be nothing left. Turn down “How close counts as empty”."); const m = Math.round((Math.min(b[2], b[3]) * o.back) / 100); const n = canvas(b[2] + m * 2, b[3] + m * 2); const x = pen(n); const p = pen(c).getImageData(0, 0, 1, 1).data; if (m) { x.fillStyle = `rgba(${p[0]},${p[1]},${p[2]},${p[3] / 255})`; x.fillRect(0, 0, n.width, n.height); } x.clearRect(m, m, b[2], b[3]); x.drawImage(c, b[0], b[1], b[2], b[3], m, m, b[2], b[3]); return n; },
    canvas: (c, o, k) => { if (!(o.cw >= 1 && o.ch >= 1)) throw new Error("Type a width and a height."); const n = sheet(o.cw * k, o.ch * k, o, o.bare); const W = o.cw * k; const H = o.ch * k; const z = o.fit === "fill" ? Math.max(W / c.width, H / c.height) : o.fit === "inside" ? Math.min(W / c.width, H / c.height) : 1; const w = c.width * z; const h = c.height * z; pen(n).drawImage(c, (W - w) * { l: 0, c: 0.5, r: 1 }[o.spot[1]], (H - h) * { t: 0, m: 0.5, b: 1 }[o.spot[0]], w, h); return n; },
    instant: (c, o) => { const u = Math.min(c.width, c.height) / 100; const side = u * 6; const foot = u * 22; const w = c.width + side * 2; const h = c.height + side + foot; const a = (o.slant * Math.PI) / 180; const m = u * 7; const W = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)) + m * 2; const H = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)) + m * 2; const n = sheet(W, H, o, o.clear); const x = pen(n); x.translate(W / 2, H / 2); x.rotate(a); x.translate(-w / 2, -h / 2); x.shadowColor = "rgba(8,16,34,.35)"; x.shadowBlur = u * 4; x.shadowOffsetY = u * 1.2; x.fillStyle = "#fdfdfa"; x.fillRect(0, 0, w, h); x.shadowColor = "transparent"; x.drawImage(c, side, side); if (o.say.trim()) { let z = u * 10; x.font = `600 ${z}px Gabarito, sans-serif`; z *= Math.min(1, (w - side * 2) / x.measureText(o.say.trim()).width); x.font = `600 ${z}px Gabarito, sans-serif`; x.fillStyle = "#0e1626"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(o.say.trim(), w / 2, h - foot / 2); } return n; },
  };
  const NAMES = { skew: "skewed", shift: "shifted", mirror: "mirrored", tile: "tiled", star: "star", wavy: "wavy", pad: "spaced", trim: "trimmed", canvas: "canvas", instant: "instant" };
  const clears = (o) => (["skew", "star", "wavy", "instant"].includes(o.extra) ? o.clear : ["shift", "pad", "canvas"].includes(o.extra) ? o.bare && !(o.extra === "shift" && o.wrap) : false);
  // The crop, then the corners and border, then the one more thing. max keeps the picture on screen quick.
  const make = (o, max = Infinity) => {
    const k = Math.min(1, max / Math.max(s.img.w, s.img.h)); const c = turned(s.img, { ...s, tilt: o.tilt }, max); const b = s.box; let w = Math.max(1, Math.round(c.width * b.w)); let h = Math.max(1, Math.round(c.height * b.h)); if (o.corner === "circle") w = h = Math.min(w, h);
    const pad = Math.round((Math.min(w, h) * o.border) / 100); const out = canvas(w + pad * 2, h + pad * 2); const x = pen(out); const r = o.corner === "circle" ? w / 2 : o.corner === "round" ? (Math.min(w, h) * o.radius) / 100 : 0;
    if (pad) { x.fillStyle = o.ink; x.beginPath(); x.roundRect(0, 0, out.width, out.height, r ? r + pad : 0); x.fill(); }
    x.beginPath(); x.roundRect(pad, pad, w, h, r); x.clip(); x.drawImage(c, Math.round(c.width * b.x), Math.round(c.height * b.y), w, h, pad, pad, w, h); return { c: MORE[o.extra] ? MORE[o.extra](out, o, k) : out, r };
  };
  const on = (...k) => (o) => k.includes(o.extra);
  Workshop.tool("crop-and-turn", {
    sample: "photo",
    jobs: { "skew-image": { extra: "skew" }, "shift-image": { extra: "shift" }, "mirror-image": { extra: "mirror" }, "image-tiler": { extra: "tile" }, "star-shaped-image": { extra: "star" }, "wavy-edge-image": { extra: "wavy" }, "add-padding-to-image": { extra: "pad" }, "trim-empty-image-edges": { extra: "trim" }, "change-canvas-size": { extra: "canvas" }, "instant-photo-maker": { extra: "instant" } },
    options: [
      { id: "ratio", type: "pick", label: "Shape", value: 0, of: [[0, "Any"], [1, "Square"], [4 / 5, "4:5"], [16 / 9, "16:9"], [9 / 16, "9:16"], [3 / 2, "3:2"]] },
      { type: "button", label: "Turn left", half: true, press: () => { s.turn = (s.turn + 3) % 4; } },
      { type: "button", label: "Turn right", half: true, press: () => { s.turn = (s.turn + 1) % 4; } },
      { type: "button", label: "Flip sideways", half: true, press: () => { s.fx = !s.fx; } },
      { type: "button", label: "Flip upside down", half: true, press: () => { s.fy = !s.fy; } },
      { id: "tilt", type: "range", label: "Straighten", min: -20, max: 20, step: 0.5, value: 0, unit: "°", keep: false },
      { id: "corner", type: "pick", label: "Corners", value: "sharp", of: [["sharp", "Sharp"], ["round", "Rounded"], ["circle", "Circle"]] },
      { id: "radius", type: "range", label: "Roundness", min: 1, max: 50, value: 12, unit: "%", show: (o) => o.corner === "round" },
      { id: "border", type: "range", label: "Border", min: 0, max: 15, value: 0, unit: "%" },
      { id: "ink", type: "colour", label: "Border colour", value: "#ffffff", show: (o) => o.border > 0 },
      { id: "extra", type: "select", label: "One more thing", value: "none", of: [["none", "Nothing else"], ["skew", "Skew it"], ["shift", "Shift it along"], ["mirror", "Add a mirror copy"], ["tile", "Repeat it as tiles"], ["star", "Cut a star"], ["wavy", "Wavy edges"], ["pad", "Add space around it"], ["trim", "Trim empty edges"], ["canvas", "Change the canvas size"], ["instant", "Instant photo"]] },
      { id: "lean", type: "range", label: "Lean sideways", min: -45, max: 45, value: 15, unit: "°", show: on("skew") }, { id: "rise", type: "range", label: "Slope up or down", min: -45, max: 45, value: 0, unit: "°", show: on("skew") },
      { id: "sx", type: "range", label: "Along", min: -100, max: 100, value: 30, unit: "%", show: on("shift") }, { id: "sy", type: "range", label: "Down", min: -100, max: 100, value: 0, unit: "%", show: on("shift") }, { id: "wrap", type: "toggle", label: "Bring it back in the other side", value: true, show: on("shift") },
      { id: "side", type: "pick", label: "Put the copy", value: "right", of: [["right", "Right"], ["left", "Left"], ["under", "Below"], ["over", "Above"]], show: on("mirror") },
      { id: "across", type: "range", label: "Across", min: 1, max: 12, value: 3, show: on("tile") }, { id: "down", type: "range", label: "Down", min: 1, max: 12, value: 3, show: on("tile") }, { id: "flip", type: "toggle", label: "Flip every other one", value: false, show: on("tile") },
      { id: "points", type: "range", label: "Points", min: 3, max: 24, value: 5, show: on("star") }, { id: "waves", type: "range", label: "Waves on the short side", min: 2, max: 30, value: 10, show: on("wavy") }, { id: "deep", type: "range", label: "How deep", min: 5, max: 90, value: 50, unit: "%", show: on("star", "wavy") },
      { id: "pl", type: "range", label: "Left and right", min: 0, max: 100, value: 10, unit: "%", show: on("pad") }, { id: "pt", type: "range", label: "Top and bottom", min: 0, max: 100, value: 10, unit: "%", show: on("pad") },
      { id: "loose", type: "range", label: "How close counts as empty", min: 0, max: 40, value: 6, unit: "%", show: on("trim") }, { id: "back", type: "range", label: "Leave this much space", min: 0, max: 30, value: 0, unit: "%", show: on("trim") },
      { id: "cw", type: "number", label: "Width", min: 1, max: 8000, value: 1200, unit: "px", half: true, show: on("canvas") }, { id: "ch", type: "number", label: "Height", min: 1, max: 8000, value: 1200, unit: "px", half: true, show: on("canvas") }, { id: "fit", type: "pick", label: "The picture", value: "inside", of: [["inside", "Fits inside"], ["fill", "Fills it"], ["same", "Keeps its size"]], show: on("canvas") }, { id: "spot", type: "select", label: "Where", value: "mc", of: [["tl", "Top left"], ["tc", "Top middle"], ["tr", "Top right"], ["ml", "Middle left"], ["mc", "Middle"], ["mr", "Middle right"], ["bl", "Bottom left"], ["bc", "Bottom middle"], ["br", "Bottom right"]], show: on("canvas") },
      { id: "say", type: "text", label: "Words on it", value: "Best day ever", show: on("instant") }, { id: "slant", type: "range", label: "Tilt", min: -20, max: 20, value: -4, unit: "°", show: on("instant") },
      { id: "clear", type: "toggle", label: "See-through background", value: true, show: on("skew", "star", "wavy", "instant") }, { id: "bare", type: "toggle", label: "See-through space", value: false, show: (o) => on("pad", "canvas")(o) || (o.extra === "shift" && !o.wrap) },
      { id: "paper", type: "colour", label: "Background colour", value: "#ffffff", show: (o) => (on("skew", "star", "wavy", "instant")(o) && !o.clear) || (on("pad", "canvas")(o) && !o.bare) || (o.extra === "shift" && !o.wrap && !o.bare) },
    ],
    async stage(host, [f], o) {
      const img = await picture(f); Object.assign(s, { turn: 0, fx: false, fy: false, img, box: o.extra === "none" ? { x: 0.08, y: 0.08, w: 0.84, h: 0.84 } : { x: 0, y: 0, w: 1, h: 1 } }); o.tilt = 0;
      await document.fonts.load("600 40px Gabarito").catch(() => {}); const info = el("p", { class: "note" }); let tool; let due; const end = el("section", { class: "edit" }, el("h3", {}, "What you’ll get"), el("div", { class: "one" })); const look = () => { due = 0; end.hidden = o.extra === "none"; if (end.hidden) return; try { const { c } = make(o, 900); c.className = "see-through"; c.setAttribute("role", "img"); c.setAttribute("aria-label", "The finished picture"); end.lastChild.replaceChildren(c); } catch (e) { end.lastChild.replaceChildren(el("p", { class: "note" }, e.message)); } }; const soon = () => { due ||= setTimeout(look, 30); };
      const read = () => { const odd = s.turn % 2; info.textContent = `${Math.max(1, Math.round((odd ? img.h : img.w) * s.box.w))} × ${Math.max(1, Math.round((odd ? img.w : img.h) * s.box.h))} pixels`; soon(); };
      const show = () => {
        s.tilt = o.tilt; host.replaceChildren(); const view = turned(img, s, 1100);
        tool = boxes(host, view, { list: [s.box], one: true, look: "crop", ratio: o.corner === "circle" ? 1 : o.ratio || null, onchange: read });
        host.append(info, end); end.hidden = o.extra === "none"; read();
      };
      show();
      return {
        changed(v, p) { const b = s.box; if (p.id === "extra" && v.extra !== "none" && b.x === 0.08 && b.w === 0.84 && b.h === 0.84) { Object.assign(b, { x: 0, y: 0, w: 1, h: 1 }); show(); } soon(); if (!p.id || p.id === "tilt") show(); if (p.id === "ratio" || p.id === "corner") { show(); if (v.ratio || v.corner === "circle") tool.ratio(v.corner === "circle" ? 1 : v.ratio); } },
        shown() { if (o.ratio || o.corner === "circle") tool.ratio(o.corner === "circle" ? 1 : o.ratio); },
      };
    },
    async run([f], o) {
      await document.fonts.load("600 40px Gabarito").catch(() => {}); const { c: out, r } = make(o);
      const res = await save(out, f.name, r || clears(o) ? "png" : undefined);
      return { files: [{ ...res, name: rename(f, o.extra === "none" ? "cropped" : NAMES[o.extra], ext(res.name)) }], stats: [["Size", `${out.width} × ${out.height}`], ["File", size(res.blob.size)]], note: (r || clears(o)) && /jpe?g/i.test(f.name) ? "Saved as a PNG, because a JPG can’t have see-through parts." : "" };
    },
  });
})();
