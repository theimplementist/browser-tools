/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, clamp, rename, canvas, pen, picture, draw, blob, copy } = Kit; const spots = new WeakMap();
  const code = (r, g, b) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
  Workshop.tool("colour-picker", {
    sample: "photo",
    jobs: { "image-color-picker": {} },
    options: [
      { id: "n", type: "range", label: "How many main colours", min: 2, max: 12, value: 6 },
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
      // Press any pixel. The glass shows the real pixels, not the smaller copy on screen.
      const at = spots.get(f) || { x: img.w >> 1, y: img.h >> 1, kept: [] }; spots.set(f, at); const way = (h) => (o.as === "rgb" ? `rgb(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(", ")})` : h); const N = 11; const peek = canvas(N, N); const glass = canvas(132, 132); glass.className = "see-through"; glass.style.cssText = "width:132px;height:132px;border-radius:1rem;flex:none"; glass.setAttribute("aria-hidden", "true");
      const code1 = el("b", { style: "font-size:1.3rem" }); const where = el("span", { class: "note" }); const chip = el("i", { class: "dot" }); const tip = el("p", { class: "note", role: "status" }, "Press the picture, then move one pixel at a time."); const kept = el("div", { class: "swatches", "aria-label": "Colours you picked", role: "group" }); const ring = el("i", { "aria-hidden": "true", style: "position:absolute;width:20px;height:20px;margin:-10px 0 0 -10px;border:3px solid #fff;outline:2px solid #0e1626;border-radius:50%;pointer-events:none" }); let hex = null;
      const tell = (h) => { copy(h); tip.textContent = `Copied ${h}`; };
      const look = () => { const x = pen(peek); x.clearRect(0, 0, N, N); x.imageSmoothingEnabled = false; x.drawImage(img, at.x - 5, at.y - 5, N, N, 0, 0, N, N); const p = x.getImageData(5, 5, 1, 1).data; hex = p[3] < 8 ? null : code(p[0], p[1], p[2]); const g = pen(glass); g.clearRect(0, 0, 132, 132); g.imageSmoothingEnabled = false; g.drawImage(peek, 0, 0, 132, 132); g.lineWidth = 2; g.strokeStyle = "#fff"; g.strokeRect(59, 59, 14, 14); g.strokeStyle = "#0e1626"; g.strokeRect(57, 57, 18, 18); code1.textContent = hex ? way(hex) : "See-through"; chip.style.background = hex || "none"; where.textContent = `${at.x + 1} across, ${at.y + 1} down`; ring.style.left = `${((at.x + 0.5) / img.w) * 100}%`; ring.style.top = `${((at.y + 0.5) / img.h) * 100}%`; view.setAttribute("aria-valuetext", `${hex ? way(hex) : "See-through"} at ${at.x + 1} across, ${at.y + 1} down`); };
      const swatch = (h, more) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return el("button", { class: "swatch pop", type: "button", style: `background:${h};color:${0.299 * r + 0.587 * g + 0.114 * b < 140 ? "#fff" : "#0e1626"};${more || ""}`, onclick: () => tell(way(h)) }, el("b", {}, way(h))); }; const shelf = () => { kept.hidden = !at.kept.length; kept.replaceChildren(...at.kept.map((h) => swatch(h, "min-height:3.5rem"))); };
      const keep = () => { if (!hex) { tip.textContent = "That pixel is see-through, so it has no colour."; return; } at.kept = [hex, ...at.kept.filter((h) => h !== hex)].slice(0, 12); shelf(); tell(way(hex)); }; const step = (x, y) => { at.x = clamp(at.x + x, 0, img.w - 1); at.y = clamp(at.y + y, 0, img.h - 1); look(); };
      const k1 = Math.min(1, 1200 / Math.max(img.w, img.h)); const view = draw(img, img.w * k1, img.h * k1); view.className = "dropper"; view.style.touchAction = "pan-y"; view.style.maxWidth = "100%"; view.style.display = "block"; for (const [a, b] of [["role", "slider"], ["tabindex", "0"], ["aria-valuemin", "0"], ["aria-valuemax", "100"], ["aria-valuenow", "0"], ["aria-label", "Your picture. Arrow keys move one pixel, with Shift ten. Enter copies the colour"]]) view.setAttribute(a, b);
      const go = (e) => { const r = view.getBoundingClientRect(); at.x = clamp(Math.floor(((e.clientX - r.left) / r.width) * img.w), 0, img.w - 1); at.y = clamp(Math.floor(((e.clientY - r.top) / r.height) * img.h), 0, img.h - 1); look(); }; view.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || e.buttons) go(e); }); view.addEventListener("pointerdown", go); view.addEventListener("click", (e) => { go(e); keep(); });
      view.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); step(...d.map((v) => v * (e.shiftKey ? 10 : 1))); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); keep(); } });
      const nudge = (t, label, x, y) => el("button", { class: "btn btn-quiet", type: "button", "aria-label": label, style: "min-width:44px;min-height:44px;padding:.4rem .8rem;background:var(--sky)", onclick: () => step(x, y) }, t); const desk = el("div", { style: "display:flex;flex-wrap:wrap;gap:1rem;align-items:center" }, glass, el("div", { style: "display:grid;gap:.6rem;flex:1 1 7.5rem;min-width:0" }, el("div", {}, chip, code1), where, el("div", { style: "display:flex;flex-wrap:wrap;gap:.5rem" }, nudge("←", "One pixel left", -1, 0), nudge("→", "One pixel right", 1, 0), nudge("↑", "One pixel up", 0, -1), nudge("↓", "One pixel down", 0, 1), el("button", { class: "btn", type: "button", style: "min-height:44px", onclick: keep }, "Copy this one"))));
      look(); shelf();
      const node = el("div", { class: "edit" }, el("div", { class: "swatches" }, list.map((c) => { const [r, g, b] = c.m; const dark = 0.299 * r + 0.587 * g + 0.114 * b < 140; return el("button", { class: "swatch pop", type: "button", style: `background:${c.hex};color:${dark ? "#fff" : "#0e1626"};flex-grow:${Math.max(1, Math.round(c.part * 12))}`, onclick: () => tell(show(c)) }, el("b", {}, c.hex), " ", el("span", {}, `${Math.max(1, Math.round(c.part * 100))}%`)); })), tip, desk, kept, el("div", { class: "one" }, el("div", { style: "position:relative;justify-self:center;max-width:100%" }, view, ring)));
      const card = canvas(1200, 400); const x = pen(card); let left = 0; list.forEach((c) => { x.fillStyle = c.hex; x.fillRect(Math.floor(left), 0, 1200, 400); left += c.part * 1200; });
      return { node, quiet: true, copy: text, files: [{ name: rename(f, "colours", "png"), blob: await blob(card) }] };
    },
  });
})();
