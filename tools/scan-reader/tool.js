/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { base, ext, many, canvas, pen, picture, draw, flat, blob, bytes, pdf, newPdf, savePdf, pdfView, pageShot, pages, typist, need } = Kit;
  const spin = (c, t) => { const o = canvas(t % 2 ? c.height : c.width, t % 2 ? c.width : c.height); const x = pen(o); x.translate(o.width / 2, o.height / 2); x.rotate((t * Math.PI) / 2); x.drawImage(c, -c.width / 2, -c.height / 2); return o; };
  // Tries the page upright, then on each side, and keeps whichever reads best.
  const best = async (c, turn) => { let r = await Kit.ocr.read(c); if (!turn || (r.words.length > 8 && r.sure > 70)) return { c, r }; let top = { c, r }; const mark = (q) => q.words.filter((w) => w.sure > 60).reduce((a, w) => a + w.t.length, 0); for (const t of [2, 1, 3]) { const k = spin(c, t); r = await Kit.ocr.read(k); if (mark(r) > mark(top.r) * 1.4 + 5) top = { c: k, r, t }; } return top; };
  // Real words, drawn so they can be selected but not seen, stretched to sit on top of the picture of each word.
  const ghost = async (page, r, w, h, t, face) => {
    const L = PDFLib; const plain = (s) => { try { face.encodeText(s); return s; } catch { return s.normalize("NFKD").replace(/[^\x20-\x7e]/g, ""); } }; const key = page.node.newFontDictionary("Ghost", face.ref); const ops = [L.pushGraphicsState(), L.beginText(), L.setTextRenderingMode(L.TextRenderingMode.Invisible)];
    for (const l of r.lines) { const size = Math.max(3, l.h * h * 0.78); for (const [i, q] of l.words.entries()) { const s = plain(q.t); if (!s) continue; const full = s + (i < l.words.length - 1 ? " " : ""); const wide = face.widthOfTextAtSize(s, size) || 1; ops.push(L.setFontAndSize(key, size), L.setTextMatrix((q.w * w) / wide, 0, 0, 1, q.x * w, h - (l.y + l.h * 0.8) * h), L.showText(face.encodeText(full))); } } ops.push(L.endText(), L.popGraphicsState()); page.pushOperators(...ops);
  };
  Workshop.tool("scan-reader", {
    sample: "pdf", waitLine: "Reading takes a few seconds a page. The first go also gets the reading engine ready.",
    jobs: { "pdf-ocr": {}, "image-to-text": { to: "txt" }, "photo-to-text": { to: "txt" }, "searchable-pdf": { to: "pdf" }, "clean-scan": { to: "clean" }, "handwriting-to-text": { to: "txt" } },
    options: [
      { id: "to", type: "pick", label: "Give me", value: "pdf", of: [["pdf", "A PDF I can search"], ["txt", "Just the words"], ["same", "Typed out, same places"], ["flow", "Typed out, fresh page"], ["clean", "A cleaner scan"]] }, { id: "clean", type: "toggle", label: "Clean the pages up", hint: "Takes out shadows and grey paper", value: false, show: (o) => o.to === "pdf" }, { id: "look", type: "pick", label: "Look", value: "colour", of: [["colour", "Clean colour"], ["grey", "Grey"], ["black", "Black and white"]], show: (o) => o.to === "clean" || (o.to === "pdf" && o.clean) }, { id: "turn", type: "toggle", label: "Fix sideways pages", value: true, show: (o) => o.to !== "clean" }, { id: "pages", type: "text", label: "Which pages", value: "", hint: "Empty means all of them. Or 1-3, 6", keep: false },
    ],
    async run(files, o, job) {
      await need("ocr", "paper"); const texts = []; const out = []; let words = 0; let sure = 0; let seen = 0; let already = 0; let done = 0; const shots = [];
      for (const f of files) { if (ext(f.name) === "pdf") { const d = await pdfView(f); const list = o.pages.trim() ? pages(o.pages, d.numPages) : Array.from({ length: d.numPages }, (_, i) => i); shots.push({ f, d, list }); } else shots.push({ f, list: [0] }); } const total = shots.reduce((a, s) => a + s.list.length, 0);
      try {
        for (const s of shots) {
          const src = s.d && o.to === "pdf" && !o.clean ? await pdf(s.f) : null; const d = src || (o.to === "txt" ? null : await newPdf()); const face = d && o.to === "pdf" ? await d.embedFont(PDFLib.StandardFonts.Helvetica) : null; const t = d && (o.to === "same" || o.to === "flow") ? await typist(d).ready() : null; const said = []; if (s.d) await need("reader");
          for (const n of s.list) {
            job.progress(done / total, `Page ${++done} of ${total}`); job.check(); let c; let w; let h; if (s.d) { const v = (await s.d.getPage(n + 1)).getViewport({ scale: 1 }); w = v.width; h = v.height; c = flat(await pageShot(s.d, n + 1, 300 / 72, 3600)); if (src && (await Kit.reader.page(s.d, n + 1)).lines.reduce((a, l) => a + l.t.length, 0) > 60) { already++; continue; } } else { const p = await picture(s.f); const k = Math.min(1, 3600 / Math.max(p.w, p.h)) * (Math.max(p.w, p.h) < 1400 ? 2 : 1); c = flat(draw(p, p.w * k, p.h * k)); w = c.width > c.height ? 841.89 : 595.28; h = (w * c.height) / c.width; }
            if (o.to === "clean") { const k = Kit.paper.clean(c, o.look, 50); const pg = d.addPage([w, h]); pg.drawImage(o.look === "black" ? await d.embedPng(await bytes(await blob(k))) : await d.embedJpg(await bytes(await blob(k, "image/jpeg", 0.88))), { x: 0, y: 0, width: w, height: h }); seen++; continue; }
            const got = await best(c, o.turn && !src); const r = got.r; if (got.t % 2) [w, h] = [h, w]; words += r.words.length; sure += r.sure * r.words.length; seen++; said.push(r.text);
            if (o.to === "pdf") { if (src) { const p = src.getPage(n); const u = Kit.upright(p); if (u.turn) { const L = PDFLib; const a = (u.turn * Math.PI) / 180; const at = u.at(0, 0); p.pushOperators(L.pushGraphicsState(), L.concatTransformationMatrix(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), at.x, at.y)); await ghost(p, r, u.w, u.h, t, face); p.pushOperators(L.popGraphicsState()); } else { const m = u.at(0, 0); const L = PDFLib; p.pushOperators(L.pushGraphicsState(), L.concatTransformationMatrix(1, 0, 0, 1, m.x, m.y)); await ghost(p, r, u.w, u.h, t, face); p.pushOperators(L.popGraphicsState()); } } else { const k = o.clean ? Kit.paper.clean(got.c, o.look, 50) : got.c; const p = d.addPage([w, h]); p.drawImage(await d.embedJpg(await bytes(await blob(k, "image/jpeg", 0.86))), { x: 0, y: 0, width: w, height: h }); await ghost(p, r, w, h, t, face); } }
            if (o.to === "same") { const p = d.addPage([w, h]); for (const l of r.lines) { let z = Math.min(40, Math.max(5, l.h * h * 0.76)); const wide = t.width(l.t, { size: z }); if (wide > l.w * w * 1.02) z *= (l.w * w * 1.02) / wide; await t.line(p, l.t, { x: l.x * w, y: h - (l.y + l.h * 0.8) * h, size: z }); } }
          }
          s.d?.destroy(); const text = said.join("\n\n").trim(); texts.push(text); const name = base(s.f.name);
          if (o.to === "flow") { const W = 595.28; const H = 841.89; let p = d.addPage([W, H]); let y = H - 60; for (const para of text.split(/\n{2,}/)) { for (const l of t.wrap(para.replace(/-\n(?=\p{Ll})/gu, "").replace(/\n/g, " "), W - 116, { size: 11 })) { if (y < 58) { p = d.addPage([W, H]); y = H - 60; } await t.line(p, l, { x: 58, y, size: 11 }); y -= 16; } y -= 8; } }
          if (d) out.push(await savePdf(d, `${name}-${{ pdf: "searchable", same: "typed", flow: "typed", clean: "clean" }[o.to]}.pdf`)); else out.push({ name: `${name}.txt`, blob: new Blob([text], { type: "text/plain" }) });
        }
      } finally { Kit.ocr.stop(); }
      if (o.to === "clean") return { files: out, stats: [["Pages", String(seen)]], note: "The pages are cleaner, but still pictures. Pick “A PDF I can search” to add the words." };
      if (!words && !already) throw new Error("Otto couldn’t read any words. Try a sharper, straighter, better lit picture. It reads English letters only."); const mean = words ? Math.round(sure / words) : 0; const text = texts.join("\n\n");
      return { files: out, ...(o.to === "txt" ? { text } : {}), stats: [["Words read", words.toLocaleString("en-US")], ...(words ? [["How sure", `${mean}%`]] : [])], note: `${already ? `${many(already, "page")} already had real words, so ${already === 1 ? "it was" : "they were"} left alone. ` : ""}${words && mean < 75 ? "That was hard to read, so expect mistakes. " : ""}Check names and numbers yourself. It reads printed English best. Tidy handwriting sometimes works, joined-up writing mostly doesn’t.` };
    },
  });
})();
