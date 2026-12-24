/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { ext, rename, canvas, pen, picture, save } = Kit;
  const wrap = (x, text, max) => { const out = []; for (const para of text.split("\n")) { let line = ""; for (const w of para.split(" ")) { const t = line ? `${line} ${w}` : w; if (line && x.measureText(t).width > max) { out.push(line); line = w; } else line = t; } out.push(line); } return out; };
  Workshop.tool("words-on-pictures", {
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
  });
})();
