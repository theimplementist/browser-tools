/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { rename, many, pdf, newPdf, savePdf, pages } = Kit;
  Workshop.tool("pdf-splitter", {
    sample: "pdf",
    options: [
      { id: "how", type: "pick", label: "What to do", value: "each", of: [["take", "Take pages out"], ["each", "One file per page"], ["every", "Every few pages"], ["parts", "My own parts"], ["odd", "Odd pages"], ["even", "Even pages"]] },
      { id: "pages", type: "text", label: "Pages", value: "1-2", hint: "1-3, 7, last", show: (o) => o.how === "take" },
      { id: "parts", type: "text", label: "Parts, split by /", value: "1-2 / 3-last", hint: "1-2 / 3-last", show: (o) => o.how === "parts" },
      { id: "n", type: "number", label: "Pages in each file", min: 1, value: 2, show: (o) => o.how === "every" },
    ],
    async run([f], o, job) {
      const src = await pdf(f); const n = src.getPageCount(); const every = [...Array(n).keys()]; let parts;
      if (o.how === "take") parts = [pages(o.pages, n)]; else if (o.how === "each") parts = every.map((i) => [i]); else if (o.how === "odd") parts = [every.filter((i) => i % 2 === 0)]; else if (o.how === "even") parts = [every.filter((i) => i % 2)];
      else if (o.how === "every") { if (!(o.n >= 1)) throw new Error("Type how many pages go in each file."); const k = Math.floor(o.n); parts = []; for (let i = 0; i < n; i += k) parts.push(every.slice(i, i + k)); } else parts = o.parts.split("/").map((p) => pages(p, n)).filter((p) => p.length);
      if (!parts.length || !parts[0].length) throw new Error(o.how === "even" ? "There’s only one page, so there are no even ones." : "Write which pages you want, like 1-3, 7, last.");
      const files = await job.each(parts, async (p, i) => { const d = await newPdf(); (await d.copyPages(src, p)).forEach((x) => d.addPage(x)); const tag = p.length === 1 ? `page-${p[0] + 1}` : o.how === "odd" || o.how === "even" ? o.how : parts.length > 1 ? `part-${i + 1}` : "pages"; return { ...(await savePdf(d, rename(f, tag, "pdf"))), note: many(p.length, "page") }; });
      return { files, stats: [["Files", String(files.length)], ["Pages in all", String(parts.flat().length)]] };
    },
  });
})();
