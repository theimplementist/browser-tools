/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { base, esc, pdfView, pages } = Kit;
  const num = (s) => { let t = s.trim(); const minus = /^\(.*\)$/.test(t) || /^[-−]/.test(t); t = t.replace(/^[(−-]+|\)$/g, "").replace(/^[$€£₹¥]\s?/, ""); return /^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/.test(t) && !/^0\d/.test(t) && t.replace(/\D/g, "").length < 16 ? (minus ? -1 : 1) * +t.replace(/,/g, "") : null; };
  const colName = (i) => (i > 25 ? colName(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + (i % 26));
  // Lines up the words on a page: things on one level make a row, things above each other make a column.
  const gridOf = (items) => {
    const bits = items.filter((i) => i.str.trim()).map((i) => ({ t: i.str, x: i.transform[4], y: i.transform[5], w: i.width, s: Math.hypot(i.transform[2], i.transform[3]) || i.height || 10 })).sort((a, b) => b.y - a.y || a.x - b.x); const rows = [];
    for (const b of bits) { const r = rows.find((q) => Math.abs(q.y - b.y) < Math.min(q.s, b.s) * 0.45); if (r) r.b.push(b); else rows.push({ y: b.y, s: b.s, b: [b] }); }
    for (const r of rows) { r.b.sort((a, b) => a.x - b.x); r.c = []; for (const b of r.b) { const l = r.c[r.c.length - 1]; const gap = l ? b.x - l.to : 0; if (l && gap < b.s * 0.9) { l.t += (gap > b.s * 0.12 && !/\s$/.test(l.t) && !/^\s/.test(b.t) ? " " : "") + b.t; l.to = Math.max(l.to, b.x + b.w); } else r.c.push({ t: b.t, from: b.x, to: b.x + b.w }); } }
    const cols = []; for (const c of rows.filter((r) => r.c.length > 1).flatMap((r) => r.c).sort((a, b) => a.from - b.from)) { const l = cols[cols.length - 1]; if (l && c.from < l.to - 1) l.to = Math.max(l.to, c.to); else cols.push({ from: c.from, to: c.to }); } if (!cols.length) cols.push({ from: 0, to: 1e9 });
    return { cols: cols.length, rows: rows.map((r) => { const out = Array(cols.length).fill(""); for (const c of r.c) { let best = 0; let far = Infinity; cols.forEach((k, i) => { const d = Math.max(0, k.from - c.to, c.from - k.to) || -Math.min(c.to, k.to) + Math.max(c.from, k.from); const at = r.c.length === 1 ? Math.abs(k.from - c.from) : d; if (at < far) { far = at; best = i; } }); out[best] = out[best] ? `${out[best]} ${c.t.trim()}` : c.t.trim(); } return out; }) };
  };
  const sheets = async (d, list, f, job) => {
    const all = []; await job.each(list, async (n) => { const p = await d.getPage(n + 1); all.push({ n: n + 1, ...gridOf((await p.getTextContent()).items) }); }); d.destroy(); const full = all.filter((p) => p.rows.length); if (!full.length) throw new Error("There are no words in this PDF, only pictures of words. That usually means it was scanned. This tool can’t read scans."); await Kit.need("fflate"); const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'; const u = (s) => fflate.strToU8(X + s); const M = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"; const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"; const P = "http://schemas.openxmlformats.org/package/2006"; const T = "application/vnd.openxmlformats-officedocument.spreadsheetml"; const clean = (t) => esc(t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").slice(0, 32000)); const box = {}; let cells = 0;
    full.forEach((p, i) => { const wide = Array.from({ length: p.cols }, (_, c) => Math.min(60, Math.max(9, ...p.rows.map((r) => r[c].length + 2)))); box[`xl/worksheets/sheet${i + 1}.xml`] = u(`<worksheet xmlns="${M}"><cols>${wide.map((w, c) => `<col min="${c + 1}" max="${c + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${p.rows.map((r, y) => `<row r="${y + 1}">${r.map((t, x) => { if (!t) return ""; cells++; const v = num(t); return v === null ? `<c r="${colName(x)}${y + 1}" t="inlineStr"><is><t xml:space="preserve">${clean(t)}</t></is></c>` : `<c r="${colName(x)}${y + 1}"><v>${v}</v></c>`; }).join("")}</row>`).join("")}</sheetData></worksheet>`); });
    box["[Content_Types].xml"] = u(`<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}.sheet.main+xml"/>${full.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}.worksheet+xml"/>`).join("")}</Types>`); box["_rels/.rels"] = u(`<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`); box["xl/workbook.xml"] = u(`<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${full.map((p, i) => `<sheet name="Page ${p.n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`); box["xl/_rels/workbook.xml.rels"] = u(`<Relationships xmlns="${P}/relationships">${full.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}</Relationships>`);
    const { el } = Kit; const first = full[0]; const csv = full.map((p) => Kit.table.write(p.rows)).join("\r\n\r\n"); return { node: el("div", { class: "scroll", tabindex: "0", role: "region", "aria-label": `Page ${first.n}` }, el("table", { class: "grid" }, el("tbody", {}, first.rows.slice(0, 60).map((r) => el("tr", {}, r.map((c) => el("td", {}, c))))))), files: [{ name: `${base(f.name)}.xlsx`, blob: new Blob([fflate.zipSync(box)], { type: `${T}.sheet` }) }, { name: `${base(f.name)}.csv`, blob: new Blob([`\ufeff${csv}`], { type: "text/csv" }) }], stats: [["Sheets", String(full.length)], ["Filled boxes", cells.toLocaleString("en-US")]], note: "Each page is its own sheet. The columns are worked out from where the words sit, so check them over, most of all if the table had joined-up boxes." };
  };
  Workshop.tool("pdf-to-text", {
    sample: "pdf",
    jobs: { "pdf-to-excel": { to: "xlsx" }, "pdf-to-text": { to: "txt" }, "pdf-to-markdown": { to: "md" }, "pdf-to-html": { to: "html" } },
    options: [
      { id: "to", type: "pick", label: "Save as", value: "txt", of: [["txt", "Plain text"], ["md", "Markdown"], ["html", "Web page"], ["xlsx", "Spreadsheet"]] },
      { id: "marks", type: "toggle", label: "Mark where each page starts", value: false, show: (o) => o.to !== "xlsx" },
      { id: "pages", type: "text", label: "Pages", value: "1-last", hint: "1-3, 7, last" },
    ],
    async run([f], o, job) {
      const d = await pdfView(f); const list = pages(o.pages, d.numPages); const all = []; if (o.to === "xlsx") return sheets(d, list, f, job);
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
