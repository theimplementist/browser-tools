/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, tidy, pic, pixels, rgb, picture } = Kit;
  const grey = (d, i) => (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255; const FROM = ["Colour to look for", "#ff6b1a"]; const TOL = ["How close counts, %", 12, { min: 0, max: 100 }];
  const match = (d, i, c, tol) => { const q = (Math.hypot(d[i] - c[0], d[i + 1] - c[1], d[i + 2] - c[2]) / 441.673) * 100; return q <= tol ? 1 : Math.max(0, 1 - (q - tol) / (tol / 3 + 0.01)); }; const share = (n, c) => `${tidy((n / (c.width * c.height)) * 100, 1)}% of the picture`; const none = (n) => (n ? "" : "That colour isn’t in the picture. Pick a closer one, or raise the closeness.");
  multi("colour-swapper", {
    "replace-color-in-image": ["Swap one colour", { from: FROM, to: ["Change it to", "#2f7fc4"], tol: TOL, shade: ["Keep light and dark parts", true] }, async (o, f) => { const c = await pic(f); const a = rgb(o.from); const b = rgb(o.to); let n = 0; const r = pixels(c, (d) => { for (let i = 0; i < d.length; i += 4) { const k = d[i + 3] ? match(d, i, a, o.tol) : 0; if (!k) continue; n++; for (let z = 0; z < 3; z++) { const v = b[z] + (o.shade ? d[i + z] - a[z] : 0); d[i + z] += (v - d[i + z]) * k; } } }); return out.pic(r, "new-colour.png", { stats: [["Changed", share(n, c)]], note: none(n) || undefined }); }],
    "make-color-transparent": ["Make a colour see-through", { from: ["Colour to clear", "#bfe0ff"], tol: TOL }, async (o, f) => { const c = await pic(f); const a = rgb(o.from); let n = 0; const r = pixels(c, (d) => { for (let i = 0; i < d.length; i += 4) { const k = d[i + 3] ? match(d, i, a, o.tol) : 0; if (k) { n++; d[i + 3] *= 1 - k; } } }); return out.pic(r, "see-through.png", { stats: [["Cleared", share(n, c)]], note: none(n) || "Saved as PNG, which keeps the see-through parts." }); }],
    "tint-image": ["One colour all over", { to: ["Colour", "#2f7fc4"], much: ["Strength, %", 100, { min: 0, max: 100 }] }, async (o, f) => { const b = rgb(o.to); return out.pic(pixels(await pic(f), (d) => { for (let i = 0; i < d.length; i += 4) { const g = grey(d, i); for (let z = 0; z < 3; z++) { const v = g < 0.5 ? b[z] * g * 2 : b[z] + (255 - b[z]) * (g * 2 - 1); d[i + z] += ((v - d[i + z]) * o.much) / 100; } } }), "tinted.png"); }],
    "duotone-image-maker": ["Two colours only", { dark: ["Dark parts", "#0e1626"], light: ["Light parts", "#ffcf33"] }, async (o, f) => { const a = rgb(o.dark); const b = rgb(o.light); return out.pic(pixels(await pic(f), (d) => { for (let i = 0; i < d.length; i += 4) { const g = grey(d, i); for (let z = 0; z < 3; z++) d[i + z] = a[z] + (b[z] - a[z]) * g; } }), "two-tone.png"); }],
  }, { ask: "What do you want to do?", noFile: "Or choose your own picture" });
})();
