/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { size, base, blob, pen, pdfView, pageShot, pages, need, many } = Kit;
  // One TIFF file with every page in it. Squeezed without losing anything.
  const tiff = (list, dpi) => {
    const parts = []; let at = 8; const put = (u) => { const here = at; parts.push(u); at += u.length; if (at % 2) { parts.push(new Uint8Array(1)); at++; } return here; }; const heads = [];
    for (const p of list) { const strip = put(p.data); const bits = new Uint8Array(6); [8, 8, 8].forEach((b, i) => { bits[i * 2] = b; }); const b = put(bits); const r = new Uint8Array(8); const v = new DataView(r.buffer); v.setUint32(0, dpi, true); v.setUint32(4, 1, true); heads.push({ ...p, strip, b, r: put(r) }); }
    const first = at; heads.forEach((h, i) => { const rows = [[256, 4, 1, h.w], [257, 4, 1, h.h], [258, 3, 3, h.b], [259, 3, 1, 8], [262, 3, 1, 2], [273, 4, 1, h.strip], [277, 3, 1, 3], [278, 4, 1, h.h], [279, 4, 1, h.data.length], [282, 5, 1, h.r], [283, 5, 1, h.r], [296, 3, 1, 2]]; const u = new Uint8Array(6 + rows.length * 12); const v = new DataView(u.buffer); v.setUint16(0, rows.length, true); rows.forEach(([tag, type, n, x], k) => { const o = 2 + k * 12; v.setUint16(o, tag, true); v.setUint16(o + 2, type, true); v.setUint32(o + 4, n, true); v.setUint32(o + 8, x, true); }); const size2 = u.length + (u.length % 2); v.setUint32(u.length - 4, i === heads.length - 1 ? 0 : at + size2, true); put(u); });
    const head = new Uint8Array([0x49, 0x49, 42, 0, 0, 0, 0, 0]); new DataView(head.buffer).setUint32(4, first, true); return new Blob([head, ...parts], { type: "image/tiff" });
  };
  Workshop.tool("pdf-to-pictures", {
    sample: "pdf",
    jobs: { "pdf-to-jpg": { to: "jpg" }, "pdf-to-png": { to: "png" }, "pdf-to-webp": { to: "webp" }, "pdf-to-tiff": { to: "tif" }, "pdf-images": { what: "in" } },
    options: [
      { id: "what", type: "pick", label: "Take", value: "pages", of: [["pages", "Whole pages"], ["in", "Only the pictures inside"]] },
      { id: "to", type: "pick", label: "Save as", value: "jpg", of: [["jpg", "JPG"], ["png", "PNG"], ["webp", "WebP"], ["tif", "TIFF"]] },
      { id: "dpi", type: "pick", label: "Sharpness", value: 150, of: [[96, "Screen"], [150, "Good"], [300, "Print"], [600, "Finest"]], show: (o) => o.what === "pages" },
      { id: "pages", type: "text", label: "Pages", value: "1-last", hint: "1-3, 7, last" },
    ],
    async run([f], o, job) {
      const d = await pdfView(f); const list = pages(o.pages, d.numPages); if (!list.length) throw new Error("Write which pages you want, like 1-3, 7, last."); const w = String(d.numPages).length;
      if (o.what === "in") {
        await need("reader"); const seen = new Set(); const files = []; for (const [i, n] of list.entries()) { job.progress(i / list.length, `Page ${n + 1}`); let k = 0; for (const p of await Kit.reader.pictures(d, n + 1)) { if (seen.has(p.id)) continue; seen.add(p.id); const c = await p.get(); if (!c || c.width * c.height < 64) continue; k++; const e = o.to === "tif" ? "png" : o.to; files.push({ name: `${base(f.name)}-page${n + 1}-${k}.${e}`, blob: await blob(e === "jpg" ? Kit.flat(c) : c, Kit.TYPES[e], 0.94), note: `${c.width} × ${c.height}` }); } job.check(); } d.destroy();
        if (!files.length) throw new Error("There are no pictures inside those pages. Shapes and drawn lines don’t count. To save how a page looks, pick “Whole pages”."); return { files, stats: [["Pictures", String(files.length)], ["Total", size(files.reduce((a, x) => a + x.blob.size, 0))]], note: "Each picture comes out at the size it was stored. One used on many pages is saved once." };
      }
      if (o.to === "tif") { await need("fflate"); const got = await job.each(list, async (n) => { const c = await pageShot(d, n + 1, o.dpi / 72, 12000); const s = pen(c).getImageData(0, 0, c.width, c.height).data; const u = new Uint8Array(c.width * c.height * 3); for (let a = 0, b = 0; a < s.length; a += 4) { u[b++] = s[a]; u[b++] = s[a + 1]; u[b++] = s[a + 2]; } return { w: c.width, h: c.height, data: fflate.zlibSync(u, { level: 6 }) }; }); d.destroy(); const b = tiff(got, o.dpi); return { files: [{ name: `${base(f.name)}.tif`, blob: b, note: many(got.length, "page") }], stats: [["Pages", String(got.length)], ["File", size(b.size)]], note: "One TIFF with every page inside. Browsers can’t show TIFFs, so open it in a photo or fax program." }; }
      const files = await job.each(list, async (n) => { const c = await pageShot(d, n + 1, o.dpi / 72, 12000); return { name: `${base(f.name)}-${String(n + 1).padStart(w, "0")}.${o.to}`, blob: await blob(c, Kit.TYPES[o.to], 0.92) }; }); d.destroy();
      return { files, stats: [["Pictures", String(files.length)], ["Total", size(files.reduce((a, x) => a + x.blob.size, 0))]] };
    },
  });
})();
