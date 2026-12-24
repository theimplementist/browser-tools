/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { size, base, blob, pdfView, pageShot, pages } = Kit;
  Workshop.tool("pdf-to-pictures", {
    sample: "pdf",
    options: [
      { id: "to", type: "pick", label: "Save as", value: "jpg", of: [["jpg", "JPG"], ["png", "PNG"], ["webp", "WebP"]] },
      { id: "dpi", type: "pick", label: "Sharpness", value: 150, of: [[96, "Screen"], [150, "Good"], [300, "Print"]] },
      { id: "pages", type: "text", label: "Pages", value: "1-last", hint: "1-3, 7, last" },
    ],
    async run([f], o, job) {
      const d = await pdfView(f); const list = pages(o.pages, d.numPages); if (!list.length) throw new Error("Write which pages you want, like 1-3, 7, last."); const w = String(d.numPages).length;
      const files = await job.each(list, async (n) => { const c = await pageShot(d, n + 1, o.dpi / 72, 12000); return { name: `${base(f.name)}-${String(n + 1).padStart(w, "0")}.${o.to}`, blob: await blob(c, Kit.TYPES[o.to], 0.92) }; }); d.destroy();
      return { files, stats: [["Pictures", String(files.length)], ["Total", size(files.reduce((a, x) => a + x.blob.size, 0))]] };
    },
  });
})();
