/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, size, ext, rename, canvas, pen, picture, save, boxes } = Kit;
  const turned = (img, s, max = Infinity) => {
    const k = Math.min(1, max / Math.max(img.w, img.h)); const w = img.w * k; const h = img.h * k; const odd = s.turn % 2;
    const c = canvas(odd ? h : w, odd ? w : h); const x = pen(c); const a = (s.tilt * Math.PI) / 180;
    // Tilting leaves empty corners, so zoom in just enough to hide them.
    const zoom = Math.max((c.width * Math.cos(a) + c.height * Math.abs(Math.sin(a))) / c.width, (c.height * Math.cos(a) + c.width * Math.abs(Math.sin(a))) / c.height);
    x.translate(c.width / 2, c.height / 2); x.rotate(a); x.scale(zoom, zoom); x.scale(s.fx ? -1 : 1, s.fy ? -1 : 1); x.rotate((s.turn * Math.PI) / 2); x.drawImage(img, -w / 2, -h / 2, w, h);
    return c;
  };
  const s = {};
  Workshop.tool("crop-and-turn", {
    sample: "photo",
    options: [
      { id: "ratio", type: "pick", label: "Shape", value: 0, of: [[0, "Any"], [1, "Square"], [4 / 5, "4:5"], [16 / 9, "16:9"], [9 / 16, "9:16"], [3 / 2, "3:2"]] },
      { type: "button", label: "Turn left", half: true, press: () => { s.turn = (s.turn + 3) % 4; } },
      { type: "button", label: "Turn right", half: true, press: () => { s.turn = (s.turn + 1) % 4; } },
      { type: "button", label: "Flip sideways", half: true, press: () => { s.fx = !s.fx; } },
      { type: "button", label: "Flip upside down", half: true, press: () => { s.fy = !s.fy; } },
      { id: "tilt", type: "range", label: "Straighten", min: -20, max: 20, step: 0.5, value: 0, unit: "°", keep: false },
      { id: "corner", type: "pick", label: "Corners", value: "sharp", of: [["sharp", "Sharp"], ["round", "Rounded"], ["circle", "Circle"]] },
      { id: "radius", type: "range", label: "Roundness", min: 1, max: 50, value: 12, unit: "%", show: (o) => o.corner === "round" },
      { id: "border", type: "range", label: "Border", min: 0, max: 15, value: 0, unit: "%" },
      { id: "ink", type: "colour", label: "Border colour", value: "#ffffff", show: (o) => o.border > 0 },
    ],
    async stage(host, [f], o) {
      const img = await picture(f); Object.assign(s, { turn: 0, fx: false, fy: false, img, box: { x: 0.08, y: 0.08, w: 0.84, h: 0.84 } }); o.tilt = 0;
      const info = el("p", { class: "note" }); let tool;
      const read = () => { const odd = s.turn % 2; info.textContent = `${Math.max(1, Math.round((odd ? img.h : img.w) * s.box.w))} × ${Math.max(1, Math.round((odd ? img.w : img.h) * s.box.h))} pixels`; };
      const show = () => {
        s.tilt = o.tilt; host.replaceChildren(); const view = turned(img, s, 1100);
        tool = boxes(host, view, { list: [s.box], one: true, look: "crop", ratio: o.corner === "circle" ? 1 : o.ratio || null, onchange: read });
        host.append(info); read();
      };
      show();
      return {
        changed(v, p) { if (!p.id || p.id === "tilt") show(); if (p.id === "ratio" || p.id === "corner") { show(); if (v.ratio || v.corner === "circle") tool.ratio(v.corner === "circle" ? 1 : v.ratio); } },
        shown() { if (o.ratio || o.corner === "circle") tool.ratio(o.corner === "circle" ? 1 : o.ratio); },
      };
    },
    async run([f], o) {
      const c = turned(s.img, { ...s, tilt: o.tilt }); const b = s.box;
      let w = Math.max(1, Math.round(c.width * b.w)); let h = Math.max(1, Math.round(c.height * b.h)); if (o.corner === "circle") w = h = Math.min(w, h);
      const pad = Math.round((Math.min(w, h) * o.border) / 100); const out = canvas(w + pad * 2, h + pad * 2); const x = pen(out);
      const r = o.corner === "circle" ? w / 2 : o.corner === "round" ? (Math.min(w, h) * o.radius) / 100 : 0;
      if (pad) { x.fillStyle = o.ink; x.beginPath(); x.roundRect(0, 0, out.width, out.height, r ? r + pad : 0); x.fill(); }
      x.beginPath(); x.roundRect(pad, pad, w, h, r); x.clip(); x.drawImage(c, Math.round(c.width * b.x), Math.round(c.height * b.y), w, h, pad, pad, w, h);
      const res = await save(out, f.name, r ? "png" : undefined);
      return { files: [{ ...res, name: rename(f, "cropped", ext(res.name)) }], stats: [["Size", `${out.width} × ${out.height}`], ["File", size(res.blob.size)]], note: r && /jpe?g/i.test(f.name) ? "Saved as a PNG, because a JPG can’t have see-through corners." : "" };
    },
  });
})();
