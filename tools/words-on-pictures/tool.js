/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { ext, rename, canvas, pen, picture, save } = Kit;
  const wrap = (x, text, max) => { const out = []; for (const para of text.split("\n")) { let line = ""; for (const w of para.split(" ")) { const t = line ? `${line} ${w}` : w; if (line && x.measureText(t).width > max) { out.push(line); line = w; } else line = t; } out.push(line); } return out; };

  /* ---------- More jobs. Each one is: name, boxes to fill in, and how to do it. ---------- */
  const PLACES = [["tile", "All over"], ["br", "Bottom right"], ["bl", "Bottom left"], ["tr", "Top right"], ["tl", "Top left"], ["bc", "Bottom middle"], ["tc", "Top middle"], ["mc", "Middle"]];
  // Puts one mark in a place, or repeats it all over. put() draws it round the middle point.
  const stamp = (x, w, h, bw, bh, { place, tilt, fade }, put) => { x.save(); x.globalAlpha = fade / 100; const a = (tilt * Math.PI) / 180; const cos = Math.cos(a); const sin = Math.sin(a); const at = (cx, cy) => { x.save(); x.translate(cx, cy); x.rotate(a); put(x); x.restore(); };
    if (place === "tile") { const gap = Math.max(bh, Math.min(w, h) * 0.06) * 1.4; const dx = bw + gap; const dy = bh + gap; const far = Math.hypot(w, h) / 2 + dx; for (let j = -Math.ceil(far / dy); j <= far / dy; j++) for (let i = -Math.ceil(far / dx); i <= far / dx; i++) { const u = (i + (j % 2 ? 0.5 : 0)) * dx; const v = j * dy; at(w / 2 + u * cos - v * sin, h / 2 + u * sin + v * cos); } }
    else { const m = Math.min(w, h) * 0.035; const tw = Math.abs(bw * cos) + Math.abs(bh * sin); const th = Math.abs(bw * sin) + Math.abs(bh * cos); at({ l: m + tw / 2, c: w / 2, r: w - m - tw / 2 }[place[1]], { t: m + th / 2, m: h / 2, b: h - m - th / 2 }[place[0]]); } x.restore(); };
  const look = { place: ["Where", "tile", PLACES], fade: ["How solid", 45, { type: "range", min: 5, max: 100, unit: "%" }], tilt: ["Tilt", -25, { type: "range", min: -90, max: 90, unit: "°" }] };
  const MORE = {
    "bulk-watermark": ["Watermark a whole pile", { text: ["Words", "Proof {n} of {total}", { hint: "{n}, {total} and {name} change for each" }], size: ["Width of the words", 40, { type: "range", min: 5, max: 100, unit: "%" }], ink: ["Colour", "#ffffff"], ...look }, async (v, files, job) => {
      if (!v.text.trim()) throw new Error("Type some words first."); await document.fonts.load("800 40px Gabarito"); const out = await job.each(files, async (f, i) => { const img = await picture(f); const c = canvas(img.w, img.h); const x = pen(c); x.drawImage(img, 0, 0, c.width, c.height); const name = f.name.replace(/\.[^.]+$/, ""); const t = v.text.replaceAll("{total}", files.length).replaceAll("{name}", () => name).replaceAll("{n}", i + 1).trim();
        const font = (z) => `800 ${z}px Gabarito, sans-serif`; x.font = font(100); const z = Math.min((c.width * v.size) / x.measureText(t).width, c.height * 0.3); x.font = font(z); const tw = x.measureText(t).width; stamp(x, c.width, c.height, tw, z * 1.1, v, (q) => { q.font = font(z); q.textAlign = "center"; q.textBaseline = "middle"; q.lineJoin = "round"; q.lineWidth = z * 0.12; q.strokeStyle = "#0e1626"; q.strokeText(t, 0, 0); q.fillStyle = v.ink; q.fillText(t, 0, 0); }); const r = await save(c, f.name); return { ...r, name: rename(f, "marked", ext(r.name)) }; });
      return { files: out, stats: [["Pictures", String(out.length)]], note: files.length < 2 ? "Add more pictures, and they all get the same mark in one go." : "" };
    }],
    "logo-watermark": ["Put your logo on pictures", { which: ["Your logo is", "first", [["first", "The first picture"], ["last", "The last picture"]]], size: ["Logo width", 25, { type: "range", min: 3, max: 100, unit: "%" }], white: ["Make its white parts see-through", false], ...look, place: ["Where", "br", PLACES], fade: ["How solid", 80, { type: "range", min: 5, max: 100, unit: "%" }], tilt: ["Tilt", 0, { type: "range", min: -90, max: 90, unit: "°" }] }, async (v, files, job) => {
      if (files.length < 2) throw new Error("Add your logo too. Drop in the logo and every picture you want it on, all together."); const logo = v.which === "first" ? files[0] : files.at(-1); const rest = files.filter((f) => f !== logo); const g = await picture(logo); const k = Math.min(1, 2000 / Math.max(g.w, g.h)); const mark = canvas(g.w * k, g.h * k); const p = pen(mark); p.drawImage(g, 0, 0, mark.width, mark.height);
      if (v.white) { const d = p.getImageData(0, 0, mark.width, mark.height); for (let i = 0; i < d.data.length; i += 4) { const low = Math.min(d.data[i], d.data[i + 1], d.data[i + 2]); if (low > 215) d.data[i + 3] *= (255 - low) / 40; } p.putImageData(d, 0, 0); }
      const out = await job.each(rest, async (f) => { const img = await picture(f); const c = canvas(img.w, img.h); const x = pen(c); x.drawImage(img, 0, 0, c.width, c.height); let w = (c.width * v.size) / 100; let h = (w * mark.height) / mark.width; if (h > c.height * 0.9) { w *= (c.height * 0.9) / h; h = c.height * 0.9; } x.imageSmoothingQuality = "high"; stamp(x, c.width, c.height, w, h, v, (q) => q.drawImage(mark, -w / 2, -h / 2, w, h)); const r = await save(c, f.name); return { ...r, name: rename(f, "marked", ext(r.name)) }; });
      return { files: out, stats: [["Logo", logo.name], ["Pictures", String(out.length)]], note: v.white ? "" : "A PNG logo with a see-through background looks best." };
    }],
  };
  Kit.more("words-on-pictures", {
    sample: "photo",
    options: [
      { id: "how", type: "pick", label: "Style", value: "meme", of: [["meme", "Meme"], ["words", "Words"], ["bar", "Caption underneath"], ["mark", "Watermark"]] },
      { id: "top", type: "text", label: "Top line", value: "One does not simply", show: (o) => o.how === "meme" },
      { id: "bottom", type: "text", label: "Bottom line", value: "pay every month for a shrinker", show: (o) => o.how === "meme" },
      { id: "text", type: "area", label: "Words", rows: 2, value: "Made by Otto", show: (o) => o.how !== "meme" },
      { id: "tile", type: "toggle", label: "Repeat it all over", value: true, show: (o) => o.how === "mark" },
      { id: "place", type: "select", label: "Where", value: "br", of: [["tl", "Top left"], ["tc", "Top middle"], ["tr", "Top right"], ["ml", "Middle left"], ["mc", "Middle"], ["mr", "Middle right"], ["bl", "Bottom left"], ["bc", "Bottom middle"], ["br", "Bottom right"]], show: (o) => o.how === "words" || (o.how === "mark" && !o.tile) },
      { id: "size", type: "range", label: "Size", min: 2, max: 30, value: 9, unit: "%" },
      { id: "ink", type: "colour", label: "Colour", value: "#ffffff" },
      { id: "line", type: "toggle", label: "Dark outline", value: true, show: (o) => o.how !== "bar" },
      { id: "back", type: "colour", label: "Bar colour", value: "#0e1626", show: (o) => o.how === "bar" },
      { id: "fade", type: "range", label: "How solid", min: 5, max: 100, value: 45, unit: "%", show: (o) => o.how === "mark" },
      { id: "tilt", type: "range", label: "Tilt", min: -90, max: 90, value: -25, unit: "°", show: (o) => o.how === "mark" },
    ],
    async run(files, o, job) {
      const words = o.how === "meme" ? o.top + o.bottom : o.text; if (!words.trim()) throw new Error("Type some words first.");
      await document.fonts.load("800 40px Gabarito");
      const out = await job.each(files, async (f) => {
        const img = await picture(f); const w = img.w; let h = img.h; const s = (Math.min(w, h) * o.size) / 100; const font = o.how === "meme" ? `800 ${s}px Impact, "Arial Narrow", Gabarito, sans-serif` : `800 ${s}px Gabarito, sans-serif`; const m = s * 0.5; let extra = 0; let lines;
        const probe = pen(canvas(1, 1)); probe.font = font;
        if (o.how === "bar") { lines = wrap(probe, o.text, w - m * 2); extra = lines.length * s * 1.2 + m * 1.6; }
        const c = canvas(w, h + extra); const x = pen(c); x.drawImage(img, 0, 0, w, h); x.font = font; x.lineJoin = "round"; x.lineWidth = s * 0.16; x.strokeStyle = o.how === "meme" ? "#000" : "#0e1626"; x.fillStyle = o.ink;
        const put = (t, a, b) => { if (o.line && o.how !== "bar") x.strokeText(t, a, b); x.fillText(t, a, b); };
        if (o.how === "meme") {
          x.textAlign = "center"; const max = w - m * 2; x.textBaseline = "top"; wrap(x, o.top.toUpperCase(), max).forEach((t, i) => put(t, w / 2, m * 0.6 + i * s * 1.08));
          x.textBaseline = "alphabetic"; const b = wrap(x, o.bottom.toUpperCase(), max); b.forEach((t, i) => put(t, w / 2, h - m * 0.7 - (b.length - 1 - i) * s * 1.08));
        } else if (o.how === "bar") { x.fillStyle = o.back; x.fillRect(0, h, w, extra); x.fillStyle = o.ink; x.textAlign = "center"; x.textBaseline = "middle"; lines.forEach((t, i) => x.fillText(t, w / 2, h + m * 0.8 + (i + 0.5) * s * 1.2)); }
        else {
          x.globalAlpha = o.how === "mark" ? o.fade / 100 : 1; const a = o.how === "mark" ? (o.tilt * Math.PI) / 180 : 0; const L = wrap(x, o.text, w - m * 2); const tw = Math.max(...L.map((t) => x.measureText(t).width)); const th = L.length * s * 1.15; x.textBaseline = "middle";
          // Draw on its own layer, so the outline doesn't show through see-through words.
          const layer = (cx, cy, al) => { x.save(); x.translate(cx, cy); x.rotate(a); x.textAlign = al; L.forEach((t, i) => put(t, al === "left" ? -tw / 2 : al === "right" ? tw / 2 : 0, (i - (L.length - 1) / 2) * s * 1.15)); x.restore(); };
          if (o.how === "mark" && o.tile) { const dx = tw + s * 2.5; const dy = th + s * 2.5; const far = Math.hypot(w, h) / 2 + dx; const cos = Math.cos(a); const sin = Math.sin(a); for (let j = -Math.ceil(far / dy); j <= far / dy; j++) for (let i = -Math.ceil(far / dx); i <= far / dx; i++) { const u = (i + (j % 2 ? 0.5 : 0)) * dx; const v = j * dy; layer(w / 2 + u * cos - v * sin, h / 2 + u * sin + v * cos, "center"); } }
          else { const bw = Math.abs(tw * Math.cos(a)) + Math.abs(th * Math.sin(a)); const bh = Math.abs(tw * Math.sin(a)) + Math.abs(th * Math.cos(a)); layer({ l: m + bw / 2, c: w / 2, r: w - m - bw / 2 }[o.place[1]], { t: m + bh / 2, m: h / 2, b: h - m - bh / 2 }[o.place[0]], { l: "left", c: "center", r: "right" }[o.place[1]]); }
        }
        const r = await save(c, f.name); return { ...r, name: rename(f, { meme: "meme", mark: "marked", bar: "captioned", words: "words" }[o.how], ext(r.name)) };
      });
      return { files: out };
    },
  }, MORE, { by: "how" });
})();
