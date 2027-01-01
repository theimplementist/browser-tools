/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { rename, canvas, pen, picture, blob } = Kit;
  const BACKS = [["sky", "Sky"], ["sun", "Sunny"], ["orange", "Orange"], ["ink", "Ink"], ["dusk", "Sunset"], ["sea", "Sea"], ["dots", "Dots"], ["own", "My colour"], ["none", "Clear"]];
  const wall = (x, w, h, o) => {
    if (o.back === "none") return;
    const flatOnes = { sky: "#bfe0ff", sun: "#ffcf33", orange: "#ff6b1a", ink: "#0e1626", own: o.own, dots: "#bfe0ff" };
    if (flatOnes[o.back]) x.fillStyle = flatOnes[o.back];
    else { const g = x.createLinearGradient(0, 0, w, h); (o.back === "dusk" ? ["#ffcf33", "#ff6b1a", "#c8371f"] : ["#d8f3ee", "#5cb8d6", "#14507f"]).forEach((c, i) => g.addColorStop(i / 2, c)); x.fillStyle = g; }
    x.fillRect(0, 0, w, h);
    if (o.back === "dots") { x.fillStyle = "#8fc6f8"; const s = Math.max(w, h) / 28; for (let y = s / 2, r = 0; y < h + s; y += s, r++) for (let i = (r % 2) * (s / 2); i < w + s; i += s) { x.beginPath(); x.arc(i, y, s * 0.16, 0, 7); x.fill(); } }
  };

  /* ---------- More jobs. Each one is: name, boxes to fill in, and how to do it. ---------- */
  const SOLID = BACKS.filter((b) => b[0] !== "none"); const scene = { back: ["Background", "sky", SOLID], own: ["My colour", "#e8443a", { show: (v) => v.back === "own" }] };
  const wrap = (x, t, max) => { const out = []; for (const para of t.split("\n")) { let l = ""; for (const w of para.split(/\s+/)) { const n = l ? `${l} ${w}` : w; if (l && x.measureText(n).width > max) { out.push(l); l = w; } else l = n; } out.push(l); } return out; };
  // Writes words as big as fit in a box, and says how tall they came out.
  const type = (x, t, px, py, w, h, most, align, ink, weight = 800) => { let z = most; let l; for (;;) { x.font = `${weight} ${z}px Gabarito, sans-serif`; l = wrap(x, t, w); if ((l.length * z * 1.12 <= h && l.every((q) => x.measureText(q).width <= w)) || z < 10) break; z *= 0.94; } x.fillStyle = ink; x.textAlign = align; x.textBaseline = "alphabetic"; const top = py + (h - l.length * z * 1.12) / 2; l.forEach((q, i) => x.fillText(q, px, top + i * z * 1.12 + z * 0.88)); };
  const inkOn = (x, px, py) => { const [r, g, b] = x.getImageData(Math.round(px), Math.round(py), 1, 1).data; return 0.299 * r + 0.587 * g + 0.114 * b > 120 ? "#0e1626" : "#ffffff"; };
  const phone = (x, img, px, py, w) => { const b = w * 0.035; const iw = w - b * 2; const ih = (iw * img.h) / img.w; const r = w * 0.13; x.save(); x.shadowColor = "rgba(8,16,34,.35)"; x.shadowBlur = w * 0.08; x.shadowOffsetY = w * 0.03; x.fillStyle = "#12161e"; x.beginPath(); x.roundRect(px, py, w, ih + b * 2, r); x.fill(); x.shadowColor = "transparent"; x.beginPath(); x.roundRect(px + b, py + b, iw, ih, r - b); x.clip(); x.drawImage(img, px + b, py + b, iw, ih); x.restore(); };
  const set = (label, sizes, tell) => [label, { ...(sizes.length > 1 && { size: ["Size", sizes[0][0], sizes] }), caps: ["Words, one line for each screenshot", "Very small mugs\nOne sip at a time\nNo washing up, almost", { rows: 4 }], where: ["Words go", "top", [["top", "Above the screen"], ["bottom", "Below the screen"]]], frame: ["Phone frame", true], off: ["Let the screen run off the edge", false], ...scene, as: ["Save as", "jpg", [["jpg", "JPG"], ["png", "PNG"]]] }, async (v, files, job) => {
    if (!files.length) throw new Error("Add a screenshot first."); await document.fonts.load("800 40px Gabarito"); const size = v.size || sizes[0][0]; const [w, h] = size.split("x").map(Number); const caps = v.caps.split("\n").map((t) => t.trim());
    const out = await job.each(files, async (f, i) => {
      const img = await picture(f); const c = canvas(w, h); const x = pen(c); wall(x, w, h, v); const t = caps[i] || ""; const room = t ? h * 0.2 : h * 0.04; const low = v.where === "bottom"; const m = h * 0.03; const free = h - room - m; const edge = v.frame ? 0.035 : 0; const tall = (q) => (q * (1 - edge * 2) * img.h) / img.w + q * edge * 2; let pw = w * 0.82; if (!v.off && tall(pw) > free) pw *= free / tall(pw); const ph = tall(pw); const px = (w - pw) / 2; const py = low ? (v.off ? Math.min(m, h - room - ph) : m + (free - ph) / 2) : v.off ? Math.max(room, 0) : room + (free - ph) / 2;
      if (v.frame) phone(x, img, px, py, pw); else { x.save(); x.beginPath(); x.roundRect(px, py, pw, ph, pw * 0.05); x.clip(); x.drawImage(img, px, py, pw, ph); x.restore(); }
      if (t) { const top = low ? h - room : 0; type(x, t, w / 2, top + room * 0.16, w * 0.86, room * 0.68, w * 0.1, "center", inkOn(x, w * 0.03, top + room / 2)); }
      return { name: `${String(i + 1).padStart(2, "0")}-${size}.${v.as}`, blob: v.as === "jpg" ? await blob(c, "image/jpeg", 0.94) : await blob(c), note: `${w} × ${h}` };
    });
    return { files: out, stats: [["Screenshots", String(out.length)], ["Size", `${w} × ${h}`]], note: tell(out.length, v) };
  }];
  const MORE = {
    "app-store-screenshots": set("Screenshots for the App Store", [["1320x2868", "Large phone, 1320 × 2868"], ["1290x2796", "Large phone, 1290 × 2796"], ["1260x2736", "Large phone, 1260 × 2736"], ["1206x2622", "Medium phone, 1206 × 2622"], ["1179x2556", "Medium phone, 1179 × 2556"], ["2064x2752", "13-inch tablet, 2064 × 2752"], ["2048x2732", "13-inch tablet, 2048 × 2732"]], (n, v) => `${n > 10 ? "The store takes 10 screenshots at most, so leave some out. " : ""}${v.as === "png" ? "If the store says your picture has see-through parts, save it as a JPG. " : ""}Check the sizes your store asks for before you send them. They change.`),
    "play-store-screenshots": set("Screenshots for Google Play", [["1080x1920", "Phone, 1080 × 1920"]], (n) => (n < 2 ? "The store asks for at least 2 screenshots, so add another." : n > 8 ? "The store takes 8 screenshots at most, so leave some out." : "Between 2 and 8 is what the store asks for, so this set fits.")),
    "feature-graphic-maker": ["Wide store banner, 1024 × 500", { title: ["Big words", "Very small mugs"], sub: ["Small words", "One sip at a time"], phone: ["Show the screenshot", true], tilt: ["Tilt the phone", 8, { type: "range", min: -20, max: 20, unit: "°", show: (v) => v.phone }], ...scene }, async (v, [f]) => {
      if (!v.title.trim() && !v.sub.trim()) throw new Error("Type some words first."); await document.fonts.load("800 40px Gabarito"); const w = 1024; const h = 500; const c = canvas(w, h); const x = pen(c); wall(x, w, h, v); const ink = inkOn(x, 20, h / 2); const on = v.phone && f; if (on) { const img = await picture(f); const wide = img.w > img.h; const pw = wide ? 440 : 270; const ph = ((pw * 0.93) * img.h) / img.w + pw * 0.07; x.save(); x.translate(780, wide ? h / 2 : Math.max(h / 2, 70 + ph / 2)); x.rotate((v.tilt * Math.PI) / 180); phone(x, img, -pw / 2, -ph / 2, pw); x.restore(); }
      const tw = on ? 470 : 880; const px = on ? 60 : w / 2; const al = on ? "left" : "center"; const both = v.title.trim() && v.sub.trim(); if (v.title.trim()) type(x, v.title.trim(), px, both ? 90 : 100, tw, both ? 220 : 300, 92, al, ink); if (v.sub.trim()) type(x, v.sub.trim(), px, both ? 320 : 100, tw, both ? 90 : 300, 36, al, ink, 500);
      return { files: [{ name: "feature-graphic.jpg", blob: await blob(c, "image/jpeg", 0.94) }, { name: "feature-graphic.png", blob: await blob(c) }], stats: [["Size", "1024 × 500"]], note: "Keep the important words away from the edges, because stores sometimes cut them." };
    }],
  };
  Kit.more("screenshot-framer", {
    sample: "photo",
    options: [
      { id: "frame", type: "pick", label: "Frame", value: "mac", of: [["mac", "Mac window"], ["win", "Windows"], ["web", "Browser"], ["phone", "Phone"], ["laptop", "Laptop"], ["none", "No frame"]] },
      { id: "title", type: "text", label: "Title or address", value: "otto.example", show: (o) => ["mac", "win", "web"].includes(o.frame) },
      { id: "dark", type: "toggle", label: "Dark frame", value: false, show: (o) => o.frame !== "none" && o.frame !== "laptop" && o.frame !== "phone" },
      { id: "back", type: "pick", label: "Background", value: "sky", of: BACKS },
      { id: "own", type: "colour", label: "My colour", value: "#e8443a", show: (o) => o.back === "own" },
      { id: "pad", type: "range", label: "Space around it", min: 0, max: 30, value: 9, unit: "%" },
      { id: "round", type: "range", label: "Round corners", min: 0, max: 40, value: 14, show: (o) => !["phone", "laptop"].includes(o.frame) },
      { id: "shadow", type: "range", label: "Shadow", min: 0, max: 100, value: 45, unit: "%" },
      { id: "shape", type: "pick", label: "Shape", value: 0, of: [[0, "Fits the picture"], [16 / 9, "16:9"], [1, "Square"], [4 / 5, "4:5"]] },
    ],
    async run(files, o, job) {
      let last = ""; const out = await job.each(files, async (f) => {
      const img = await picture(f); let iw = img.w; let ih = img.h; const k0 = Math.max(1, 900 / Math.max(iw, ih)); iw *= k0; ih *= k0;
      const u = Math.max(iw, ih) / 1000; const dark = o.dark; const bar = { mac: 44, win: 44, web: 92 }[o.frame] || 0; const face = dark ? "#23272f" : "#f2f4f7"; const text = dark ? "#e8ebf0" : "#3a4250";
      let fw = iw; let fh = ih + bar * u; let ox = 0; let oy = bar * u;
      if (o.frame === "phone") { const b = 26 * u * (iw / ih < 0.8 ? 1 : 1.2); fw = iw + b * 2; fh = ih + b * 2; ox = oy = b; }
      if (o.frame === "laptop") { const b = 22 * u; fw = iw + b * 2 + 200 * u; fh = ih + b * 2 + 54 * u; ox = b + 100 * u; oy = b; }
      const pad = (Math.max(fw, fh) * o.pad) / 100; let w = fw + pad * 2; let h = fh + pad * 2;
      if (o.shape) { if (w / h < o.shape) w = h * o.shape; else h = w / o.shape; }
      const c = canvas(w, h); const x = pen(c); wall(x, c.width, c.height, o);
      x.translate((w - fw) / 2, (h - fh) / 2); const r = o.frame === "phone" ? Math.min(iw, ih) * 0.1 + ox : o.round * u;
      const shade = () => { x.shadowColor = `rgba(8,16,34,${o.shadow / 130})`; x.shadowBlur = 60 * u; x.shadowOffsetY = 24 * u; }; const bare = () => { x.shadowColor = "transparent"; };
      const type = (s, a, b, max, size = 15, align = "center") => { x.fillStyle = text; x.font = `500 ${size * u}px Onest, sans-serif`; x.textAlign = align; x.textBaseline = "middle"; let t = s; while (t.length > 1 && x.measureText(t).width > max) t = `${t.slice(0, -2)}…`; x.fillText(t, a, b); };
      if (o.frame === "laptop") {
        const sw = iw + 44 * u; shade(); x.fillStyle = "#1a1e26"; x.beginPath(); x.roundRect(100 * u, 0, sw, ih + 44 * u, [22 * u, 22 * u, 0, 0]); x.fill();
        x.fillStyle = "#c9d1db"; x.beginPath(); x.roundRect(0, ih + 44 * u, fw, 34 * u, [4 * u, 4 * u, 30 * u, 30 * u]); x.fill(); bare(); x.fillStyle = "#9aa5b3"; x.beginPath(); x.roundRect(fw / 2 - 80 * u, ih + 44 * u, 160 * u, 12 * u, [0, 0, 12 * u, 12 * u]); x.fill(); x.drawImage(img, ox, oy, iw, ih);
      } else if (o.frame === "phone") {
        shade(); x.fillStyle = "#12161e"; x.beginPath(); x.roundRect(0, 0, fw, fh, r); x.fill(); bare(); x.save(); x.beginPath(); x.roundRect(ox, oy, iw, ih, r - ox); x.clip(); x.drawImage(img, ox, oy, iw, ih); x.restore();
        x.fillStyle = "#12161e"; const nw = Math.min(iw, ih) * 0.28; x.beginPath(); x.roundRect(fw / 2 - nw / 2, oy + 14 * u, nw, nw * 0.27, nw); x.fill();
      } else {
        shade(); x.fillStyle = bar ? face : "#fff"; x.beginPath(); x.roundRect(0, 0, fw, fh, r); if (bar || !/png|webp|svg/i.test(f.name)) x.fill(); bare(); x.save(); x.beginPath(); x.roundRect(0, 0, fw, fh, r); x.clip(); x.drawImage(img, ox, oy, iw, ih); x.restore();
        if (o.frame === "mac" || o.frame === "web") ["#ff5f57", "#febc2e", "#28c840"].forEach((q, i) => { x.fillStyle = q; x.beginPath(); x.arc((26 + i * 22) * u, 22 * u, 7 * u, 0, 7); x.fill(); });
        if (o.frame === "mac") type(o.title, fw / 2, 23 * u, fw - 220 * u);
        if (o.frame === "win") { type(o.title, 18 * u, 23 * u, fw - 190 * u, 15, "left"); x.strokeStyle = text; x.lineWidth = 1.6 * u; const y = 22 * u; const s = 6 * u; const a = fw - 118 * u; const b = fw - 72 * u; const q = fw - 26 * u; x.beginPath(); x.moveTo(a - s, y); x.lineTo(a + s, y); x.rect(b - s, y - s, s * 2, s * 2); x.moveTo(q - s, y - s); x.lineTo(q + s, y + s); x.moveTo(q + s, y - s); x.lineTo(q - s, y + s); x.stroke(); }
        if (o.frame === "web") { x.fillStyle = dark ? "#343a45" : "#fff"; x.beginPath(); x.roundRect(92 * u, 8 * u, 210 * u, 40 * u, [12 * u, 12 * u, 0, 0]); x.fill(); x.fillRect(0, 44 * u, fw, 48 * u); type(o.title, 110 * u, 27 * u, 170 * u, 14, "left"); x.fillStyle = dark ? "#23272f" : "#edf0f4"; x.beginPath(); x.roundRect(24 * u, 51 * u, fw - 48 * u, 33 * u, 17 * u); x.fill(); type(o.title, 46 * u, 69 * u, fw - 100 * u, 15, "left"); }
      }
      last = `${c.width} × ${c.height}`; return { name: rename(f, "framed", "png"), blob: await blob(c), note: last }; });
      return { files: out, ...(out.length === 1 && { stats: [["Size", last]] }) };
    },
  }, MORE);
})();
