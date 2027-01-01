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

  /* ---------- More jobs. Each one is: name, boxes to fill in, and how to do it. ---------- */
  const FONTS = { round: 'Gabarito, "Trebuchet MS", sans-serif', book: 'Georgia, "Times New Roman", serif', type: '"Courier New", Consolas, monospace', loud: 'Impact, "Arial Narrow Bold", sans-serif' };
  const FACES = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  const light = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#0e1626" : "#ffffff"; };
  const MORE = {
    "text-logo-maker": ["A logo from words", { name: ["Name", "Tiny Mugs"], tag: ["Small line", "One sip at a time"], font: ["Letters", "round", [["round", "Round"], ["book", "Bookish"], ["type", "Typewriter"], ["loud", "Loud"]]], mark: ["Shape beside it", "circle", [["none", "None"], ["circle", "Circle with a letter"], ["square", "Square with a letter"], ["ring", "Ring with a letter"], ["bar", "Line underneath"]]], lay: ["Layout", "side", { type: "pick", of: [["side", "Side by side"], ["stack", "Stacked"]], show: (v) => !["none", "bar"].includes(v.mark) }], caps: ["All capitals", false], gap: ["Space between letters", 0, { type: "range", min: -5, max: 30, unit: "%" }], ink: ["Letters", "#0e1626"], pop: ["Shape colour", "#ff6b1a", { show: (v) => v.mark !== "none" }], back: ["Background", "#ffffff"] }, async (v) => {
      const big = (v.caps ? v.name.toUpperCase() : v.name).trim(); if (!big) throw new Error("Type a name first."); const f = FONTS[v.font]; try { await document.fonts.load(`800 40px ${f}`); } catch { /* use the next font in the list */ } const small = v.tag.trim(); const shape = ["circle", "square", "ring"].includes(v.mark); const first = [...new Intl.Segmenter().segment(big)][0].segment.toUpperCase();
      const make = (ink, pop, back, hole) => {
        const probe = pen(canvas(1, 1)); const z = 300; const set = (x, size, weight) => { x.font = `${weight} ${size}px ${f}`; x.letterSpacing = `${(size * v.gap) / 100}px`; }; const wide = (t, size, weight) => { set(probe, size, weight); return Math.max(1, probe.measureText(t).width - (size * v.gap) / 100); }; const bw = wide(big, z, 800); const s = small ? Math.min(z * 0.34, (z * 0.34 * bw * 1.05) / wide(small, z * 0.34, 500)) : 0; const sw = small ? wide(small, s, 500) : 0; const tw = Math.max(bw, sw); const th = z * 0.95 + (v.mark === "bar" ? z * 0.28 : 0) + (small ? s * 1.5 : 0); const d = shape ? (v.lay === "side" ? Math.max(th, z * 1.1) : z * 1.5) : 0; const g = shape ? z * 0.3 : 0; const side = v.lay === "side"; const pad = z * 0.5;
        const w = shape && side ? d + g + tw : Math.max(tw, d); const h = shape && !side ? d + g + th : Math.max(th, d); const k = Math.min(1, 4000 / (w + pad * 2)); const c = canvas((w + pad * 2) * k, (h + pad * 2) * k); const x = pen(c); x.scale(k, k); if (back) { x.fillStyle = back; x.fillRect(0, 0, w + pad * 2, h + pad * 2); } x.translate(pad, pad);
        if (shape) { const mx = side ? 0 : (w - d) / 2; const my = side ? (h - d) / 2 : 0; x.fillStyle = x.strokeStyle = pop; x.beginPath(); if (v.mark === "square") x.roundRect(mx, my, d, d, d * 0.22); else x.arc(mx + d / 2, my + d / 2, v.mark === "ring" ? d * 0.45 : d / 2, 0, 7); if (v.mark === "ring") { x.lineWidth = d * 0.1; x.stroke(); } else x.fill(); set(x, d * 0.56, 800); x.letterSpacing = "0px"; x.textAlign = "center"; const m = x.measureText(first); if (v.mark !== "ring") { if (hole) x.globalCompositeOperation = "destination-out"; x.fillStyle = hole ? "#000" : light(pop); } x.fillText(first, mx + d / 2, my + d / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); x.globalCompositeOperation = "source-over"; }
        const mid = !(shape && side); const left = mid ? 0 : d + g; let y = shape && !side ? d + g : (h - th) / 2; x.fillStyle = ink; x.textAlign = "left"; const put = (t, size, weight, by, own) => { set(x, size, weight); x.fillText(t, left + (mid ? (w - own) / 2 : 0), by); }; put(big, z, 800, y + z * 0.78, bw); y += z * 0.95; if (v.mark === "bar") { x.fillStyle = pop; x.beginPath(); x.roundRect((w - bw) / 2, y + z * 0.06, bw, z * 0.09, z * 0.045); x.fill(); x.fillStyle = ink; y += z * 0.28; } if (small) put(small, s, 500, y + s * 1.05, sw); return c;
      };
      const list = [["logo.png", make(v.ink, v.pop, v.back), "your colours"], ["logo-clear.png", make(v.ink, v.pop, null), "see-through behind"], ["logo-black.png", make("#000000", "#000000", null, true), "all black"], ["logo-white.png", make("#ffffff", "#ffffff", null, true), "all white, for dark places"]];
      return { files: await Promise.all(list.map(async ([name, c, note]) => ({ name, blob: await blob(c), note }))), stats: [["Size", `${list[0][1].width} × ${list[0][1].height}`]], note: "A simple logo from words and shapes. Before you use a name for a business, check nobody else has it." };
    }],
    "emoji-favicon": ["A website icon from an emoji", { face: ["Emoji", "☕"], shape: ["Behind it", "none", [["none", "Nothing"], ["round", "Rounded square"], ["circle", "Circle"], ["square", "Square"]]], back: ["Colour behind it", "#ffcf33", { show: (v) => v.shape !== "none" }] }, async (v, _, job) => {
      const t = v.face.trim() && [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(v.face.trim())][0].segment; if (!t) throw new Error("Type or paste an emoji first.");
      // Draw it once, find where the ink really is, then put that in the middle.
      const s = 512; const a = canvas(s * 1.5, s * 1.5); const x = pen(a); x.font = `${s}px ${FACES}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#0e1626"; x.fillText(t, a.width / 2, a.height / 2); const d = x.getImageData(0, 0, a.width, a.height).data; let [l, u, r, b] = [a.width, a.height, -1, -1]; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) { const p = (i - 3) / 4; const q = p % a.width; const w = Math.floor(p / a.width); if (q < l) l = q; if (q > r) r = q; if (w < u) u = w; if (w > b) b = w; } if (r < 0) throw new Error("This device can’t draw that emoji. Try another one."); const iw = r - l + 1; const ih = b - u + 1; const art = canvas(iw, ih); pen(art).drawImage(a, -l, -u);
      const make = (n, shape = v.shape, pad = shape === "none" ? 0 : 0.14) => { const c = canvas(n, n); const q = pen(c); if (shape !== "none") { q.fillStyle = v.back; q.beginPath(); q.roundRect(0, 0, n, n, shape === "circle" ? n / 2 : shape === "round" ? n * 0.22 : 0); q.fill(); } const k = (n * (1 - pad * 2)) / Math.max(iw, ih); let src = art; while (src.width > iw * k * 2) src = draw(src, src.width / 2, src.height / 2); q.imageSmoothingQuality = "high"; q.drawImage(src, (n - iw * k) / 2, (n - ih * k) / 2, iw * k, ih * k); return c; };
      const want = [["favicon-32x32.png", 32], ["favicon-96x96.png", 96], ["apple-touch-icon.png", 180, "square"], ["icon-192.png", 192], ["icon-512.png", 512]]; const files = await job.each(want, async ([name, n, how]) => ({ name, blob: await blob(make(n, how)), note: `${n} × ${n}` })); files.unshift({ name: "favicon.ico", blob: await ico((n) => make(n)), note: "16, 32 and 48" });
      const line = `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">${Kit.esc(t)}</text></svg>`)}">`;
      return { files, mono: true, text: `<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n\n<!-- Or use this one line on its own, with no files -->\n${line}`, note: "The pictures use the emoji as your own device draws it. With the one line, each visitor sees their own device’s version." };
    }],
  };
  Kit.more("app-icon-maker", {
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
  }, MORE);
})();
