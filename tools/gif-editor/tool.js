/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, tidy, pixels, words, file, canvas, pen, picture, blob, need, pause, base, ext, size, zip, keep } = Kit;
  const demo = () => Array.from({ length: 8 }, (_, i) => { const c = canvas(240, 160); const x = pen(c); x.fillStyle = "#bfe0ff"; x.fillRect(0, 0, 240, 160); x.fillStyle = "#ff6b1a"; x.beginPath(); x.arc(30 + i * 25, 80, 20, 0, 7); x.fill(); return { c, wait: 100 }; });
  const apart = async (files, job) => {
    const f = files[0]; if (!f) return { frames: demo(), name: "sample", again: 0 };
    if (ext(f.name) !== "gif" && f.type !== "image/gif") throw new Error("That isn’t a GIF. Choose a GIF file.");
    if (!window.ImageDecoder) throw new Error("This browser can’t take a GIF apart. Use a recent Chrome, Edge or Firefox.");
    let d; try {
      d = new ImageDecoder({ data: await f.arrayBuffer(), type: "image/gif" }); await d.tracks.ready; await d.completed; const t = d.tracks.selectedTrack; const n = t.frameCount; const frames = [];
      for (let i = 0; i < n; i++) { job?.check(); const { image } = await d.decode({ frameIndex: i }); const c = canvas(image.displayWidth, image.displayHeight); pen(c).drawImage(image, 0, 0); frames.push({ c, wait: (image.duration || 1e5) / 1000 }); image.close(); job?.progress((i + 1) / n * 0.4, `Frame ${i + 1} of ${n}`); }
      return { frames, name: base(f.name), again: t.repetitionCount === Infinity ? 0 : t.repetitionCount || -1 };
    } catch (e) { if (e instanceof DOMException && /Decod|Encoding|Data|NotSupported/i.test(e.name + e.message)) throw new Error("That GIF looks damaged, so it can’t be opened."); throw e; } finally { d?.close(); }
  };
  const build = async ({ frames, name, again }, tail, job, { colours = 256, note } = {}) => {
    await need("gifenc"); const { GIFEncoder, quantize, applyPalette } = window.gifenc; const g = GIFEncoder(); const W = frames[0].c.width; const H = frames[0].c.height; let total = 0;
    for (let i = 0; i < frames.length; i++) {
      job?.check(); const d = pen(frames[i].c).getImageData(0, 0, W, H).data; let clear = false; for (let p = 3; p < d.length; p += 4) if (d[p] < 128) { clear = true; break; }
      const format = clear ? "rgba4444" : "rgb565"; const palette = quantize(d, colours, clear ? { format, oneBitAlpha: true } : { format }); const at = clear ? palette.findIndex((q) => q[3] === 0) : -1; const wait = Math.max(20, Math.round(frames[i].wait / 10) * 10); total += wait;
      g.writeFrame(applyPalette(d, palette, format), W, H, { palette, delay: wait, repeat: again, ...(at >= 0 && { transparent: true, transparentIndex: at, dispose: 2 }) }); job?.progress(0.4 + ((i + 1) / frames.length) * 0.6, `Drawing ${i + 1} of ${frames.length}`); await pause();
    }
    g.finish(); const b = new Blob([g.bytes()], { type: "image/gif" }); return { files: [{ name: `${name}-${tail}.gif`, blob: b }], stats: [["Frames", frames.length], ["Length", `${tidy(total / 1000, 2)} s`], ["Size", `${W} × ${H}`], ["File", size(b.size)]], ...(note && { note }) };
  };
  const each = (g, w, h, fn) => ({ ...g, frames: g.frames.map(({ c, wait }) => { const n = canvas(w, h); fn(pen(n), c); return { c: n, wait }; }) });
  multi("gif-editor", {
    "gif-speed-changer": ["Change the speed", { s: ["Speed (2 is twice as fast)", 2, { min: 0.1, max: 10, step: 0.1 }] }, async (o, f, job) => {
      const g = await apart(f, job); const frames = []; let hold = 0;
      for (const { c, wait } of g.frames) { hold += wait / o.s; if (hold >= 19.9) { const w = Math.floor((hold + 0.1) / 10) * 10; frames.push({ c, wait: w }); hold -= w; } }
      if (!frames.length) frames.push({ c: g.frames[0].c, wait: 20 }); const gone = g.frames.length - frames.length;
      return build({ ...g, frames }, "speed", job, { note: gone ? `GIFs can’t show more than 50 frames a second, so ${gone} frames were left out to keep the speed right.` : "" });
    }],
    "reverse-gif": ["Play it backwards", { way: ["Plays", "back", [["back", "Backwards"], ["both", "There and back"]]] }, async (o, f, job) => { const g = await apart(f, job); const back = [...g.frames].reverse(); return build({ ...g, frames: o.way === "both" ? [...g.frames, ...back.slice(1, -1)] : back }, "reversed", job); }],
    "resize-gif": ["Change the size", { w: ["Width in pixels", 120, { min: 8, max: 2000, step: 1 }] }, async (o, f, job) => { const g = await apart(f, job); const c0 = g.frames[0].c; const w = Math.round(o.w); const h = Math.max(1, Math.round((w * c0.height) / c0.width)); if (h > 4000) throw new Error("That would be too tall. Pick a smaller width."); return build(each(g, w, h, (x, c) => x.drawImage(c, 0, 0, w, h)), `${w}px`, job); }],
    "crop-gif": ["Crop it", { l: ["Cut from the left, %", 25, { min: 0, max: 95 }], r: ["Cut from the right, %", 25, { min: 0, max: 95 }], t: ["Cut from the top, %", 0, { min: 0, max: 95 }], b: ["Cut from the bottom, %", 0, { min: 0, max: 95 }] }, async (o, f, job) => {
      if (o.l + o.r > 98 || o.t + o.b > 98) throw new Error("That cuts everything away. Leave some of the picture."); const g = await apart(f, job); const { width: W, height: H } = g.frames[0].c; const x0 = Math.round((W * o.l) / 100); const y0 = Math.round((H * o.t) / 100); const w = Math.max(1, Math.round(W * (1 - (o.l + o.r) / 100))); const h = Math.max(1, Math.round(H * (1 - (o.t + o.b) / 100)));
      return build(each(g, w, h, (x, c) => x.drawImage(c, -x0, -y0)), "cropped", job);
    }],
    "add-text-to-gif": ["Write on it", { t: ["Words", "Oh no"], at: ["Where", "bottom", [["top", "Top"], ["middle", "Middle"], ["bottom", "Bottom"]]], z: ["Text size, % of the height", 16, { min: 4, max: 50 }], c: ["Colour", "#ffffff"] }, async (o, f, job) => {
      if (!o.t.trim()) throw new Error("Type some words first."); const g = await apart(f, job); const { width: w, height: h } = g.frames[0].c;
      return build(each(g, w, h, (x, c) => { x.drawImage(c, 0, 0); let z = (h * o.z) / 100; const set = () => { x.font = `800 ${z}px Arial, sans-serif`; }; set(); const long = x.measureText(o.t).width; if (long > w * 0.92) { z *= (w * 0.92) / long; set(); } x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; const y = o.at === "top" ? z * 0.8 : o.at === "middle" ? h / 2 : h - z * 0.8; x.lineWidth = z * 0.18; x.strokeStyle = o.c.toLowerCase() === "#000000" ? "#ffffff" : "#000000"; x.strokeText(o.t, w / 2, y); x.fillStyle = o.c; x.fillText(o.t, w / 2, y); }), "words", job);
    }],
    "gif-to-images": ["Get every picture out", { as: ["Save as", "png", [["png", "PNG"], ["jpg", "JPG"]]] }, async (o, f, job) => {
      const g = await apart(f, job); const all = [];
      for (let i = 0; i < g.frames.length; i++) { job?.check(); let { c } = g.frames[i]; if (o.as === "jpg") { const n = canvas(c.width, c.height); const x = pen(n); x.fillStyle = "#ffffff"; x.fillRect(0, 0, n.width, n.height); x.drawImage(c, 0, 0); c = n; } all.push({ name: `${g.name}-${String(i + 1).padStart(3, "0")}.${o.as}`, blob: await blob(c, o.as === "jpg" ? "image/jpeg" : "image/png", 0.92) }); }
      return { files: [{ name: `${g.name}-pictures.zip`, blob: await zip(all) }], stats: [["Pictures", all.length]] };
    }],
  }, { ask: "What do you want to do?", noFile: "Or choose a GIF" });
})();
