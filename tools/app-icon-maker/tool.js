/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { canvas, pen, picture, draw, blob, bytes } = Kit;
  const ico = async (make) => {
    const sizes = [16, 32, 48]; const parts = await Promise.all(sizes.map(async (n) => bytes(await blob(make(n))))); const head = new DataView(new ArrayBuffer(6 + 16 * sizes.length)); head.setUint16(2, 1, true); head.setUint16(4, sizes.length, true); let at = head.byteLength;
    sizes.forEach((n, i) => { const p = 6 + i * 16; head.setUint8(p, n); head.setUint8(p + 1, n); head.setUint16(p + 4, 1, true); head.setUint16(p + 6, 32, true); head.setUint32(p + 8, parts[i].length, true); head.setUint32(p + 12, at, true); at += parts[i].length; });
    return new Blob([head, ...parts], { type: "image/x-icon" });
  };
  Workshop.tool("app-icon-maker", {
    sample: "object",
    noFile: "Using letters. Add a picture if you have one",
    options: [
      { id: "what", type: "pick", label: "What for", value: "web", of: [["web", "A website"], ["app", "A phone app"], ["hold", "A placeholder"]] },
      { id: "text", type: "text", label: "Letters, if there’s no picture", value: "O", show: (o) => o.what !== "hold" },
      { id: "label", type: "text", label: "Words on it", value: "", hint: "the size", show: (o) => o.what === "hold" },
      { id: "w", type: "number", label: "Width", min: 1, max: 8000, value: 1200, half: true, show: (o) => o.what === "hold" },
      { id: "h", type: "number", label: "Height", min: 1, max: 8000, value: 630, half: true, show: (o) => o.what === "hold" },
      { id: "shape", type: "pick", label: "Shape", value: "round", of: [["square", "Square"], ["round", "Rounded"], ["circle", "Circle"]], show: (o) => o.what === "web" },
      { id: "pad", type: "range", label: "Space around it", min: 0, max: 35, value: 8, unit: "%", show: (o) => o.what !== "hold" },
      { id: "clear", type: "toggle", label: "See-through background", value: false, show: (o) => o.what === "web" },
      { id: "back", type: "colour", label: "Background", value: "#ffcf33" },
      { id: "ink", type: "colour", label: "Letters", value: "#0e1626" },
      { id: "name", type: "text", label: "Site or app name", value: "My site", show: (o) => o.what === "web" },
    ],
    async run([f], o, job) {
      await document.fonts.load("800 40px Gabarito"); const img = f && o.what !== "hold" ? await picture(f) : null;
      if (o.what === "hold") {
        if (!(o.w >= 1 && o.h >= 1)) throw new Error("Type a width and a height."); const c = canvas(o.w, o.h); const x = pen(c); x.fillStyle = o.back; x.fillRect(0, 0, c.width, c.height); const t = o.label || `${c.width} × ${c.height}`; let s = c.height * 0.3; x.font = `800 ${s}px Gabarito, sans-serif`; s *= Math.min(1, (c.width * 0.82) / x.measureText(t).width); x.font = `800 ${s}px Gabarito, sans-serif`; x.fillStyle = o.ink; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, c.width / 2, c.height / 2);
        return { files: [{ name: `placeholder-${c.width}x${c.height}.png`, blob: await blob(c) }] };
      }
      if (!img && !o.text.trim()) throw new Error("Type a letter, or add a picture.");
      const make = (n, { shape = o.shape, clear = o.clear, pad = o.pad } = {}) => {
        const c = canvas(n, n); const x = pen(c); x.beginPath(); x.roundRect(0, 0, n, n, shape === "circle" ? n / 2 : shape === "round" ? n * 0.22 : 0); x.clip(); if (!clear) { x.fillStyle = o.back; x.fillRect(0, 0, n, n); } const room = n * (1 - (pad / 100) * 2);
        if (img) { const k = Math.min(room / img.w, room / img.h); let src = img; if (k < 0.5) { let t = draw(img); while (t.width * 0.5 > img.w * k) t = draw(t, t.width / 2, t.height / 2); src = t; } x.drawImage(src, (n - img.w * k) / 2, (n - img.h * k) / 2, img.w * k, img.h * k); }
        else { const t = o.text.trim(); let s = room; x.font = `800 ${s}px Gabarito, sans-serif`; const m = x.measureText(t); s *= Math.min(1, room / m.width); x.font = `800 ${s}px Gabarito, sans-serif`; const q = x.measureText(t); x.fillStyle = o.ink; x.textAlign = "center"; x.fillText(t, n / 2, n / 2 + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2); }
        return c;
      };
      const solid = { shape: "square", clear: false }; const safe = { ...solid, pad: Math.max(o.pad, 14) };
      const want = o.what === "web" ? [["favicon-16x16.png", 16], ["favicon-32x32.png", 32], ["favicon-96x96.png", 96], ["apple-touch-icon.png", 180, solid], ["icon-192.png", 192], ["icon-512.png", 512], ["icon-maskable-512.png", 512, safe]]
        : [["ios-app-store-1024.png", 1024, solid], ["iphone-180.png", 180, solid], ["iphone-120.png", 120, solid], ["ipad-167.png", 167, solid], ["ipad-152.png", 152, solid], ["google-play-512.png", 512, solid], ["android-mdpi-48.png", 48, solid], ["android-hdpi-72.png", 72, solid], ["android-xhdpi-96.png", 96, solid], ["android-xxhdpi-144.png", 144, solid], ["android-xxxhdpi-192.png", 192, solid]];
      const files = await job.each(want, async ([name, n, how]) => ({ name, blob: await blob(make(n, how)), note: `${n} × ${n}` }));
      if (o.what === "app") return { files };
      files.unshift({ name: "favicon.ico", blob: await ico((n) => make(n)), note: "16, 32 and 48" });
      files.push({ name: "site.webmanifest", note: "for phones", blob: new Blob([JSON.stringify({ name: o.name, short_name: o.name, icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }], theme_color: o.back, background_color: o.back, display: "standalone" }, null, 2)], { type: "application/manifest+json" }) });
      return { files, text: `<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">`, mono: true, note: "Put the files in the main folder of your site, then paste these lines into the head of your page." };
    },
  });
})();
