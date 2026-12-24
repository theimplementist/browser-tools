/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { size, ext, pdf, newPdf, savePdf, embed, order } = Kit;
  Workshop.tool("pdf-joiner", {
    sample: ["pdf", "pdf2"],
    options: [
      { id: "how", type: "pick", label: "Order of pages", value: "after", of: [["after", "One after another"], ["turns", "Take turns"]] },
      { id: "back", type: "toggle", label: "Second file runs backwards", hint: "For double-sided scans", value: false, show: (o) => o.how === "turns" },
      { id: "page", type: "pick", label: "Pictures become", value: "a4", of: [["a4", "A4 pages"], ["letter", "Letter pages"], ["fit", "Their own size"]] },
    ],
    async run(files, o, job) {
      const out = await newPdf(); const piles = [];
      await job.each(files, async (f, i) => {
        if (/^image\//.test(f.type) || /^(jpe?g|png|webp|gif|bmp|svg|avif)$/.test(ext(f.name))) { piles.push([{ img: await embed(out, f) }]); return; }
        const d = await pdf(f); const p = await out.copyPages(d, d.getPageIndices()); piles.push(o.how === "turns" && o.back && i === 1 ? p.reverse() : p);
      });
      const list = o.how === "turns" ? Array.from({ length: Math.max(...piles.map((p) => p.length)) }, (_, i) => piles.map((p) => p[i]).filter(Boolean)).flat() : piles.flat();
      for (const p of list) {
        if (!p.img) { out.addPage(p); continue; }
        const { width: w, height: h } = p.img; if (o.page === "fit") { out.addPage([w * 0.75, h * 0.75]).drawImage(p.img, { x: 0, y: 0, width: w * 0.75, height: h * 0.75 }); continue; }
        const s = o.page === "a4" ? [595.28, 841.89] : [612, 792]; if (w > h) s.reverse(); const pg = out.addPage(s); const k = Math.min((s[0] - 48) / w, (s[1] - 48) / h); pg.drawImage(p.img, { x: (s[0] - w * k) / 2, y: (s[1] - h * k) / 2, width: w * k, height: h * k });
      }
      const r = await savePdf(out, "joined.pdf");
      return { files: [r], stats: [["Files", String(files.length)], ["Pages", String(list.length)], ["File", size(r.blob.size)]], node: order(files, job) };
    },
  });
})();
