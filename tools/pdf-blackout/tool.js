/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, clamp, rename, many, canvas, pen, blob, bytes, pdf, newPdf, savePdf, pdfView, pageShot, boxes, upright, pager } = Kit;
  Workshop.tool("pdf-blackout", {
    sample: "pdf",
    options: [{ id: "find", type: "text", label: "Find these words", value: "", hint: "555 0100" }, { id: "dpi", type: "pick", label: "Sharpness of changed pages", value: 200, of: [[150, "Normal"], [200, "Sharp"], [300, "Print"]] }],
    async stage(host, [f], o, api) {
      const doc = await pdfView(f); const marks = {}; const view = el("div", { class: "edit" }); let turn = 0; const info = el("p", { class: "note", role: "status" }, "Drag across anything you want gone. Or find every copy of a word.");
      const tell = () => { const n = Object.values(marks).flat().length; if (n) info.textContent = `${many(n, "spot")} on ${many(Object.values(marks).filter((m) => m.length).length, "page")}.`; };
      const nav = pager(doc.numPages, async (n) => { const mine = ++turn; const c = await pageShot(doc, n, 2, 1400); if (mine !== turn || !api.alive()) return; view.replaceChildren(); boxes(view, c, { list: (marks[n] ||= []), look: "ink", onchange: tell }); });
      const find = async () => {
        const q = o.find.trim().toLowerCase(); if (!q) return api.toast("Type the words to find first."); let hits = 0; let first = 0;
        for (let n = 1; n <= doc.numPages; n++) {
          const p = await doc.getPage(n); const v = p.getViewport({ scale: 1 }); const { items } = await p.getTextContent(); let all = ""; const map = []; items.forEach((it, i) => { for (let k = 0; k < it.str.length; k++) map.push([i, k]); all += it.str; if (it.hasEOL || (items[i + 1] && !/\s$/.test(it.str) && Math.abs(items[i + 1].transform[4] - it.transform[4] - it.width) > 1)) { all += " "; map.push(null); } }); const low = all.toLowerCase(); if (low.length !== all.length) continue;
          for (let at = low.indexOf(q); at >= 0; at = low.indexOf(q, at + q.length)) {
            const by = {}; for (const m of map.slice(at, at + q.length)) if (m) { by[m[0]] ||= [m[1], m[1]]; by[m[0]][1] = m[1]; } hits++; first ||= n; const c = pen(canvas(1, 1));
            for (const [i, [a, b]] of Object.entries(by)) { const it = items[i]; c.font = `100px ${it.fontName}, Arial`; const full = c.measureText(it.str).width || 1; const l = c.measureText(it.str.slice(0, a)).width / full; const r = c.measureText(it.str.slice(0, b + 1)).width / full; const s = Math.hypot(it.transform[2], it.transform[3]); const ux = it.transform[0] / (Math.hypot(it.transform[0], it.transform[1]) || 1); const uy = it.transform[1] / (Math.hypot(it.transform[0], it.transform[1]) || 1);
              // A little wider than the word, so no edge of a letter peeks out.
              const pts = [[l * it.width - s * 0.3, -s * 0.32], [r * it.width + s * 0.3, s * 1.02]].flatMap(([x, y], _, z) => [[x, y], [x, z[0][1]], [x, z[1][1]]]).map(([x, y]) => v.convertToViewportPoint(it.transform[4] + ux * x - uy * y, it.transform[5] + uy * x + ux * y)); const xs = pts.map((z) => z[0] / v.width); const ys = pts.map((z) => z[1] / v.height); const x = clamp(Math.min(...xs), 0, 1); const y = clamp(Math.min(...ys), 0, 1); (marks[n] ||= []).push({ x, y, w: clamp(Math.max(...xs), 0, 1) - x, h: clamp(Math.max(...ys), 0, 1) - y }); }
          }
        }
        if (!hits) return api.toast(`“${o.find.trim()}” isn’t in this PDF as text. If it’s a scan, drag over it instead.`); nav.go(first); tell(); api.toast(`Found ${many(hits, "time")}. Check each page before you save.`);
      };
      host.append(el("div", { class: "edit-bar" }, el("button", { class: "btn btn-quiet", type: "button", onclick: find }, "Find and cover")), info, view, nav.node); nav.go(1);
      return { find, marks, values() { if (!Object.values(marks).flat().length) throw new Error("Cover something first. Drag across the words you want gone."); return { marks }; } };
    },
    async run([f], o, job) {
      const src = await pdf(f); const view = await pdfView(f); const out = await newPdf(); const { PDFName: N } = PDFLib; try { src.getForm().flatten(); } catch { /* no form, or an odd one: its fields are dropped below */ }
      // Links and form fields can point at other pages and drag the old ones along. Drop them all.
      for (const p of src.getPages()) for (const k of ["Annots", "AA", "B", "Metadata", "PieceInfo", "StructParents"]) p.node.delete(N.of(k));
      const n = src.getPageCount(); let changed = 0;
      for (let i = 1; i <= n; i++) {
        job.progress(i / n, `Page ${i} of ${n}`); const m = (o.marks[i] || []).filter((b) => b.w && b.h); if (!m.length) { out.addPage((await out.copyPages(src, [i - 1]))[0]); continue; }
        changed++; const c = await pageShot(view, i, o.dpi / 72, 8000); const x = pen(c); x.fillStyle = "#000"; for (const b of m) x.fillRect(Math.floor(b.x * c.width), Math.floor(b.y * c.height), Math.ceil(b.w * c.width) + 1, Math.ceil(b.h * c.height) + 1); const u = upright(src.getPage(i - 1)); out.addPage([u.w, u.h]).drawImage(await out.embedJpg(await bytes(await blob(c, "image/jpeg", 0.9))), { x: 0, y: 0, width: u.w, height: u.h });
      }
      view.destroy(); return { files: [await savePdf(out, rename(f, "blacked-out", "pdf"))], stats: [["Hidden", many(Object.values(o.marks).flat().length, "spot")], ["Pages changed", String(changed)]], note: "Pages you changed are now pictures, so the hidden words really are gone, and nothing on those pages can be selected or searched. Links, comments, bookmarks and the title were taken out too. Read it through once before you send it." };
    },
  });
})();
