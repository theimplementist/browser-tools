/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { pause, size, ext, rename, newPdf, savePdf, need, typist, embed, order } = Kit;
  const PAPER = { a4: [595.28, 841.89], letter: [612, 792], a5: [419.53, 595.28], legal: [612, 1008] };
  const plain = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  const runs = (tokens, st = {}) => (tokens || []).flatMap((t) => (t.type === "strong" ? runs(t.tokens, { ...st, bold: true }) : t.type === "em" ? runs(t.tokens, { ...st, italic: true }) : t.type === "codespan" ? [{ ...st, font: "mono", t: plain(t.text) }] : t.type === "br" ? [{ ...st, t: "\n" }] : t.type === "link" ? [...runs(t.tokens, { ...st, colour: "#14507f" }), ...(t.href && t.href !== t.text ? [{ ...st, colour: "#3d4a61", t: ` (${t.href})` }] : [])] : t.type === "image" ? [{ ...st, italic: true, t: t.text || "" }] : t.tokens ? runs(t.tokens, st) : [{ ...st, t: plain(t.text ?? t.raw ?? "") }]));
  Workshop.tool("pdf-maker", {
    sample: ["photo", "text"],
    options: [
      { id: "paper", type: "pick", label: "Paper", value: "a4", of: [["a4", "A4"], ["letter", "Letter"], ["a5", "A5"], ["legal", "Legal"], ["fit", "Same as the picture"]] },
      { id: "wide", type: "toggle", label: "Sideways pages", value: false, show: (o) => o.paper !== "fit" },
      { id: "margin", type: "range", label: "Margin", min: 0, max: 40, value: 18, unit: " mm" },
      { id: "font", type: "pick", label: "Letters", value: "sans", of: [["sans", "Clean"], ["serif", "Bookish"], ["mono", "Typewriter"]] },
      { id: "size", type: "range", label: "Letter size", min: 7, max: 28, value: 12, unit: " pt" },
      { id: "md", type: "pick", label: "Text is", value: "auto", of: [["auto", "Work it out"], ["plain", "Plain"], ["md", "Markdown"]] },
    ],
    async run(files, o, job) {
      const d = await newPdf(); const t = await typist(d).ready(); const s = [...(PAPER[o.paper] || PAPER.a4)]; if (o.wide && o.paper !== "fit") s.reverse(); const m = o.margin * 2.835; const W = s[0] - m * 2; if (W < 40) throw new Error("The margins leave no room for anything. Make them smaller.");
      await job.each(files, async (f, _, sub) => {
        if (/^image\//.test(f.type) || /^(jpe?g|png|webp|gif|bmp|svg|avif)$/.test(ext(f.name))) { const i = await embed(d, f); if (o.paper === "fit") { const w = i.width * 0.75; const h = i.height * 0.75; d.addPage([w + m * 2, h + m * 2]).drawImage(i, { x: m, y: m, width: w, height: h }); return; } const k = Math.min(W / i.width, (s[1] - m * 2) / i.height); d.addPage(s).drawImage(i, { x: (s[0] - i.width * k) / 2, y: (s[1] - i.height * k) / 2, width: i.width * k, height: i.height * k }); return; }
        const text = (await f.text()).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/\t/g, "    "); if (text.includes("\0")) throw new Error(`${f.name} isn’t a text file.`); const md = o.md === "md" || (o.md === "auto" && (/^(md|markdown)$/.test(ext(f.name)) || /^#{1,3} \S/m.test(text))); let page = d.addPage(s); let y = s[1] - m; let lines = 0;
        const room = (h) => { if (y - h < m) { page = d.addPage(s); y = s[1] - m; } }; const base2 = { font: o.font, size: o.size };
        const put = async (list, { size: z = o.size, indent = 0, gap = 0.55, bold } = {}) => { // lay words out, whatever mix of styles they are in
          const words = list.flatMap((r) => r.t.split(/(\s+)/).filter((w) => w !== "").map((w) => ({ ...base2, ...r, size: z, bold: bold || r.bold, t: w }))); let line = []; let w = 0; const lead = z * 1.45;
          const flush = async () => { while (line.length && /^\s+$/.test(line[line.length - 1].t)) line.pop(); room(lead); y -= lead; let x = m + indent; let i = 0; while (i < line.length) { let j = i + 1; let str = line[i].t; const a = line[i]; while (j < line.length && line[j].bold === a.bold && line[j].italic === a.italic && line[j].font === a.font && line[j].colour === a.colour) str += line[j++].t; await t.line(page, str, { ...a, x, y: y + lead * 0.28 }); x += t.width(str, a); i = j; } line = []; w = 0; if (++lines % 60 === 0) { sub(0.5); await pause(); } };
          for (const q of words) { if (/\n/.test(q.t)) { await flush(); continue; } const n = t.width(q.t, q); if (/^\s+$/.test(q.t)) { if (w) { line.push(q); w += n; } continue; } if (w && w + n > W - indent) await flush(); if (n > W - indent) { for (const part of t.wrap(q.t, W - indent, q)) { if (w) await flush(); line.push({ ...q, t: part }); w = t.width(part, q); } continue; } line.push(q); w += n; } if (line.length || !words.length) await flush(); y -= z * gap;
        };
        if (!md) { for (const l of text.split("\n")) { const lead = l.match(/^ */)[0].length; await put([{ t: l.trim() }], { gap: 0, indent: Math.min(W / 2, t.width(" ".repeat(lead), base2)) }); } return; }
        await need("marked"); const block = async (tokens, indent = 0) => {
          for (const k of tokens) {
            if (k.type === "heading") { const z = o.size * [2, 1.6, 1.3, 1.15, 1, 1][k.depth - 1]; y -= z * 0.4; room(z * 3); await put(runs(k.tokens), { size: z, bold: true, indent, gap: 0.35 }); }
            else if (k.type === "paragraph" || k.type === "text") await put(runs(k.tokens || [k]), { indent, gap: k.type === "text" ? 0.15 : 0.55 });
            else if (k.type === "list") { let n = k.start || 1; for (const it of k.items) { room(o.size * 1.45); const before = page; const top = y; await t.line(page, it.task ? (it.checked ? "[x]" : "[ ]") : k.ordered ? `${n++}.` : "•", { ...base2, x: m + indent + 4, y: top - o.size * 1.45 + o.size * 1.45 * 0.28 }); await block(it.tokens, indent + o.size * 1.9); if (before === page && y > top - o.size) y = top - o.size * 1.5; } y -= o.size * 0.4; }
            else if (k.type === "code") { for (const l of k.text.split("\n")) for (const part of t.wrap(l || " ", W - indent - 16, { font: "mono", size: o.size * 0.86 })) { const h = o.size * 1.3; room(h); y -= h; const c = PDFLib.rgb(0.93, 0.95, 0.98); page.drawRectangle({ x: m + indent, y, width: W - indent, height: h + 0.4, color: c }); await t.line(page, part, { font: "mono", size: o.size * 0.86, x: m + indent + 8, y: y + h * 0.3 }); } y -= o.size * 0.7; }
            else if (k.type === "blockquote") { const from = y; const p0 = page; await block(k.tokens, indent + 16); if (p0 === page) page.drawRectangle({ x: m + indent + 3, y: y + o.size * 0.5, width: 3, height: from - y - o.size * 0.5, color: PDFLib.rgb(1, 0.42, 0.1) }); }
            else if (k.type === "hr") { room(20); y -= 10; page.drawRectangle({ x: m, y, width: W, height: 1, color: PDFLib.rgb(0.6, 0.65, 0.72) }); y -= 10; }
            else if (k.type === "table") { const cols = k.header.length; const cw = (W - indent) / cols; for (const [ri, row] of [k.header, ...k.rows].entries()) { const st = { ...base2, size: o.size * 0.92, bold: ri === 0 }; const cells = row.map((c) => t.wrap(runs(c.tokens).map((r) => r.t).join(""), cw - 10, st)); const h = Math.max(...cells.map((c) => c.length)) * st.size * 1.35 + 8; room(h); for (const [ci, c] of cells.entries()) for (const [li, l] of c.entries()) await t.line(page, l, { ...st, x: m + indent + ci * cw + 5, y: y - 4 - (li + 1) * st.size * 1.35 + st.size * 0.35 }); y -= h; page.drawRectangle({ x: m + indent, y, width: W - indent, height: ri ? 0.5 : 1.2, color: PDFLib.rgb(0.6, 0.65, 0.72) }); } y -= o.size * 0.8; }
            else if (k.type !== "space" && k.type !== "def" && k.type !== "html") await put([{ t: plain(k.text || k.raw || "") }], { indent });
          }
        };
        await block(marked.lexer(text));
      });
      const r = await savePdf(d, files.length === 1 ? rename(files[0], "", "pdf") : "printed.pdf");
      return { files: [r], stats: [["Pages", String(d.getPageCount())], ["File", size(r.blob.size)]], node: order(files, job), note: t.drawn ? "Some letters here aren’t in the standard PDF fonts, so they were drawn as pictures. They look right, but you can’t search for them." : "" };
    },
  });
})();
