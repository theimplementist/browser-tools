/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { rename, many, size, pdf, newPdf, savePdf, pages, pdfView, need } = Kit;
  // Fills each file up to the limit, then checks its real size.
  const limit = async (f, o, job) => {
    if (!(o.mb > 0)) throw new Error("Type the biggest size allowed, in MB."); const max = o.mb * 1e6; let from = f; if (o.shrink) { const r = await (await Kit.borrow("pdf-shrinker")).run([f], { how: "mid" }, { ...job, progress() {} }); from = new File([r.files[0].blob], f.name, { type: "application/pdf" }); }
    const src = await pdf(from); const n = src.getPageCount(); const make = async (list) => { const d = await newPdf(); (await d.copyPages(src, list)).forEach((x) => d.addPage(x)); return savePdf(d, "x.pdf"); }; const files = []; const big = [];
    if (from.size <= max) files.push({ name: rename(f, "ready", "pdf"), blob: from, note: many(n, "page") });
    else for (let i = 0; i < n;) { let lo = 1; let hi = n - i; let best = null; let step = Math.max(1, Math.min(hi, Math.round((n * max) / from.size))); while (lo <= hi) { const k = Math.min(hi, Math.max(lo, step)); job.progress(Math.min(0.99, i / n), `Page ${i + 1} of ${n}`); const r = await make(Array.from({ length: k }, (_, j) => i + j)); if (r.blob.size <= max) { best = [k, r.blob]; lo = k + 1; } else { hi = k - 1; if (k === 1) best = [1, r.blob]; } step = Math.ceil((lo + hi) / 2); } const [k, blob] = best; if (blob.size > max) big.push(i + 1); files.push({ name: rename(f, `part-${files.length + 1}`, "pdf"), blob, note: `${k === 1 ? `page ${i + 1}` : `pages ${i + 1} to ${i + k}`}, ${size(blob.size)}` }); i += k; }
    return { files, stats: [["Files", String(files.length)], ["Biggest", size(Math.max(...files.map((x) => x.blob.size)))]], note: big.length ? `${big.length === 1 ? `Page ${big[0]} is` : `Pages ${big.join(", ")} are`} bigger than ${o.mb} MB even alone. Try PDF Shrinker on “Flatten it” first.` : "Limits and file rules change, so check what the website asks for before you upload." };
  };
  // Each half keeps its real words. The other half is only hidden, not deleted.
  const slice = async (src, f, o) => {
    const d = await newPdf(); const n = src.getPageCount(); for (let i = 0; i < n; i++) for (const side of [0, 1]) { const [p] = await d.copyPages(src, [i]); const u = Kit.upright(p); const [a, b] = o.cut === "down" ? [u.at((side * u.w) / 2, 0), u.at(((side + 1) * u.w) / 2, u.h)] : [u.at(0, side ? 0 : u.h / 2), u.at(u.w, side ? u.h / 2 : u.h)]; const box = [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y)]; p.setMediaBox(...box); p.setCropBox(...box); d.addPage(p); }
    return { files: [await savePdf(d, rename(f, "cut", "pdf"))], stats: [["Pages before", String(n)], ["Pages now", String(n * 2)]], note: "Each new page shows one half. The other half is hidden, not deleted. To remove something for good, use PDF Blackout." };
  };
  Workshop.tool("pdf-splitter", {
    sample: "pdf",
    jobs: { "pdf-split": {}, "pdf-extract": { how: "take" }, "pdf-extract-odd-even": { how: "odd" }, "pdf-split-by-text": { how: "text" }, "pdf-split-by-bookmarks": { how: "marks" }, "pdf-split-in-half": { how: "half" }, "pdf-cut-pages": { how: "slice" }, "pdf-split-by-size": { how: "size" }, "gst-upload-limit": { how: "size", mb: 5, shrink: true } },
    options: [
      { id: "how", type: "pick", label: "What to do", value: "each", of: [["take", "Take pages out"], ["each", "One file per page"], ["every", "Every few pages"], ["parts", "My own parts"], ["odd", "Odd pages"], ["even", "Even pages"], ["text", "At certain words"], ["marks", "At each bookmark"], ["half", "Two halves"], ["slice", "Cut every page in two"], ["size", "Under a size limit"]] },
      { id: "words", type: "text", label: "Start a new file on pages that say", value: "Chapter", hint: "Invoice number", show: (o) => o.how === "text" },
      { id: "cut", type: "pick", label: "Cut", value: "down", of: [["down", "Down the middle"], ["across", "Across the middle"]], show: (o) => o.how === "slice" },
      { id: "mb", type: "number", label: "Biggest file allowed", min: 0.05, value: 5, unit: "MB", show: (o) => o.how === "size" },
      { id: "shrink", type: "toggle", label: "Shrink the pictures first", hint: "For websites with an upload limit, like tax and GST sites", value: true, show: (o) => o.how === "size" },
      { id: "pages", type: "text", label: "Pages", value: "1-2", hint: "1-3, 7, last", show: (o) => o.how === "take" },
      { id: "parts", type: "text", label: "Parts, split by /", value: "1-2 / 3-last", hint: "1-2 / 3-last", show: (o) => o.how === "parts" },
      { id: "n", type: "number", label: "Pages in each file", min: 1, value: 2, show: (o) => o.how === "every" },
    ],
    async run([f], o, job) {
      if (o.how === "size") return limit(f, o, job);
      const src = await pdf(f); if (o.how === "slice") return slice(src, f, o); const n = src.getPageCount(); let names = []; const every = [...Array(n).keys()]; let parts;
      if (o.how === "half") { if (n < 2) throw new Error("There’s only one page. To cut a page itself, pick “Cut every page in two”."); parts = [every.slice(0, Math.ceil(n / 2)), every.slice(Math.ceil(n / 2))]; }
      else if (o.how === "text" || o.how === "marks") {
        let starts; if (o.how === "text") { const q = o.words.trim().toLowerCase().replace(/\s+/g, " "); if (!q) throw new Error("Type the words that start each new file."); await need("reader"); const d = await pdfView(f); const all = await Kit.reader.all(d, job); d.destroy(); starts = all.filter((p) => p.lines.map((l) => l.t).join(" ").toLowerCase().replace(/\s+/g, " ").includes(q)).map((p) => [p.n - 1, ""]); if (!starts.length) throw new Error(`No page says “${o.words.trim()}”. Check the spelling. If this is a scan, run it through Scan Reader first.`); }
        else { const d = await pdfView(f); starts = []; for (const m of (await d.getOutline()) || []) { try { const to = typeof m.dest === "string" ? await d.getDestination(m.dest) : m.dest; if (to) starts.push([typeof to[0] === "number" ? to[0] : await d.getPageIndex(to[0]), m.title]); } catch { /* a bookmark that points nowhere */ } } d.destroy(); if (!starts.length) throw new Error("This PDF has no bookmarks to split at. Try “At certain words” instead."); }
        const at = new Map(); for (const [p, t] of starts.sort((a, b) => a[0] - b[0])) if (!at.has(p)) at.set(p, t); if (!at.has(0)) at.set(0, o.how === "marks" ? "start" : ""); const list = [...at].sort((a, b) => a[0] - b[0]); parts = list.map(([p], i) => every.slice(p, list[i + 1]?.[0] ?? n)); names = list.map(([, t], i) => t && `${String(i + 1).padStart(2, "0")}-${t.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 50)}`);
      }
      else if (o.how === "take") parts = [pages(o.pages, n)]; else if (o.how === "each") parts = every.map((i) => [i]); else if (o.how === "odd") parts = [every.filter((i) => i % 2 === 0)]; else if (o.how === "even") parts = [every.filter((i) => i % 2)];
      else if (o.how === "every") { if (!(o.n >= 1)) throw new Error("Type how many pages go in each file."); const k = Math.floor(o.n); parts = []; for (let i = 0; i < n; i += k) parts.push(every.slice(i, i + k)); } else parts = o.parts.split("/").map((p) => pages(p, n)).filter((p) => p.length);
      if (!parts.length || !parts[0].length) throw new Error(o.how === "even" ? "There’s only one page, so there are no even ones." : "Write which pages you want, like 1-3, 7, last.");
      const files = await job.each(parts, async (p, i) => { const d = await newPdf(); (await d.copyPages(src, p)).forEach((x) => d.addPage(x)); const tag = names[i] ? names[i] : p.length === 1 ? `page-${p[0] + 1}` : o.how === "odd" || o.how === "even" ? o.how : parts.length > 1 ? `part-${i + 1}` : "pages"; return { ...(await savePdf(d, rename(f, tag, "pdf"))), note: many(p.length, "page") }; });
      return { files, stats: [["Files", String(files.length)], ["Pages in all", String(parts.flat().length)]] };
    },
  });
})();
