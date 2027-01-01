/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { picture, draw, blob, base, flat, need, canvas, pen } = Kit;
  // Draw the ink in a ring around itself, so every line grows by r.
  const swell = (c, r) => { const n = canvas(c.width, c.height); const x = pen(n); x.drawImage(c, 0, 0); for (const k of r > 2 ? [1, 0.5] : [1]) for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; x.drawImage(c, Math.cos(a) * r * k, Math.sin(a) * r * k); } return n; };
  const thicker = (c, by) => {
    const r = (Math.abs(by) * Math.max(c.width, c.height)) / 1400; const m = Math.ceil(r) + 1; const n = canvas(c.width + m * 2, c.height + m * 2); pen(n).drawImage(c, m, m); if (by > 0) return swell(n, r);
    // To thin the ink, swell the empty part into it.
    const gap = canvas(n.width, n.height); const x = pen(gap); x.fillRect(0, 0, n.width, n.height); x.globalCompositeOperation = "destination-out"; x.drawImage(n, 0, 0); const y = pen(n); y.globalCompositeOperation = "destination-out"; y.drawImage(swell(gap, r), 0, 0); return n;
  };
  // The way the ink runs, in degrees. Nothing for round things like thumbprints, which have no lean to find.
  const lean = (c) => { const k = Math.min(1, 500 / Math.max(c.width, c.height)); const t = draw(c, c.width * k, c.height * k); const p = pen(t).getImageData(0, 0, t.width, t.height).data; let n = 0; let a = 0; let b = 0; let xx = 0; let yy = 0; let xy = 0; for (let y = 0, i = 3; y < t.height; y++) for (let x = 0; x < t.width; x++, i += 4) { const v = p[i] / 255; if (v > 0.35) { n += v; a += x * v; b += y * v; xx += x * x * v; yy += y * y * v; xy += x * y * v; } } if (!n) return 0; a /= n; b /= n; xx = xx / n - a * a; yy = yy / n - b * b; xy = xy / n - a * b; const d = Math.hypot(xx - yy, 2 * xy); if ((xx + yy + d) / Math.max(1e-6, xx + yy - d) < 2.5) return 0; const g = (Math.atan2(2 * xy, xx - yy) * 90) / Math.PI; return Math.abs(g) > 50 ? 0 : g; };
  const spun = (c, deg) => { const a = (deg * Math.PI) / 180; const n = canvas(Math.abs(c.width * Math.cos(a)) + Math.abs(c.height * Math.sin(a)), Math.abs(c.width * Math.sin(a)) + Math.abs(c.height * Math.cos(a))); const x = pen(n); x.translate(n.width / 2, n.height / 2); x.rotate(a); x.drawImage(c, -c.width / 2, -c.height / 2); return n; };
  const snug = (c, pad = 12) => { const { width: w, height: h } = c; const p = pen(c).getImageData(0, 0, w, h).data; let l = w; let t = h; let r = -1; let b = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 90) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; } if (r < 0) return null; const n = canvas(r - l + 1 + pad * 2, b - t + 1 + pad * 2); pen(n).drawImage(c, pad - l, pad - t); return n; };
  Workshop.tool("thumbprint-maker", {
    sample: "print",
    jobs: { "change-signature-color": { own: false, ink: "#0b2f8a" }, "thicken-signature": { thick: 4 }, "straighten-signature": { level: true }, "signature-background-color": { behind: true } },
    options: [
      { id: "strength", type: "range", label: "How much ink to pick up", min: 0, max: 100, value: 50, unit: "%" }, { id: "own", type: "toggle", label: "Keep the ink’s own colour", value: false }, { id: "ink", type: "colour", label: "Ink", value: "#1a237e", show: (o) => !o.own }, { id: "thick", type: "range", label: "Thinner or thicker", min: -10, max: 10, value: 0 }, { id: "level", type: "toggle", label: "Straighten it for me", value: false }, { id: "spin", type: "range", label: "Turn it", min: -45, max: 45, value: 0, unit: "°" }, { id: "crop", type: "toggle", label: "Trim the empty edges", value: true }, { id: "behind", type: "toggle", label: "Put a colour behind it", value: false }, { id: "back", type: "colour", label: "Colour behind it", value: "#fff4d1", show: (o) => o.behind },
      { id: "to", type: "pick", label: "Save as", value: "png", of: [["png", "PNG"], ["jpg", "JPG"]] }, { id: "fit", type: "select", label: "Size", value: 0, of: [[0, "As it comes"], [300, "300 px"], [600, "600 px"], [1200, "1200 px"]] }, { id: "kb", type: "select", label: "Biggest file", value: 0, of: [[0, "Any"], [20, "20 KB"], [50, "50 KB"], [100, "100 KB"]], show: (o) => o.to === "jpg" },
    ],
    async run(files, o, job) {
      await need("paper"); let over = false;
      const out = await job.each(files, async (f) => {
        const i = await picture(f); const k = Math.min(1, 2200 / Math.max(i.w, i.h)); let c = Kit.paper.lift(draw(i, i.w * k, i.h * k), { strength: o.strength, colour: o.own ? null : o.ink, crop: o.crop }); if (!c) throw new Error(`There’s no ink to pick up in ${f.name}. Use a clear, close photo on plain white paper, or turn up “How much ink to pick up”.`); if (o.thick) c = thicker(c, o.thick); const turn = o.spin - (o.level ? lean(c) : 0); if (Math.abs(turn) > 0.05) c = spun(c, turn); if (o.crop && (o.thick || Math.abs(turn) > 0.05)) { c = snug(c); if (!c) throw new Error("That’s so thin there’s no ink left. Move “Thinner or thicker” up a little."); } if (o.fit) { const z = o.fit / Math.max(c.width, c.height); c = draw(c, c.width * z, c.height * z); }
        if (o.to === "png") return { name: `${base(f.name)}-print.png`, blob: await blob(o.behind ? flat(c, o.back) : c), note: `${c.width} × ${c.height}` }; let s = canvas(c.width + 24, c.height + 24); { const p = pen(s); p.fillStyle = o.behind ? o.back : "#fff"; p.fillRect(0, 0, s.width, s.height); p.drawImage(c, 12, 12); } let q = 0.92; let b = await blob(s, "image/jpeg", q); while (o.kb && b.size > o.kb * 1000 && (q > 0.35 || s.width > 120)) { if (q > 0.35) q -= 0.12; else { s = draw(s, s.width * 0.8, s.height * 0.8); q = 0.7; } b = await blob(s, "image/jpeg", q); } if (o.kb && b.size > o.kb * 1000) over = true; return { name: `${base(f.name)}-print.jpg`, blob: b, note: `${s.width} × ${s.height}` };
      });
      return { files: out, note: `${over ? "One of these couldn’t be made that small. " : ""}Works for thumbprints, signatures and rubber stamps. A thumbprint can’t be changed like a password, so be careful who you send it to.` };
    },
  });
})();
