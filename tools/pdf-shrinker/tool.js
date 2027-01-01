/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { pause, size, rename, many, canvas, pen, picture, draw, blob, bytes, pdf, savePdf } = Kit;
  // Undoes the "difference from the pixel before" trick that PDF pictures often use.
  const unfilter = (d, w, h, n) => {
    const row = w * n; const o = new Uint8Array(row * h);
    for (let y = 0; y < h; y++) { const f = d[y * (row + 1)]; for (let i = 0; i < row; i++) { const v = d[y * (row + 1) + 1 + i]; const a = i >= n ? o[y * row + i - n] : 0; const b = y ? o[(y - 1) * row + i] : 0; const c = y && i >= n ? o[(y - 1) * row + i - n] : 0; let p = 0; if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = (a + b) >> 1; else if (f === 4) { const q = a + b - c; const x = Math.abs(q - a); const y2 = Math.abs(q - b); const z = Math.abs(q - c); p = x <= y2 && x <= z ? a : y2 <= z ? b : c; } o[y * row + i] = v + p; } }
    return o;
  };
  Workshop.tool("pdf-shrinker", {
    sample: "pdf",
    options: [{ id: "how", type: "pick", label: "How hard to squeeze", value: "mid", of: [["soft", "A little"], ["mid", "A lot"], ["hard", "Flatten it"], ["fit", "To fit a size"]] },
      { id: "kb", type: "number", label: "Fit under", min: 10, max: 100000, step: 10, value: 200, unit: "KB", show: (o) => o.how === "fit" }, { id: "flat", type: "toggle", label: "If it’s still too big, turn pages into pictures", value: false, show: (o) => o.how === "fit" }],
    jobs: { "compress-pdf-to-100kb": { how: "fit", kb: 100 }, "compress-pdf-to-200kb": { how: "fit", kb: 200 }, "compress-pdf-to-size": { how: "fit" } },
    async run(files, o, job) {
      const STEPS = { soft: [[2000, 0.8]], mid: [[1300, 0.62]], hard: [[850, 0.42]], fit: [[2000, 0.8], [1600, 0.7], [1300, 0.62], [1050, 0.5], [850, 0.42], [650, 0.36], [480, 0.3], [340, 0.26]] }[o.how]; const limit = o.how === "fit" ? Math.round(+o.kb * 1000) : 0; if (o.how === "fit" && !(limit >= 10000)) throw new Error("Type a size of 10 KB or more."); let over = 0; let flat = 0; let was = 0; let now = 0; let pics = 0; let kept = 0; const parts = { Pictures: 0, Fonts: 0, "Everything else": 0 };
      // Draws each page as a picture, sharp first, until the file fits. Words stop being words, so people have to ask for it.
      const asPictures = async (f, sub) => { const doc = await Kit.pdfView(f); let best; for (const [px, k] of [[1700, 0.6], [1300, 0.5], [1000, 0.42], [800, 0.36], [600, 0.3], [450, 0.25]]) { const d = await Kit.newPdf(); for (let n = 1; n <= doc.numPages; n++) { const v = (await doc.getPage(n)).getViewport({ scale: 1 }); const c = Kit.flat(await Kit.pageShot(doc, n, 6, px)); d.addPage([v.width, v.height]).drawImage(await d.embedJpg(await bytes(await blob(c, "image/jpeg", k))), { x: 0, y: 0, width: v.width, height: v.height }); sub(n / doc.numPages); await pause(); } best = await savePdf(d, rename(f, "small", "pdf")); if (best.blob.size <= limit) break; } return best; };
      const squeeze = async (f, side, q, sub, first) => {
        const d = await pdf(f); let pics = 0; const { PDFName: N, PDFRawStream, PDFDict, PDFArray, PDFRef } = PDFLib; const list = d.context.enumerateIndirectObjects(); const fonts = new Set();
        for (const [, x] of list) if (x instanceof PDFDict) for (const k of ["FontFile", "FontFile2", "FontFile3"]) { const r = x.get(N.of(k)); if (r instanceof PDFRef) fonts.add(r.toString()); }
        for (let i = 0; i < list.length; i++) {
          const [ref, x] = list[i]; if (i % 40 === 0) { sub(i / list.length); await pause(); } if (!(x instanceof PDFRawStream)) continue;
          const get = (k) => x.dict.lookup(N.of(k)); const len = x.contents.length; const isPic = get("Subtype") === N.of("Image"); if (first) parts[isPic ? "Pictures" : fonts.has(ref.toString()) ? "Fonts" : "Everything else"] += len;
          if (!isPic || len < 4000 || get("ImageMask")) continue; const w = get("Width")?.asNumber?.(); const h = get("Height")?.asNumber?.(); if (!w || !h) continue;
          let filter = get("Filter"); if (filter instanceof PDFArray) { if (filter.size() !== 1) continue; filter = filter.lookup(0); } let space = get("ColorSpace"); let ch = space === N.of("DeviceRGB") ? 3 : space === N.of("DeviceGray") ? 1 : 0;
          if (space instanceof PDFArray && space.lookup(0) === N.of("ICCBased")) ch = space.lookup(1).dict.lookup(N.of("N"))?.asNumber() || 0;
          if (ch !== 1 && ch !== 3) continue; let c;
          try {
            if (filter === N.of("DCTDecode")) c = draw(await picture(new Blob([x.contents], { type: "image/jpeg" })));
            else if (filter === N.of("FlateDecode") && get("BitsPerComponent")?.asNumber() === 8) {
              let raw = PDFLib.decodePDFRawStream(PDFRawStream.of(d.context.obj({ Filter: "FlateDecode" }), x.contents)).decode(); let parm = get("DecodeParms"); if (parm instanceof PDFArray) parm = parm.lookup(0); const pred = parm?.lookup?.(N.of("Predictor"))?.asNumber() || 1; if (pred >= 10) raw = unfilter(raw, w, h, ch); else if (pred !== 1) continue; if (raw.length < w * h * ch) continue;
              c = canvas(w, h); const p = pen(c); const im = p.createImageData(w, h); for (let a = 0, b = 0; a < w * h; a++, b += ch) im.data.set([raw[b], raw[b + (ch > 1 ? 1 : 0)], raw[b + (ch > 1 ? 2 : 0)], 255], a * 4); p.putImageData(im, 0, 0);
            } else continue;
          } catch { continue; }
          const k = Math.min(1, side / Math.max(c.width, c.height)); if (k < 1) c = draw(c, c.width * k, c.height * k); const b = await bytes(await blob(c, "image/jpeg", q)); if (b.length > len * 0.92) continue;
          const dict = x.dict.clone(d.context); for (const k2 of ["DecodeParms", "Decode", "Length"]) dict.delete(N.of(k2)); dict.set(N.of("Filter"), N.of("DCTDecode")); dict.set(N.of("ColorSpace"), N.of("DeviceRGB")); dict.set(N.of("BitsPerComponent"), d.context.obj(8)); dict.set(N.of("Width"), d.context.obj(c.width)); dict.set(N.of("Height"), d.context.obj(c.height)); d.context.assign(ref, PDFRawStream.of(dict, b)); pics++;
        }
        return { ...(await savePdf(d, rename(f, "small", "pdf"))), pics };
      };
      const out = await job.each(files, async (f, _, sub) => {
        let r; if (limit && f.size <= limit) r = { name: rename(f, "small", "pdf"), blob: f, pics: 0 }; else for (const [i, [side, q]] of STEPS.entries()) { const t = await squeeze(f, side, q, (v) => sub((i + v) / STEPS.length), !i); if (!r || t.blob.size < r.blob.size) r = t; if (!limit || r.blob.size <= limit || (!t.pics && !i)) break; job.check?.(); } pics += r.pics;
        if (limit && r.blob.size > limit && o.flat) { const t = await asPictures(f, sub); if (t.blob.size < r.blob.size) { r = t; flat++; } } if (limit && Math.min(r.blob.size, f.size) > limit) over++;
        if (r.blob.size >= f.size) { r = { name: r.name, blob: f }; kept++; } was += f.size; now += r.blob.size; return { name: r.name, blob: r.blob, note: `${size(f.size)} → ${size(r.blob.size)}` };
      });
      const all = Object.values(parts).reduce((a, b) => a + b, 0) || 1;
      return { files: out, stats: [["Before", size(was)], ["After", size(now)], ["Smaller by", `${Math.round((1 - now / was) * 100)}%`], ["Pictures shrunk", String(pics)]], note: `${over ? `${many(over, "file")} couldn’t get under ${size(limit)}. ${o.flat ? "It has too many pages for that size. Split it first." : "Most of what’s left is words and fonts. Turn on “turn pages into pictures” to go smaller."} ` : ""}${flat ? "The pages are pictures now, so the words can’t be searched or copied. " : ""}${kept ? `${kept === files.length ? "This was" : `${many(kept, "file was", "files were")}`} already as small as this gets, so nothing was changed there. ` : ""}What took up the room: ${Object.entries(parts).map(([k, v]) => `${k.toLowerCase()} ${Math.round((v / all) * 100)}%`).join(", ")}.` };
    },
  });
})();
