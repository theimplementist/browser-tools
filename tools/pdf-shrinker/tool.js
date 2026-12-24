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
    options: [{ id: "how", type: "pick", label: "How hard to squeeze", value: "mid", of: [["soft", "A little"], ["mid", "A lot"], ["hard", "Flatten it"]] }],
    async run(files, o, job) {
      const [side, q] = { soft: [2000, 0.8], mid: [1300, 0.62], hard: [850, 0.42] }[o.how]; let was = 0; let now = 0; let pics = 0; let kept = 0; const parts = { Pictures: 0, Fonts: 0, "Everything else": 0 };
      const out = await job.each(files, async (f, _, sub) => {
        const d = await pdf(f); const { PDFName: N, PDFRawStream, PDFDict, PDFArray, PDFRef } = PDFLib; const list = d.context.enumerateIndirectObjects(); const fonts = new Set();
        for (const [, x] of list) if (x instanceof PDFDict) for (const k of ["FontFile", "FontFile2", "FontFile3"]) { const r = x.get(N.of(k)); if (r instanceof PDFRef) fonts.add(r.toString()); }
        for (let i = 0; i < list.length; i++) {
          const [ref, x] = list[i]; if (i % 40 === 0) { sub(i / list.length); await pause(); } if (!(x instanceof PDFRawStream)) continue;
          const get = (k) => x.dict.lookup(N.of(k)); const len = x.contents.length; const isPic = get("Subtype") === N.of("Image"); parts[isPic ? "Pictures" : fonts.has(ref.toString()) ? "Fonts" : "Everything else"] += len;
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
        let r = await savePdf(d, rename(f, "small", "pdf")); if (r.blob.size >= f.size) { r = { name: r.name, blob: f }; kept++; } was += f.size; now += r.blob.size; return { ...r, note: `${size(f.size)} → ${size(r.blob.size)}` };
      });
      const all = Object.values(parts).reduce((a, b) => a + b, 0) || 1;
      return { files: out, stats: [["Before", size(was)], ["After", size(now)], ["Smaller by", `${Math.round((1 - now / was) * 100)}%`], ["Pictures shrunk", String(pics)]], note: `${kept ? `${kept === files.length ? "This was" : `${many(kept, "file was", "files were")}`} already as small as this gets, so nothing was changed there. ` : ""}What took up the room: ${Object.entries(parts).map(([k, v]) => `${k.toLowerCase()} ${Math.round((v / all) * 100)}%`).join(", ")}.` };
    },
  });
})();
