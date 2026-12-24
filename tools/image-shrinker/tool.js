/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { size, base, ext, many, pen, picture, draw, blob, flat, need } = Kit;
  Workshop.tool("image-shrinker", {
    sample: "photo",
    compare: true,
    options: [
      { id: "q", type: "range", label: "Quality", min: 10, max: 95, value: 75, unit: "%" },
      { id: "to", type: "pick", label: "Save as", value: "same", of: [["same", "Same as it was"], ["jpg", "JPG"], ["webp", "WebP"], ["png", "PNG"]] },
      { id: "side", type: "pick", label: "Longest side", value: 0, of: [[0, "Leave it"], [2560, "2560 px"], [1920, "1920 px"], [1280, "1280 px"], [800, "800 px"]] },
      { id: "cap", type: "number", label: "Or fit under a size", min: 5, value: null, unit: "KB", hint: "no limit", keep: false },
    ],
    async run(files, o, job) {
      const out = []; let kept = 0;
      await job.each(files, async (f, i, sub) => {
        if (ext(f.name) === "gif") throw new Error(`${f.name} is a GIF, and shrinking it here would stop it moving. Open it in GIF Maker instead.`);
        const img = await picture(f); const k = o.side ? Math.min(1, o.side / Math.max(img.w, img.h)) : 1;
        const from = { jpeg: "jpg", jpg: "jpg", webp: "webp" }[ext(f.name)] || "png"; const to = o.to === "same" ? from : o.to;
        const make = async (q, scale) => {
          const c = draw(img, img.w * scale, img.h * scale);
          if (to !== "png") return blob(to === "jpg" ? flat(c) : c, Kit.TYPES[to], q / 100);
          await need("upng");
          const colours = q > 92 ? 0 : Math.round(Math.max(8, (q / 92) * 256));
          const whole = await blob(c, "image/png");
          const few = new Blob([UPNG.encode([pen(c).getImageData(0, 0, c.width, c.height).data.buffer], c.width, c.height, colours)], { type: "image/png" });
          return few.size < whole.size ? few : whole;
        };
        sub(0.3);
        let b = await make(o.q, k);
        if (o.cap) {
          let q = o.q; let s = k;
          for (let n = 0; b.size > o.cap * 1000 && n < 14; n++) { job.check(); if (q > 35) q = Math.max(35, q - 15); else s *= 0.8; b = await make(q, s); sub(Math.min(0.95, 0.3 + n / 20)); }
          if (b.size > o.cap * 1000) throw new Error(`${f.name} won’t go under ${o.cap} KB and still look like anything. Try a bigger limit.`);
        }
        // Never hand back something bigger than what came in.
        const same = b.size >= f.size && to === from && k === 1; if (same) kept++;
        out.push({ name: `${base(f.name)}-small.${to}`, blob: same ? f : b, note: `${size(f.size)} → ${size(same ? f.size : b.size)}` });
      });
      const was = files.reduce((a, f) => a + f.size, 0); const now = out.reduce((a, f) => a + f.blob.size, 0);
      return { files: out, stats: [["Before", size(was)], ["After", size(now)], now <= was ? ["Smaller by", `${Math.round((1 - now / was) * 100)}%`] : ["Bigger by", `${Math.round((now / was - 1) * 100)}%`]], note: kept ? `${kept === files.length ? "It was" : `${many(kept, "picture was", "pictures were")}`} already as small as this gets, so the original is kept. Lower the quality to squeeze harder.` : "" };
    },
  });
})();
