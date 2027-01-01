/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, tidy, pixels, picture, blob, base, size, many, video, seek, film, audio } = Kit;
  const SHAPES = [["first", "Same as the first clip"], ["1920x1080", "Wide, 1920 × 1080"], ["1280x720", "Wide, 1280 × 720"], ["1080x1920", "Tall, 1080 × 1920"], ["1080x1080", "Square, 1080 × 1080"]];
  const shut = (vs) => vs.forEach((v) => URL.revokeObjectURL(v.src)); const open = async (files) => { const vs = []; try { for (const f of files) vs.push(await video(f)); return vs; } catch (e) { shut(vs); throw e; } };
  // Stands in for one video element, so film() can walk through several clips.
  const reel = (duration, go) => { const hear = new Set(); return { duration, readyState: 0, get currentTime() { return NaN; }, set currentTime(t) { const now = [...hear]; go(t).then(() => now.forEach((fn) => fn())); }, addEventListener(_, fn) { hear.add(fn); }, removeEventListener(_, fn) { hear.delete(fn); } }; };
  // Puts each clip's sound at its own start time. No sound anywhere gives nothing back.
  const mix = async (parts, total) => { const ctx = new OfflineAudioContext(2, Math.max(1, Math.ceil(total * 48000)), 48000); const heard = new Map(); let any = false; for (const { f, at, len } of parts) { if (!heard.has(f)) heard.set(f, await audio(f).catch(() => null)); const b = heard.get(f); if (!b) continue; any = true; const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(at, 0, len); } return any ? ctx.startRendering() : null; };
  const make = async (v, opt) => { try { return { blob: await film(v, opt), quiet: !opt.sound }; } catch (e) { if (!opt.sound || !/add sound to an MP4/.test(e.message)) throw e; return { blob: await film(v, { ...opt, sound: null }), quiet: true, cant: true }; } };
  const fit = (x, v, l, t, w, h) => { const k = Math.min(w / v.videoWidth, h / v.videoHeight); x.drawImage(v, l + (w - v.videoWidth * k) / 2, t + (h - v.videoHeight * k) / 2, v.videoWidth * k, v.videoHeight * k); };
  const done = (r, name, length, w, h, clips, extra = "") => ({ files: [{ name, blob: r.blob }], stats: [["Clips", clips], ["Length", `${tidy(length, 1)} s`], ["Size", `${w} × ${h}`], ["File", size(r.blob.size)]], note: [extra, r.cant ? "This browser can’t add sound to an MP4, so this one is silent." : r.quiet ? "There’s no sound in this one." : ""].filter(Boolean).join(" ") });
  const chain = async (files, vs, o, job, name, extra) => {
    let total = 0; const starts = vs.map((v) => { const s = total; total += v.duration; return s; }); if (total > 1800) throw new Error("That adds up to more than 30 minutes, which is too much for a browser. Join fewer clips.");
    const [w, h] = (o.size === "first" ? [vs[0].videoWidth, vs[0].videoHeight] : o.size.split("x").map(Number)).map((n) => Math.max(2, Math.round(n / 2) * 2)); let on = 0;
    const v = reel(total, async (t) => { on = starts.findLastIndex((s) => t >= s); await seek(vs[on], t - starts[on]); });
    const sound = o.sound ? await mix(files.map((f, i) => ({ f, at: starts[i], len: vs[i].duration })), total) : null;
    const r = await make(v, { w, h, job, sound, paint: (x) => { x.fillStyle = o.back; x.fillRect(0, 0, w, h); fit(x, vs[on], 0, 0, w, h); } }); return done(r, name, total, w, h, files.length, extra);
  };
  multi("video-joiner", {
    "merge-videos": ["Join clips into one", { size: ["Shape", "first", SHAPES], back: ["Colour of any bars", "#000000"], turn: ["Play them in the opposite order", false], sound: ["Keep the sound", true] }, async (o, f, job) => { if (f.length < 2) throw new Error("Choose two or more videos first."); const files = o.turn ? [...f].reverse() : [...f]; const vs = await open(files); try { return await chain(files, vs, o, job, "joined.mp4", `Order: ${files.map((x) => x.name).join(", then ")}.`); } finally { shut(vs); } }],
    "side-by-side-video": ["Two clips next to each other", { lay: ["Layout", "side", [["side", "Side by side"], ["stack", "One above the other"]]], big: ["Height of each clip in pixels", 480, { min: 120, max: 1080 }], back: ["Colour of any gaps", "#000000"], from: ["Sound from", "first", [["first", "The first clip"], ["second", "The second clip"], ["both", "Both"], ["none", "Neither"]]] }, async (o, f, job) => {
      if (f.length < 2) throw new Error("Choose two videos first."); const files = f.slice(0, 2); const vs = await open(files); try {
        const h0 = Math.round(o.big / 2) * 2; const ws = vs.map((v) => Math.round((v.videoWidth / v.videoHeight) * h0 / 2) * 2); const side = o.lay === "side"; const w = side ? ws[0] + ws[1] : Math.max(...ws); const h = side ? h0 : h0 * 2; const total = Math.max(vs[0].duration, vs[1].duration);
        const v = reel(total, (t) => Promise.all(vs.map((a) => seek(a, t)))); const parts = files.map((x, i) => ({ f: x, at: 0, len: vs[i].duration })).filter((_, i) => o.from === "both" || (o.from === "first" ? i === 0 : o.from === "second" && i === 1)); const sound = parts.length ? await mix(parts, total) : null;
        const r = await make(v, { w, h, job, sound, paint: (x) => { x.fillStyle = o.back; x.fillRect(0, 0, w, h); if (side) { fit(x, vs[0], 0, 0, ws[0], h0); fit(x, vs[1], ws[0], 0, ws[1], h0); } else { fit(x, vs[0], 0, 0, w, h0); fit(x, vs[1], 0, h0, w, h0); } } });
        return done(r, "side-by-side.mp4", total, w, h, 2, [f.length > 2 && "Only the first two clips were used.", Math.abs(vs[0].duration - vs[1].duration) > 0.1 && "The shorter clip holds its last picture until the end."].filter(Boolean).join(" "));
      } finally { shut(vs); }
    }],
    "loop-video": ["Repeat one clip", { n: ["How many times", 3, { min: 2, max: 50, step: 1 }], sound: ["Keep the sound", true] }, async (o, f, job) => { if (!f[0]) throw new Error("Choose a video first."); const n = Math.round(o.n); const [v] = await open([f[0]]); try { const r = await chain(Array(n).fill(f[0]), Array(n).fill(v), { ...o, size: "first", back: "#000000" }, job, `${base(f[0].name)}-looped.mp4`, f.length > 1 ? "Only the first clip was used." : ""); r.stats[0] = ["Times", n]; return r; } finally { shut([v]); } }],
  }, { ask: "What do you want to do?", noFile: "Choose your videos", sample: ["video", "video"] });
})();
