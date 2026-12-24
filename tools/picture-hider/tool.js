/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, ext, rename, many, canvas, pen, picture, draw, save, boxes } = Kit;
  Workshop.tool("picture-hider", {
    sample: "photo",
    options: [
      { id: "how", type: "pick", label: "Cover with", value: "ink", of: [["ink", "A black box"], ["face", "A smiley"], ["blocks", "Big blocks"], ["colour", "A colour"]] },
      { id: "colour", type: "colour", label: "Colour", value: "#ff6b1a", show: (o) => o.how === "colour" },
    ],
    async stage(host, [f], o, api) {
      const img = await picture(f); const view = draw(img, img.w * Math.min(1, 1400 / Math.max(img.w, img.h)), img.h * Math.min(1, 1400 / Math.max(img.w, img.h))); const list = [];
      const look = (b) => { const c = canvas(240, 240); cover(pen(c), o, 0, 0, 240, 240, view, b); c.className = "cover"; c.style.cssText = "width:100%;height:100%;display:block;pointer-events:none"; return c; };
      host.append(el("p", { class: "note" }, "Drag across anything you want to hide. Drag again for another."));
      const tool = boxes(host, view, { list, look: "ink", content: look, onchange: (_, moving) => { if (!moving) tool.paint(); } });
      return { changed: () => tool.paint(), values() { if (!list.length) throw new Error("Drag a box over something first."); return { list: list.map((b) => ({ ...b })) }; }, shown: () => { if (!list.length && !api.still.matches) tool.wrap.animate([{ transform: "scale(.98)" }, { transform: "none" }], 260); } };
    },
    async run([f], o) {
      const c = draw(await picture(f)); const x = pen(c); const src = draw(c);
      for (const b of o.list) { const l = Math.floor(b.x * c.width); const t = Math.floor(b.y * c.height); const w = Math.ceil((b.x + b.w) * c.width) - l; const h = Math.ceil((b.y + b.h) * c.height) - t; cover(x, o, l, t, w, h, src, { x: l / c.width, y: t / c.height, w: w / c.width, h: h / c.height }); }
      const r = await save(c, f.name);
      return { files: [{ ...r, name: rename(f, "hidden", ext(r.name)) }], stats: [["Hidden", many(o.list.length, "spot")]], note: `What was underneath is gone from this copy, not just covered.${o.how === "blocks" ? " For numbers and passwords, a black box is the safest choice." : ""} Your original hasn’t changed.` };
    },
  });
  const cover = (x, o, l, t, w, h, src, b) => {
    x.save(); x.beginPath(); x.rect(l, t, w, h); x.clip();
    if (o.how === "blocks") {
      // A few big flat blocks, each one an average, so nothing can be read back.
      const n = 4; const s = canvas(n, n); pen(s).drawImage(src, b.x * src.width, b.y * src.height, b.w * src.width, b.h * src.height, 0, 0, n, n); const g = canvas(32, 32); const gx = pen(g); gx.drawImage(src, b.x * src.width, b.y * src.height, b.w * src.width, b.h * src.height, 0, 0, 32, 32); const d = gx.getImageData(0, 0, 32, 32).data;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let r = 0; let q = 0; let u = 0; for (let y = 0; y < 8; y++) for (let z = 0; z < 8; z++) { const k = ((j * 8 + y) * 32 + i * 8 + z) * 4; r += d[k]; q += d[k + 1]; u += d[k + 2]; } const v = (m) => Math.round(m / 64 / 24) * 24; x.fillStyle = `rgb(${v(r)},${v(q)},${v(u)})`; x.fillRect(l + (i * w) / n - 0.5, t + (j * h) / n - 0.5, w / n + 1, h / n + 1); }
    } else {
      x.fillStyle = o.how === "ink" ? "#000" : o.how === "face" ? "#ffcf33" : o.colour; x.fillRect(l, t, w, h);
      if (o.how === "face") { const m = Math.min(w, h); x.translate(l + w / 2, t + h / 2); x.fillStyle = x.strokeStyle = "#0e1626"; x.lineWidth = m * 0.07; x.lineCap = "round"; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * m * 0.17, -m * 0.12, m * 0.055, m * 0.09, 0, 0, 7); x.fill(); } x.beginPath(); x.arc(0, m * 0.02, m * 0.24, 0.35, Math.PI - 0.35); x.stroke(); }
    }
    x.restore();
  };
})();
