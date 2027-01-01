/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { base, canvas, pen, picture, draw, blob } = Kit;

  /* ---------- More jobs. Each one is: name, boxes to fill in, and how to do it. ---------- */
  // The second picture is cut to the shape of the first, so the two line up.
  const two = async (files, swap) => { let [a, b] = files; if (!b) throw new Error("Add two pictures: one from before and one from after."); if (swap) [a, b] = [b, a]; const [p, q] = [await picture(a), await picture(b)]; const k = Math.min(1, 2400 / Math.max(p.w, p.h)); const w = Math.round(p.w * k); const h = Math.round(p.h * k); const z = Math.max(w / q.w, h / q.h); const c = canvas(w, h); pen(c).drawImage(q, (w - q.w * z) / 2, (h - q.h * z) / 2, q.w * z, q.h * z); return { a: draw(p, w, h), b: c, w, h, note: `${Math.abs(p.w / p.h - q.w / q.h) > 0.02 ? "The two pictures are different shapes, so the edges of the second were cut off. " : ""}${files.length > 2 ? "Only the first two are used." : ""}`.trim() }; };
  const tag = (x, t, px, py, z, right, low) => { if (!t.trim()) return; x.font = `800 ${z}px Gabarito, sans-serif`; x.textAlign = "left"; x.textBaseline = "middle"; const w = x.measureText(t).width + z * 1.2; const h = z * 1.9; const l = right ? px - w : px; const u = low ? py - h : py; x.fillStyle = "#0e1626"; x.beginPath(); x.roundRect(l, u, w, h, h / 2); x.fill(); x.fillStyle = "#ffffff"; x.fillText(t, l + z * 0.6, u + h * 0.53); };
  const words = { la: ["Words on the first", "Before"], lb: ["Words on the second", "After"], swap: ["Swap the two pictures", false] };
  const MORE = {
    "before-and-after-picture": ["Before and after, in one picture", { way: ["Split it", "side", [["side", "Left and right"], ["down", "Top and bottom"], ["slant", "On a slant"]]], at: ["Where to split", 50, { type: "range", min: 10, max: 90, unit: "%" }], line: ["Line between them", "#ffffff"], thick: ["Line thickness", 6, { type: "range", min: 0, max: 30, unit: " px" }], ...words }, async (v, files) => {
      const { a, b, w, h, note } = await two(files, v.swap); await document.fonts.load("800 40px Gabarito"); const c = canvas(w, h); const x = pen(c); const u = Math.min(w, h) / 1000; const p = v.at / 100; const lean = v.way === "slant" ? w * 0.08 : 0; const ends = v.way === "down" ? [[0, h * p], [w, h * p]] : [[w * p + lean, 0], [w * p - lean, h]];
      x.drawImage(b, 0, 0); x.save(); x.beginPath(); x.moveTo(0, 0); if (v.way === "down") { x.lineTo(w, 0); x.lineTo(...ends[1]); x.lineTo(...ends[0]); } else { x.lineTo(...ends[0]); x.lineTo(...ends[1]); x.lineTo(0, h); } x.clip(); x.drawImage(a, 0, 0); x.restore();
      if (v.thick) { x.strokeStyle = v.line; x.lineWidth = Math.max(1, v.thick * u); x.beginPath(); x.moveTo(...ends[0]); x.lineTo(...ends[1]); x.stroke(); } const m = 36 * u; const z = Math.max(12, 42 * u); tag(x, v.la, m, m, z); if (v.way === "down") tag(x, v.lb, m, h - m, z, false, true); else tag(x, v.lb, w - m, m, z, true);
      return { files: [{ name: "before-and-after.png", blob: await blob(c) }], stats: [["Size", `${w} × ${h}`]], note };
    }],
    "before-after-slider": ["Before and after, with a slider", { at: ["Starts at", 50, { type: "range", min: 0, max: 100, unit: "%" }], ...words }, async (v, files) => {
      const { a, b, w, h, note } = await two(files, v.swap); const k = Math.min(1, 1600 / Math.max(w, h)); const jpg = async (c) => { const f = new FileReader(); const d = await blob(Kit.flat(draw(c, w * k, h * k)), "image/jpeg", 0.85); return new Promise((ok) => { f.onload = () => ok(f.result); f.readAsDataURL(d); }); }; const [ua, ub] = [await jpg(a), await jpg(b)];
      const label = (t, side) => (t.trim() ? `<span style="position:absolute;top:12px;${side}:12px;padding:6px 12px;border-radius:99px;background:#0e1626;color:#fff;font:700 15px/1.2 system-ui,sans-serif;pointer-events:none">${Kit.esc(t)}</span>` : "");
      const inside = `<div class="before-after" style="--at:${v.at}%;position:relative;max-width:${Math.round(w * k)}px;margin:0 auto;overflow:hidden;border-radius:12px"><img src="${ub}" alt="${Kit.esc(v.lb || "After")}" style="display:block;width:100%;height:auto"><img src="${ua}" alt="${Kit.esc(v.la || "Before")}" style="position:absolute;inset:0;width:100%;height:100%;clip-path:inset(0 calc(100% - var(--at)) 0 0)">${label(v.la, "left")}${label(v.lb, "right")}<i style="position:absolute;top:0;bottom:0;left:var(--at);width:4px;margin-left:-2px;background:#fff;box-shadow:0 0 0 1px #0e162666;pointer-events:none"><b style="position:absolute;top:50%;left:50%;width:44px;height:44px;margin:-22px;border-radius:50%;background:#fff;color:#0e1626;box-shadow:0 2px 8px #0e162666;font:700 20px/44px system-ui,sans-serif;text-align:center">↔</b></i><input type="range" min="0" max="100" step="0.1" value="${v.at}" aria-label="Slide between before and after" style="position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;opacity:0;cursor:ew-resize;touch-action:pan-y"></div>`;
      const html = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Before and after</title>\n<style>body { margin: 0; } .before-after:focus-within { outline: 3px solid #2f7fc4; outline-offset: -3px; }</style>\n</head>\n<body>\n${inside}\n<script>\nfor (const box of document.querySelectorAll(".before-after")) box.querySelector("input").oninput = (e) => box.style.setProperty("--at", e.target.value + "%");\n</script>\n</body>\n</html>\n`;
      const node = Kit.el("div", { style: "width:100%" }); node.innerHTML = inside; const box = node.firstElementChild; box.querySelector("input").oninput = (e) => box.style.setProperty("--at", `${e.target.value}%`);
      return { node, files: [{ name: "before-and-after.html", blob: new Blob([html], { type: "text/html" }) }], quiet: true, note: `${note} Drag across it to try it. The file is a small web page with both pictures inside. Open it, or put it on your site.`.trim() };
    }],
  };
  Kit.more("image-joiner", {
    sample: ["photo", "photo2", "photo3"],
    options: [
      { id: "how", type: "pick", label: "Layout", value: "row", of: [["row", "Side by side"], ["stack", "In a stack"], ["grid", "Grid"], ["sprite", "Sprite sheet"], ["diff", "Spot the difference"]] },
      { id: "cols", type: "range", label: "Columns", min: 1, max: 12, value: 2, show: (o) => o.how === "grid" || o.how === "sprite" },
      { id: "names", type: "toggle", label: "Names underneath", value: false, show: (o) => o.how === "grid" },
      { id: "gap", type: "range", label: "Gap", min: 0, max: 100, value: 16, unit: " px", show: (o) => o.how !== "diff" },
      { id: "edge", type: "toggle", label: "Gap around the outside", value: true, show: (o) => o.how !== "diff" && o.how !== "sprite" },
      { id: "clear", type: "toggle", label: "See-through gaps", value: false, show: (o) => o.how !== "diff" },
      { id: "back", type: "colour", label: "Gap colour", value: "#ffffff", show: (o) => !o.clear && o.how !== "diff" },
      { type: "button", label: "Reverse the order", press: (o) => { o.flip = !o.flip; } },
    ],
    async run(files, o, job) {
      const list = o.flip ? [...files].reverse() : files; const im = await job.each(list, (f) => picture(f)); const gap = o.gap;
      if (o.how === "diff") {
        const [a, b] = im; const w = a.w; const h = a.h; const ca = draw(a); const cb = draw(b, w, h); const x = pen(ca); const p = x.getImageData(0, 0, w, h); const q = pen(cb).getImageData(0, 0, w, h).data; let n = 0;
        for (let i = 0; i < p.data.length; i += 4) { const d = Math.abs(p.data[i] - q[i]) + Math.abs(p.data[i + 1] - q[i + 1]) + Math.abs(p.data[i + 2] - q[i + 2]); if (d > 48) { n++; p.data[i] = 255; p.data[i + 1] = 60; p.data[i + 2] = 0; } else { const g = 170 + (p.data[i] + p.data[i + 1] + p.data[i + 2]) / 9; p.data[i] = p.data[i + 1] = p.data[i + 2] = g; } p.data[i + 3] = 255; }
        x.putImageData(p, 0, 0); const pc = (n / (w * h)) * 100;
        return { files: [{ name: "differences.png", blob: await blob(ca) }], stats: [["Different", n ? `${pc < 0.1 ? "under 0.1" : pc.toFixed(1)}%` : "Nothing"]], note: `${a.w !== b.w || a.h !== b.h ? "The two pictures are different sizes, so the second was stretched to match. " : ""}${im.length > 2 ? "Only the first two are compared. " : ""}Changed parts are orange.` };
      }
      const at = []; let w = 0; let h = 0; let label = 0; const out = gap * (o.edge && o.how !== "sprite" ? 1 : 0);
      if (o.how === "row") { const t = Math.max(...im.map((i) => i.h)); let x = out; im.forEach((i) => { const iw = Math.round((i.w * t) / i.h); at.push([x, out, iw, t]); x += iw + gap; }); w = x - gap + out; h = t + out * 2; }
      else if (o.how === "stack") { const t = Math.max(...im.map((i) => i.w)); let y = out; im.forEach((i) => { const ih = Math.round((i.h * t) / i.w); at.push([out, y, t, ih]); y += ih + gap; }); h = y - gap + out; w = t + out * 2; }
      else {
        const cw = Math.max(...im.map((i) => i.w)); const ch = Math.max(...im.map((i) => i.h)); const cols = Math.min(o.cols, im.length); label = o.how === "grid" && o.names ? Math.round(cw * 0.075) : 0;
        im.forEach((i, n) => { const k = o.how === "sprite" ? 1 : Math.min(cw / i.w, ch / i.h); const x = out + (n % cols) * (cw + gap); const y = out + Math.floor(n / cols) * (ch + label + gap); const iw = Math.round(i.w * k); const ih = Math.round(i.h * k); at.push(o.how === "sprite" ? [x, y, iw, ih] : [x + Math.round((cw - iw) / 2), y + Math.round((ch - ih) / 2), iw, ih, x + cw / 2, y + ch]); });
        w = out * 2 + cols * cw + (cols - 1) * gap; const rows = Math.ceil(im.length / cols); h = out * 2 + rows * (ch + label) + (rows - 1) * gap;
      }
      // Phones take huge photos. Shrink the whole sheet if a browser can't draw it.
      const k = Math.min(1, 16000 / w, 16000 / h, Math.sqrt(2e8 / (w * h))); const c = canvas(w * k, h * k); const x = pen(c); x.scale(k, k);
      if (!o.clear) { x.fillStyle = o.back; x.fillRect(0, 0, w, h); }
      im.forEach((i, n) => { const [a, b, iw, ih, mx, my] = at[n]; x.drawImage(i, a, b, iw, ih); if (label) { x.fillStyle = "#0e1626"; x.font = `500 ${label * 0.6}px Onest, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(list[n].name, mx, my + label / 2, w / Math.min(o.cols, im.length) - 8); } });
      const css = o.how === "sprite" ? `.sprite { background: url("sprites.png") no-repeat; display: inline-block; }\n${im.map((i, n) => `.sprite-${base(list[n].name).toLowerCase().replace(/[^a-z0-9]+/g, "-")} { width: ${i.w}px; height: ${i.h}px; background-position: -${at[n][0]}px -${at[n][1]}px; }`).join("\n")}` : null;
      if (css && k < 1) throw new Error("These pictures are too big for one sprite sheet. Shrink them first.");
      const name = o.how === "sprite" ? "sprites.png" : "joined.png";
      return { files: [{ name, blob: await blob(c) }], stats: [["Size", `${c.width} × ${c.height}`]], ...(css && { text: css, mono: true }) };
    },
  }, MORE, { by: "how" });
})();
