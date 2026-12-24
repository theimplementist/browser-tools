/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, clamp, rename, canvas, pen, picture, draw, blob } = Kit;
  const code = (r, g, b) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
  Workshop.tool("colour-picker", {
    sample: "photo",
    options: [
      { id: "n", type: "range", label: "How many", min: 2, max: 12, value: 6 },
      { id: "as", type: "pick", label: "Copy as", value: "hex", of: [["hex", "Hex"], ["rgb", "RGB"], ["css", "CSS variables"]] },
    ],
    async run([f], o) {
      const img = await picture(f); const k = Math.min(1, 160 / Math.max(img.w, img.h)); const d = pen(draw(img, img.w * k, img.h * k)).getImageData(0, 0, Math.max(1, Math.round(img.w * k)), Math.max(1, Math.round(img.h * k))).data; const px = [];
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 125) px.push([d[i], d[i + 1], d[i + 2]]);
      if (!px.length) throw new Error("This picture is completely see-through, so it has no colours.");
      // Start with colours that are far apart, then settle each one into the middle of its group.
      const far = (a, b) => (a[0] - b[0]) ** 2 * 0.3 + (a[1] - b[1]) ** 2 * 0.59 + (a[2] - b[2]) ** 2 * 0.11; const mid = [px[px.length >> 1]]; const near = px.map((p) => far(p, mid[0]));
      while (mid.length < o.n) { let best = 0; let at = 0; near.forEach((v, i) => { if (v > best) { best = v; at = i; } }); if (best < 12) break; mid.push(px[at]); px.forEach((p, i) => { near[i] = Math.min(near[i], far(p, px[at])); }); }
      let count;
      for (let r = 0; r < 14; r++) { const sum = mid.map(() => [0, 0, 0, 0]); for (const p of px) { let b = 0; let bd = Infinity; mid.forEach((m, i) => { const v = far(p, m); if (v < bd) { bd = v; b = i; } }); const s = sum[b]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; } sum.forEach((s, i) => { if (s[3]) mid[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; }); count = sum.map((s) => s[3]); }
      const list = mid.map((m, i) => ({ m, hex: code(...m), part: count[i] / px.length })).filter((c) => c.part).sort((a, b) => b.part - a.part); const show = (c) => (o.as === "rgb" ? `rgb(${c.m.map(Math.round).join(", ")})` : c.hex);
      const text = o.as === "css" ? `:root {\n${list.map((c, i) => `  --colour-${i + 1}: ${c.hex};`).join("\n")}\n}` : list.map(show).join("\n");
      const tip = el("p", { class: "note" }, "Click a colour to copy it, or click anywhere on the picture."); const tell = (h) => { navigator.clipboard?.writeText(h).catch(() => {}); tip.textContent = `Copied ${h}`; };
      const view = draw(img, img.w * Math.min(1, 1200 / Math.max(img.w, img.h)), img.h * Math.min(1, 1200 / Math.max(img.w, img.h))); view.className = "dropper"; view.setAttribute("role", "img"); view.setAttribute("aria-label", "Your picture. Click to pick a colour");
      view.addEventListener("click", (e) => { const r = view.getBoundingClientRect(); const p = pen(view).getImageData(clamp(((e.clientX - r.left) / r.width) * view.width, 0, view.width - 1), clamp(((e.clientY - r.top) / r.height) * view.height, 0, view.height - 1), 1, 1).data; const h = code(p[0], p[1], p[2]); tell(h); tip.prepend(el("i", { class: "dot", style: `background:${h}` })); });
      const node = el("div", { class: "edit" }, el("div", { class: "swatches" }, list.map((c) => { const [r, g, b] = c.m; const dark = 0.299 * r + 0.587 * g + 0.114 * b < 140; return el("button", { class: "swatch pop", type: "button", style: `background:${c.hex};color:${dark ? "#fff" : "#0e1626"};flex-grow:${Math.max(1, Math.round(c.part * 12))}`, onclick: () => tell(show(c)) }, el("b", {}, c.hex), " ", el("span", {}, `${Math.max(1, Math.round(c.part * 100))}%`)); })), tip, el("div", { class: "one" }, view));
      const card = canvas(1200, 400); const x = pen(card); let at = 0; list.forEach((c) => { x.fillStyle = c.hex; x.fillRect(Math.floor(at), 0, 1200, 400); at += c.part * 1200; });
      return { node, quiet: true, copy: text, files: [{ name: rename(f, "colours", "png"), blob: await blob(card) }] };
    },
  });
})();
