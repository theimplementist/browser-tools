/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { base, ext, canvas, pen, picture, draw, blob, flat, bytes } = Kit;
  const ico = async (img) => {
    const sizes = [16, 32, 48, 256]; const parts = [];
    for (const n of sizes) { const c = canvas(n, n); const k = Math.min(n / img.w, n / img.h); pen(c).drawImage(img, (n - img.w * k) / 2, (n - img.h * k) / 2, img.w * k, img.h * k); parts.push(await bytes(await blob(c))); }
    const head = new DataView(new ArrayBuffer(6 + 16 * sizes.length)); head.setUint16(2, 1, true); head.setUint16(4, sizes.length, true); let at = head.byteLength;
    sizes.forEach((n, i) => { const p = 6 + i * 16; head.setUint8(p, n % 256); head.setUint8(p + 1, n % 256); head.setUint16(p + 4, 1, true); head.setUint16(p + 6, 32, true); head.setUint32(p + 8, parts[i].length, true); head.setUint32(p + 12, at, true); at += parts[i].length; });
    return new Blob([head, ...parts], { type: "image/x-icon" });
  };
  const bmp = (c) => {
    const { width: w, height: h } = c; const d = pen(c).getImageData(0, 0, w, h).data; const row = Math.ceil((w * 3) / 4) * 4;
    const v = new DataView(new ArrayBuffer(54 + row * h)); v.setUint16(0, 0x424d); v.setUint32(2, v.byteLength, true); v.setUint32(10, 54, true); v.setUint32(14, 40, true); v.setInt32(18, w, true); v.setInt32(22, h, true); v.setUint16(26, 1, true); v.setUint16(28, 24, true); v.setUint32(34, row * h, true); v.setUint32(38, 2835, true); v.setUint32(42, 2835, true);
    const u = new Uint8Array(v.buffer);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((h - 1 - y) * w + x) * 4; const t = 54 + y * row + x * 3; u[t] = d[s + 2]; u[t + 1] = d[s + 1]; u[t + 2] = d[s]; }
    return new Blob([v], { type: "image/bmp" });
  };
  Workshop.tool("image-converter", {
    sample: "photo",
    options: [
      { id: "to", type: "pick", label: "Turn it into", value: "png", of: [["jpg", "JPG"], ["png", "PNG"], ["webp", "WebP"], ["ico", "ICO"], ["bmp", "BMP"], ["base64", "Text code"]] },
      { id: "q", type: "range", label: "Quality", min: 10, max: 100, value: 92, unit: "%", show: (o) => o.to === "jpg" || o.to === "webp" },
      { id: "back", type: "colour", label: "Behind see-through parts", value: "#ffffff", show: (o) => o.to === "jpg" || o.to === "bmp" },
    ],
    async run(files, o, job) {
      if (o.to === "base64") {
        const lines = await job.each(files, async (f) => { await picture(f); return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error(`${f.name} couldn’t be read.`)); r.readAsDataURL(f); }); });
        return { text: lines.join("\n\n"), mono: true, stats: [["Characters", lines.join("").length.toLocaleString("en-US")]], note: "Paste this straight into the src of an image tag, or into url() in CSS." };
      }
      let grew = 0; let gifs = 0;
      const out = await job.each(files, async (f) => {
        const img = await picture(f); let k = 1;
        if (ext(f.name) === "gif") gifs++;
        if (/svg/.test(f.type) || ext(f.name) === "svg") { k = Math.max(1, 1024 / Math.max(img.w, img.h)); if (k > 1) grew++; }
        const name = `${base(f.name)}.${o.to}`;
        if (o.to === "ico") return { name, blob: await ico(img) };
        const c = draw(img, img.w * k, img.h * k);
        if (o.to === "bmp") return { name, blob: bmp(flat(c, o.back)) };
        return { name, blob: await blob(o.to === "jpg" ? flat(c, o.back) : c, Kit.TYPES[o.to], o.q / 100) };
      });
      return { files: out, note: [o.to === "ico" ? "Each ICO holds four sizes: 16, 32, 48 and 256 pixels." : "", grew ? "Small SVGs were drawn 1024 pixels wide, so they stay sharp." : "", gifs ? "Only the first frame of a moving GIF is kept. GIF Maker can take out every frame." : ""].filter(Boolean).join(" ") };
    },
  });
})();
