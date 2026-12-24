/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { base, ext, canvas, pen, picture, save } = Kit;
  Workshop.tool("image-slicer", {
    sample: "photo",
    options: [
      { id: "cols", type: "range", label: "Across", min: 1, max: 12, value: 3 },
      { id: "rows", type: "range", label: "Down", min: 1, max: 12, value: 2 },
      { id: "square", type: "toggle", label: "Make square pieces", hint: "Trims the edges to fit", value: false },
    ],
    async run([f], o, job) {
      const img = await picture(f); let w = img.w; let h = img.h; let l = 0; let t = 0;
      if (o.square) { const s = Math.floor(Math.min(w / o.cols, h / o.rows)); l = Math.floor((w - s * o.cols) / 2); t = Math.floor((h - s * o.rows) / 2); w = s * o.cols; h = s * o.rows; }
      if (w < o.cols || h < o.rows) throw new Error("This picture is too small to cut that many times.");
      const spots = []; for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) spots.push([r, c]);
      const files = await job.each(spots, async ([r, c]) => {
        const a = Math.round((c * w) / o.cols); const b = Math.round(((c + 1) * w) / o.cols); const y = Math.round((r * h) / o.rows); const z = Math.round(((r + 1) * h) / o.rows);
        const p = canvas(b - a, z - y); pen(p).drawImage(img, l + a, t + y, b - a, z - y, 0, 0, b - a, z - y); const out = await save(p, f.name); return { ...out, name: `${base(f.name)}-row${r + 1}-col${c + 1}.${ext(out.name)}` };
      });
      return { files, stats: [["Pieces", String(files.length)], ["Each one", `${Math.round(w / o.cols)} × ${Math.round(h / o.rows)}`]] };
    },
  });
})();
