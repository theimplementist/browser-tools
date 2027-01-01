/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { rename, pdf, savePdf, pdfView, need, many } = Kit;
  // Each look is a few see-through sheets of colour laid over the page. The words underneath stay real words.
  const LOOKS = { dark: [["Difference", "#ffffff"], ["PICS"], ["Multiply", "#e9e5de"], ["Screen", "#1d1e22"]], flip: [["Difference", "#ffffff"], ["PICS"]], sepia: [["Multiply", "#f6e7c8"], ["Screen", "#3b2713"]], yellow: [["Saturation", "#808080"], ["Difference", "#ffffff"], ["Multiply", "#ffe600"]], grey: [["Saturation", "#808080"]] };
  Workshop.tool("pdf-recolour", {
    sample: "pdf",
    jobs: { "pdf-invert": { look: "flip" }, "pdf-dark-mode": { look: "dark" }, "pdf-sepia": { look: "sepia" }, "pdf-grayscale": { look: "grey" }, "pdf-high-contrast": { look: "yellow" } },
    options: [
      { id: "look", type: "pick", label: "Make it", value: "dark", of: [["dark", "Dark, for reading at night"], ["flip", "Swap black and white"], ["sepia", "Warm, like old paper"], ["yellow", "Yellow on black"], ["grey", "Greys only"], ["tint", "Tinted paper"]] }, { id: "tint", type: "colour", label: "Paper colour", value: "#dff0df", show: (o) => o.look === "tint" }, { id: "pics", type: "toggle", label: "Leave the pictures alone", value: true, show: (o) => o.look === "dark" || o.look === "flip" },
    ],
    async run(files, o, job) {
      const steps = o.look === "tint" ? [["Multiply", o.tint]] : LOOKS[o.look]; let count = 0; const keep = o.pics && steps.some((s) => s[0] === "PICS"); if (keep) await need("reader");
      const out = await job.each(files, async (f, _, sub) => {
        const d = await pdf(f); const v = keep ? await pdfView(f) : null; const c = d.context; const N = PDFLib.PDFName; const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4)).join(" "); const list = d.getPages();
        for (const [i, p] of list.entries()) {
          sub(i / list.length); const m = p.getMediaBox(); const box = `${m.x - 2} ${m.y - 2} ${m.width + 4} ${m.height + 4} re f`; const pics = []; if (keep) { const u = Kit.upright(p); for (const q of await Kit.reader.pictures(v, i + 1)) { const a = u.at(q.x, u.h - q.y); const b = u.at(q.x + q.w, u.h - q.y - q.h); pics.push(`${Math.min(a.x, b.x).toFixed(2)} ${Math.min(a.y, b.y).toFixed(2)} ${Math.abs(a.x - b.x).toFixed(2)} ${Math.abs(a.y - b.y).toFixed(2)} re f`); } }
          const names = {}; const gs = (bm) => (names[bm] ||= p.node.newExtGState(`Look${bm}`, c.register(c.obj({ Type: "ExtGState", BM: bm, ca: 1, CA: 1 }))).asString()); let after = "q\n"; for (const [bm, h] of steps) { if (bm === "PICS") { if (pics.length) after += `${gs("Difference")} gs 1 1 1 rg\n${pics.join("\n")}\n`; } else after += `${gs(bm)} gs ${rgb(h)} rg ${box}\n`; } after += "Q\n";
          p.node.normalize(); const all = p.node.Contents(); const stream = (s) => c.register(c.flateStream(s)); if (all) { all.insert(0, stream(`q 1 1 1 rg ${box} Q q\n`)); all.push(stream(`\nQ\n${after}`)); } else p.node.set(N.of("Contents"), c.obj([stream(`q 1 1 1 rg ${box} Q\n${after}`)])); p.node.set(N.of("Group"), c.obj({ Type: "Group", S: "Transparency", CS: "DeviceRGB", I: true })); count++;
        }
        v?.destroy(); return savePdf(d, rename(f, { dark: "dark", flip: "inverted", sepia: "sepia", yellow: "high-contrast", grey: "grey", tint: "tinted" }[o.look], "pdf"));
      });
      return { files: out, stats: [["Pages", String(count)]], note: `The words can still be selected and searched. Form boxes and comments keep their own colours.${o.look === "dark" ? " Print the original, not this one, or you’ll use a lot of ink." : ""}` };
    },
  });
})();
