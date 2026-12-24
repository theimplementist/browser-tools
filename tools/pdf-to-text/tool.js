/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { base, esc, pdfView, pages } = Kit;
  Workshop.tool("pdf-to-text", {
    sample: "pdf",
    options: [
      { id: "to", type: "pick", label: "Save as", value: "txt", of: [["txt", "Plain text"], ["md", "Markdown"], ["html", "Web page"]] },
      { id: "marks", type: "toggle", label: "Mark where each page starts", value: false },
      { id: "pages", type: "text", label: "Pages", value: "1-last", hint: "1-3, 7, last" },
    ],
    async run([f], o, job) {
      const d = await pdfView(f); const list = pages(o.pages, d.numPages); const all = [];
      await job.each(list, async (n) => {
        const p = await d.getPage(n + 1); const { items } = await p.getTextContent(); const lines = []; let cur = null;
        for (const i of items) {
          if (!i.str && !i.hasEOL) continue; const y = i.transform[5]; const x = i.transform[4]; const s = Math.hypot(i.transform[2], i.transform[3]) || i.height; if (!i.str.trim()) { if (cur && i.str) cur.gap = true; continue; }
          if (cur && Math.abs(cur.y - y) < Math.max(cur.s, s) * 0.5 && x >= cur.x - s) { const space = x - cur.end > s * 0.15 || cur.gap; cur.t += (x - cur.end > s * 2.5 ? "\t" : space && !/\s$/.test(cur.t) && !/^\s/.test(i.str) ? " " : "") + i.str; cur.end = x + i.width; cur.x = x; cur.gap = false; cur.s = Math.max(cur.s, s); } else { cur = { t: i.str, x, y, s, end: x + i.width, gap: false }; lines.push(cur); }
        }
        all.push({ n: n + 1, lines });
      }); d.destroy();
      const every = all.flatMap((p) => p.lines); if (!every.length) throw new Error("There are no words in this PDF, only pictures of words. That usually means it was scanned. This tool can’t read scans.");
      const sizes = {}; every.forEach((l) => { const k = Math.round(l.s); sizes[k] = (sizes[k] || 0) + l.t.length; }); const body = +Object.entries(sizes).sort((a, b) => b[1] - a[1])[0][0]; const big = [...new Set(every.map((l) => Math.round(l.s)).filter((s) => s > body * 1.18))].sort((a, b) => b - a);
      const blocks = []; for (const p of all) { if (o.marks) blocks.push({ mark: p.n }); let last = null; for (const l of p.lines) { const h = big.indexOf(Math.round(l.s)); const level = h < 0 ? 0 : Math.min(3, h + 1); const li = l.t.match(/^\s*[•●◦▪–-]\s+(.*)/); const near = last && last.level === level && Math.abs(last.y - l.y) < l.s * 1.9 && last.y > l.y; const b = blocks[blocks.length - 1]; if (li) blocks.push({ li: li[1] }); else if (near && b?.t !== undefined) b.t.push(l.t); else blocks.push({ level, t: [l.t] }); last = { ...l, level }; } }
      const glue = (t) => t.join(" ").replace(/(\p{Ll})- (\p{Ll})/gu, "$1$2").replace(/\s+/g, " ").trim(); let text;
      if (o.to === "txt") text = blocks.map((b) => (b.mark ? `--- Page ${b.mark} ---` : b.li !== undefined ? `• ${b.li}` : b.t.join("\n"))).join("\n\n");
      else if (o.to === "md") text = blocks.map((b) => (b.mark ? `<!-- Page ${b.mark} -->` : b.li !== undefined ? `- ${b.li}` : `${b.level ? `${"#".repeat(b.level)} ` : ""}${glue(b.t)}`)).join("\n\n").replace(/^(- .*)\n\n(?=- )/gm, "$1\n");
      else text = `<!doctype html>\n<html>\n<head>\n<meta charset="utf-8">\n<title>${esc(base(f.name))}</title>\n</head>\n<body>\n${blocks.map((b) => (b.mark ? `<!-- Page ${b.mark} -->` : b.li !== undefined ? `<ul><li>${esc(b.li)}</li></ul>` : b.level ? `<h${b.level}>${esc(glue(b.t))}</h${b.level}>` : `<p>${esc(glue(b.t))}</p>`)).join("\n").replace(/<\/ul>\n<ul>/g, "\n")}\n</body>\n</html>`;
      const words = every.map((l) => l.t).join(" ").match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)?.length || 0;
      return { text, mono: o.to === "html", quiet: true, files: [{ name: `${base(f.name)}.${o.to}`, blob: new Blob([text], { type: { txt: "text/plain", md: "text/markdown", html: "text/html" }[o.to] }) }], stats: [["Words", words.toLocaleString("en-US")], ["Letters", every.reduce((a, l) => a + l.t.replace(/\s/g, "").length, 0).toLocaleString("en-US")], ["Pages", String(list.length)]] };
    },
  });
})();
