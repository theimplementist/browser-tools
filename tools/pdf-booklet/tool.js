/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { rename, many, pen, pdf, newPdf, savePdf, pdfView, pageShot, upright } = Kit;
  const PAPER = { a4: [595.28, 841.89], letter: [612, 792], a5: [419.53, 595.28], a3: [841.89, 1190.55], legal: [612, 1008] };
  Workshop.tool("pdf-booklet", {
    sample: "pdf",
    jobs: { "pdf-booklet": { how: "book" }, "pdf-n-up": { how: "many" }, "pdf-resize": { how: "resize" }, "pdf-margins": { how: "margin" }, "pdf-crop": { how: "crop" }, "pdf-flip": { how: "flip" } },
    options: [
      { id: "how", type: "pick", label: "What to make", value: "book", of: [["book", "A foldable booklet"], ["many", "Several on a sheet"], ["resize", "A new page size"], ["margin", "Wider margins"], ["crop", "Trimmed edges"], ["flip", "Mirrored pages"]] },
      { id: "way", type: "pick", label: "Mirror", value: "side", of: [["side", "Left to right"], ["up", "Top to bottom"], ["both", "Both"]], show: (o) => o.how === "flip" },
      { id: "n", type: "pick", label: "Pages on a sheet", value: 4, of: [[2, "2"], [4, "4"], [6, "6"], [9, "9"], [16, "16"]], show: (o) => o.how === "many" },
      { id: "paper", type: "pick", label: "Paper", value: "a4", of: [["a4", "A4"], ["letter", "Letter"], ["a5", "A5"], ["a3", "A3"], ["legal", "Legal"]], show: (o) => ["book", "many", "resize"].includes(o.how) },
      { id: "gap", type: "range", label: "Gap", min: 0, max: 20, value: 5, unit: " mm", show: (o) => o.how === "many" || o.how === "book" },
      { id: "line", type: "toggle", label: "Line around each page", value: true, show: (o) => o.how === "many" },
      { id: "add", type: "range", label: "Add on every side", min: 1, max: 60, value: 15, unit: " mm", show: (o) => o.how === "margin" },
      { id: "auto", type: "toggle", label: "Find the white edges for me", value: true, show: (o) => o.how === "crop" },
      { id: "t", type: "number", label: "Top", min: 0, value: 10, unit: "mm", half: true, show: (o) => o.how === "crop" && !o.auto }, { id: "b", type: "number", label: "Bottom", min: 0, value: 10, unit: "mm", half: true, show: (o) => o.how === "crop" && !o.auto },
      { id: "l", type: "number", label: "Left", min: 0, value: 10, unit: "mm", half: true, show: (o) => o.how === "crop" && !o.auto }, { id: "r", type: "number", label: "Right", min: 0, value: 10, unit: "mm", half: true, show: (o) => o.how === "crop" && !o.auto },
    ],
    async run([f], o, job) {
      const src = await pdf(f); const MM = 2.8346; const n = src.getPageCount(); const name = (t) => rename(f, t, "pdf");
      if (o.how === "crop") {
        const view = o.auto ? await pdfView(f) : null;
        for (const [i, p] of src.getPages().entries()) {
          job.progress((i + 1) / n); const u = upright(p); let e;
          if (o.auto) { const c = await pageShot(view, i + 1, 1, 900); const d = pen(c).getImageData(0, 0, c.width, c.height).data; let l = c.width; let t = c.height; let r = -1; let b = -1; for (let k = 0, a = 0; a < d.length; a += 4, k++) if (d[a] < 244 || d[a + 1] < 244 || d[a + 2] < 244) { const x = k % c.width; const y = (k / c.width) | 0; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; } if (r < 0) continue; const s = u.w / c.width; const pad = 14; e = { l: Math.max(0, l * s - pad), t: Math.max(0, t * s - pad), r: Math.max(0, u.w - (r + 1) * s - pad), b: Math.max(0, u.h - (b + 1) * s - pad) }; }
          else e = { l: (o.l || 0) * MM, r: (o.r || 0) * MM, t: (o.t || 0) * MM, b: (o.b || 0) * MM };
          if (e.l + e.r > u.w - 10 || e.t + e.b > u.h - 10) throw new Error(`That trims page ${i + 1} away completely. Use smaller numbers.`); const a = u.at(e.l, e.b); const z = u.at(u.w - e.r, u.h - e.t); p.setCropBox(Math.min(a.x, z.x), Math.min(a.y, z.y), Math.abs(a.x - z.x), Math.abs(a.y - z.y));
        }
        return { files: [await savePdf(src, name("trimmed"))], note: "Trimming hides the edges but doesn’t delete what was there. To remove something for good, use PDF Blackout." };
      }
      const out = await newPdf(); const pg = [];
      for (const [i, p] of src.getPages().entries()) { job.progress((i / n) * 0.7); const b = p.getCropBox(); const u = upright(p); let e = null; if (p.node.Contents()) e = await out.embedPage(p, { left: b.x, bottom: b.y, right: b.x + b.width, top: b.y + b.height }); pg.push({ e, u, w: b.width, h: b.height }); }
      // Put one old page inside a rectangle on a new one, the right way up.
      const place = (page, q, x, y, w, h, line) => { if (!q) return; const k = Math.min(w / q.u.w, h / q.u.h); const vw = q.u.w * k; const vh = q.u.h * k; const l = x + (w - vw) / 2; const b = y + (h - vh) / 2; const a = q.u.turn; const at = a === 90 ? [l, b + vh] : a === 180 ? [l + vw, b + vh] : a === 270 ? [l + vw, b] : [l, b]; if (q.e) page.drawPage(q.e, { x: at[0], y: at[1], width: q.w * k, height: q.h * k, rotate: PDFLib.degrees(-a) }); if (line) page.drawRectangle({ x: l, y: b, width: vw, height: vh, borderWidth: 0.6, borderColor: PDFLib.rgb(0.6, 0.65, 0.72) }); };
      const g = o.gap * MM; let note = "";
      if (o.how === "flip") { const { pushGraphicsState: push, popGraphicsState: pop, concatTransformationMatrix: turn } = PDFLib; const [x, y] = [o.way !== "up", o.way !== "side"]; for (const q of pg) { const p = out.addPage([q.u.w, q.u.h]); p.pushOperators(push(), turn(x ? -1 : 1, 0, 0, y ? -1 : 1, x ? q.u.w : 0, y ? q.u.h : 0)); place(p, q, 0, 0, q.u.w, q.u.h); p.pushOperators(pop()); } note = "Mirrored words read backwards, which is what you want for iron-on prints and stencils."; }
      else if (o.how === "margin") for (const q of pg) { const a = o.add * MM; place(out.addPage([q.u.w + a * 2, q.u.h + a * 2]), q, a, a, q.u.w, q.u.h); }
      else if (o.how === "resize") for (const q of pg) { const s = [...PAPER[o.paper]]; if (q.u.w > q.u.h) s.reverse(); place(out.addPage(s), q, 0, 0, s[0], s[1]); }
      else if (o.how === "many") {
        const wide = pg[0].u.w > pg[0].u.h; let [c, r] = { 2: [1, 2], 4: [2, 2], 6: [2, 3], 9: [3, 3], 16: [4, 4] }[o.n]; const s = [...PAPER[o.paper]]; if (o.n === 2 || o.n === 6 ? !wide === (o.n === 2) : wide) s.reverse(); if (s[0] > s[1] && c < r) [c, r] = [r, c]; const cw = (s[0] - g * (c + 1)) / c; const ch = (s[1] - g * (r + 1)) / r;
        for (let i = 0; i < pg.length; i += o.n) { const p = out.addPage(s); for (let k = 0; k < o.n; k++) place(p, pg[i + k], g + (k % c) * (cw + g), s[1] - (Math.floor(k / c) + 1) * (ch + g), cw, ch, o.line); }
      } else {
        const s = [...PAPER[o.paper]].reverse(); const total = Math.ceil(n / 4) * 4; const half = s[0] / 2;
        for (let i = 0; i < total / 2; i++) { const p = out.addPage(s); const pair = i % 2 ? [i, total - 1 - i] : [total - 1 - i, i]; pair.forEach((k, side) => place(p, pg[k], side * half + g / 2, g / 2, half - g, s[1] - g)); }
        note = `Print it double-sided and choose “flip on the short edge”. Then fold the pile in half.${total > n ? ` ${many(total - n, "blank page")} ${total - n === 1 ? "was" : "were"} added at the end so it folds evenly.` : ""}`;
      }
      return { files: [await savePdf(out, name({ book: "booklet", many: `${o.n}-up`, resize: o.paper, margin: "margins", flip: "mirrored" }[o.how]))], stats: [["Pages in", String(n)], ["Sheets of paper", String(o.how === "book" ? out.getPageCount() / 2 : out.getPageCount())]], note };
    },
  });
})();
