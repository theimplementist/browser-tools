/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { base, canvas, pen, picture, draw, blob } = Kit;
  Workshop.tool("image-joiner", {
    sample: ["photo", "photo2", "photo3"],
    options: [
      { id: "how", type: "pick", label: "Layout", value: "row", of: [["row", "Side by side"], ["stack", "In a stack"], ["grid", "Grid"], ["sprite", "Sprite sheet"], ["diff", "Spot the difference"]] },
      { id: "cols", type: "range", label: "Columns", min: 1, max: 12, value: 2, show: (o) => o.how === "grid" || o.how === "sprite" },
      { id: "names", type: "toggle", label: "Names underneath", value: false, show: (o) => o.how === "grid" },
      { id: "gap", type: "range", label: "Gap", min: 0, max: 100, value: 16, unit: " px", show: (o) => o.how !== "diff" },
      { id: "edge", type: "toggle", label: "Gap around the outside", value: true, show: (o) => o.how !== "diff" && o.how !== "sprite" },
      { id: "clear", type: "toggle", label: "See-through gaps", value: false, show: (o) => o.how !== "diff" },
      { id: "back", type: "colour", label: "Gap colour", value: "#ffffff", show: (o) => !o.clear && o.how !== "diff" },
      { type: "button", label: "Reverse the order", press: (o) => { o.flip = !o.flip; } },
    ],
    async run(files, o, job) {
      const list = o.flip ? [...files].reverse() : files; const im = await job.each(list, (f) => picture(f)); const gap = o.gap;
      if (o.how === "diff") {
        const [a, b] = im; const w = a.w; const h = a.h; const ca = draw(a); const cb = draw(b, w, h); const x = pen(ca); const p = x.getImageData(0, 0, w, h); const q = pen(cb).getImageData(0, 0, w, h).data; let n = 0;
        for (let i = 0; i < p.data.length; i += 4) { const d = Math.abs(p.data[i] - q[i]) + Math.abs(p.data[i + 1] - q[i + 1]) + Math.abs(p.data[i + 2] - q[i + 2]); if (d > 48) { n++; p.data[i] = 255; p.data[i + 1] = 60; p.data[i + 2] = 0; } else { const g = 170 + (p.data[i] + p.data[i + 1] + p.data[i + 2]) / 9; p.data[i] = p.data[i + 1] = p.data[i + 2] = g; } p.data[i + 3] = 255; }
        x.putImageData(p, 0, 0); const pc = (n / (w * h)) * 100;
        return { files: [{ name: "differences.png", blob: await blob(ca) }], stats: [["Different", n ? `${pc < 0.1 ? "under 0.1" : pc.toFixed(1)}%` : "Nothing"]], note: `${a.w !== b.w || a.h !== b.h ? "The two pictures are different sizes, so the second was stretched to match. " : ""}${im.length > 2 ? "Only the first two are compared. " : ""}Changed parts are orange.` };
      }
      const at = []; let w = 0; let h = 0; let label = 0; const out = gap * (o.edge && o.how !== "sprite" ? 1 : 0);
      if (o.how === "row") { const t = Math.max(...im.map((i) => i.h)); let x = out; im.forEach((i) => { const iw = Math.round((i.w * t) / i.h); at.push([x, out, iw, t]); x += iw + gap; }); w = x - gap + out; h = t + out * 2; }
      else if (o.how === "stack") { const t = Math.max(...im.map((i) => i.w)); let y = out; im.forEach((i) => { const ih = Math.round((i.h * t) / i.w); at.push([out, y, t, ih]); y += ih + gap; }); h = y - gap + out; w = t + out * 2; }
      else {
        const cw = Math.max(...im.map((i) => i.w)); const ch = Math.max(...im.map((i) => i.h)); const cols = Math.min(o.cols, im.length); label = o.how === "grid" && o.names ? Math.round(cw * 0.075) : 0;
        im.forEach((i, n) => { const k = o.how === "sprite" ? 1 : Math.min(cw / i.w, ch / i.h); const x = out + (n % cols) * (cw + gap); const y = out + Math.floor(n / cols) * (ch + label + gap); const iw = Math.round(i.w * k); const ih = Math.round(i.h * k); at.push(o.how === "sprite" ? [x, y, iw, ih] : [x + Math.round((cw - iw) / 2), y + Math.round((ch - ih) / 2), iw, ih, x + cw / 2, y + ch]); });
        w = out * 2 + cols * cw + (cols - 1) * gap; const rows = Math.ceil(im.length / cols); h = out * 2 + rows * (ch + label) + (rows - 1) * gap;
      }
      // Phones take huge photos. Shrink the whole sheet if a browser can't draw it.
      const k = Math.min(1, 16000 / w, 16000 / h, Math.sqrt(2e8 / (w * h))); const c = canvas(w * k, h * k); const x = pen(c); x.scale(k, k);
      if (!o.clear) { x.fillStyle = o.back; x.fillRect(0, 0, w, h); }
      im.forEach((i, n) => { const [a, b, iw, ih, mx, my] = at[n]; x.drawImage(i, a, b, iw, ih); if (label) { x.fillStyle = "#0e1626"; x.font = `500 ${label * 0.6}px Onest, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(list[n].name, mx, my + label / 2, w / Math.min(o.cols, im.length) - 8); } });
      const css = o.how === "sprite" ? `.sprite { background: url("sprites.png") no-repeat; display: inline-block; }\n${im.map((i, n) => `.sprite-${base(list[n].name).toLowerCase().replace(/[^a-z0-9]+/g, "-")} { width: ${i.w}px; height: ${i.h}px; background-position: -${at[n][0]}px -${at[n][1]}px; }`).join("\n")}` : null;
      if (css && k < 1) throw new Error("These pictures are too big for one sprite sheet. Shrink them first.");
      const name = o.how === "sprite" ? "sprites.png" : "joined.png";
      return { files: [{ name, blob: await blob(c) }], stats: [["Size", `${c.width} × ${c.height}`]], ...(css && { text: css, mono: true }) };
    },
  });
})();
