/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { pause, clamp, size, clock, base, ext, canvas, pen, picture, blob, video, seek, need } = Kit;
  const isGif = (f) => ext(f.name) === "gif" || f.type === "image/gif"; const isVideo = (f) => /^video\//.test(f.type) || /^(mp4|webm|mov|m4v|mkv)$/.test(ext(f.name));
  const apart = async (f, job) => {
    if (!window.ImageDecoder) throw new Error("This browser can’t take a GIF apart. Use a recent Chrome, Edge or Firefox.");
    const d = new ImageDecoder({ data: await f.arrayBuffer(), type: "image/gif" }); await d.tracks.ready; await d.completed; const n = d.tracks.selectedTrack.frameCount; const out = [];
    for (let i = 0; i < n; i++) { const { image } = await d.decode({ frameIndex: i }); const c = canvas(image.displayWidth, image.displayHeight); pen(c).drawImage(image, 0, 0); const wait = (image.duration || 1e5) / 1000; image.close(); out.push({ c, wait }); job.progress((i + 1) / n, `Frame ${i + 1} of ${n}`); }
    d.close(); return out;
  };
  Workshop.tool("gif-maker", {
    sample: "video",
    jobs: { "video-frames": { mode: "stills" }, "video-thumbnails": { mode: "sheet" }, "gif-frames": { mode: "split" } },
    options: [
      { id: "mode", type: "pick", label: "Make", value: "gif", of: [["gif", "A GIF"], ["split", "Pictures from a GIF"], ["stills", "Pictures from a video"], ["sheet", "One sheet of thumbnails"]] },
      { id: "gap", type: "number", label: "One every", min: 0.04, value: 1, step: 0.1, unit: "s", show: (o) => o.mode === "stills" }, { id: "as", type: "pick", label: "Save as", value: "jpg", of: [["jpg", "JPG"], ["png", "PNG"]], show: (o) => o.mode === "stills" || o.mode === "sheet" }, { id: "count", type: "range", label: "How many", min: 2, max: 60, value: 12, show: (o) => o.mode === "sheet" }, { id: "across", type: "range", label: "In each row", min: 1, max: 10, value: 4, show: (o) => o.mode === "sheet" }, { id: "times", type: "toggle", label: "Write the time on each", value: true, show: (o) => o.mode === "sheet" },
      { id: "w", type: "range", label: "Width", min: 80, max: 1000, step: 20, value: 440, unit: " px", show: (o) => o.mode === "gif" },
      { id: "fps", type: "range", label: "Frames a second", min: 1, max: 25, value: 10, show: (o) => o.mode === "gif" },
      { id: "from", type: "number", label: "Video starts at", min: 0, value: 0, unit: "s", half: true, keep: false, show: (o) => o.mode === "gif" },
      { id: "len", type: "number", label: "Lasts", min: 0.2, max: 30, value: 4, unit: "s", half: true, keep: false, show: (o) => o.mode === "gif" },
      { id: "way", type: "pick", label: "Plays", value: "on", of: [["on", "Forwards"], ["back", "Backwards"], ["both", "There and back"]], show: (o) => o.mode === "gif" },
      { id: "loop", type: "toggle", label: "Repeat for ever", value: true, show: (o) => o.mode === "gif" },
      { id: "colours", type: "range", label: "Colours", min: 8, max: 256, step: 8, value: 256, show: (o) => o.mode === "gif" },
    ],
    async run(files, o, job) {
      if (o.mode === "split") { const f = files.find(isGif); if (!f) throw new Error("Add a GIF to take it apart. To make a GIF, pick “A GIF” instead."); const fr = await apart(f, job); return { files: await Promise.all(fr.map(async ({ c }, i) => ({ name: `${base(f.name)}-${String(i + 1).padStart(3, "0")}.png`, blob: await blob(c) }))), stats: [["Frames", String(fr.length)]] }; }
      if (o.mode === "stills" || o.mode === "sheet") {
        const f = files.find(isVideo); if (!f) throw new Error("Add a video to get pictures out of it."); const v = await video(f); const type = o.as === "png" ? "image/png" : "image/jpeg";
        try {
          if (o.mode === "stills") { const gap = +o.gap; if (!(gap >= 0.04)) throw new Error("Leave at least 0.04 seconds between pictures."); const n = Math.max(1, Math.ceil((v.duration - 0.01) / gap)); if (n > 300) throw new Error(`That would make ${n} pictures. Leave a longer gap, so there are 300 or fewer.`); const out = []; for (let i = 0; i < n; i++) { job.progress(i / n, `Picture ${i + 1} of ${n}`); await seek(v, i * gap); const c = canvas(v.videoWidth, v.videoHeight); pen(c).drawImage(v, 0, 0, c.width, c.height); out.push({ name: `${base(f.name)}-${(i * gap).toFixed(2).padStart(7, "0")}s.${o.as}`, blob: await blob(c, type, 0.92) }); } return { files: out, stats: [["Pictures", String(n)], ["Size", `${v.videoWidth} × ${v.videoHeight}`]] }; }
          const tw = Math.round(clamp(2400 / o.across, 200, 640)); const th = Math.round((tw * v.videoHeight) / v.videoWidth); const g = 12; const rows = Math.ceil(o.count / o.across); const c = canvas(o.across * (tw + g) + g, rows * (th + g) + g); const x = pen(c); x.fillStyle = "#ffffff"; x.fillRect(0, 0, c.width, c.height);
          for (let i = 0; i < o.count; i++) { job.progress(i / o.count, `Picture ${i + 1} of ${o.count}`); const t = ((i + 0.5) / o.count) * v.duration; await seek(v, t); const px = g + (i % o.across) * (tw + g); const py = g + Math.floor(i / o.across) * (th + g); x.drawImage(v, px, py, tw, th); if (o.times) { const z = Math.max(16, tw * 0.055); x.font = `700 ${z}px "Segoe UI", Arial, sans-serif`; const s = clock(t); const w = x.measureText(s).width + z; x.fillStyle = "#0e1626"; x.fillRect(px + tw - w, py + th - z * 1.6, w, z * 1.6); x.fillStyle = "#ffffff"; x.fillText(s, px + tw - w + z / 2, py + th - z * 0.48); } }
          return { files: [{ name: `${base(f.name)}-thumbnails.${o.as}`, blob: await blob(c, type, 0.92) }], stats: [["Pictures", String(o.count)], ["Sheet", `${c.width} × ${c.height}`]] };
        } finally { URL.revokeObjectURL(v.src); }
      }
      await need("gifenc"); const { GIFEncoder, quantize, applyPalette } = window.gifenc; const frames = []; const delay = 1000 / o.fps; let H = 0; const vid = files.find(isVideo);
      const fit = (src, w, h) => { H ||= Math.max(1, Math.round((o.w * h) / w)); const c = canvas(o.w, H); const x = pen(c); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, H); const k = Math.min(o.w / w, H / h); x.drawImage(src, (o.w - w * k) / 2, (H - h * k) / 2, w * k, h * k); return c; };
      if (vid) {
        const v = await video(vid); const from = clamp(+o.from || 0, 0, v.duration); const len = Math.min(clamp(+o.len || 4, 0.1, 30), v.duration - from); if (len <= 0) throw new Error(`That video is only ${clock(v.duration)} long. Start earlier.`); const n = Math.max(1, Math.round(len * o.fps));
        for (let i = 0; i < n; i++) { job.progress((i / n) * 0.5, `Frame ${i + 1} of ${n}`); await seek(v, from + i / o.fps); frames.push([fit(v, v.videoWidth, v.videoHeight), delay]); } URL.revokeObjectURL(v.src);
      } else for (const f of files) { if (isGif(f) && window.ImageDecoder) for (const { c, wait } of await apart(f, job)) frames.push([fit(c, c.width, c.height), files.length === 1 ? wait : delay]); else { const i = await picture(f); frames.push([fit(i, i.w, i.h), delay]); } }
      if (o.way === "back") frames.reverse(); else if (o.way === "both") frames.push(...frames.slice(1, -1).reverse());
      const gif = GIFEncoder();
      for (let i = 0; i < frames.length; i++) { const [c, wait] = frames[i]; const d = pen(c).getImageData(0, 0, c.width, c.height).data; const palette = quantize(d, o.colours); gif.writeFrame(applyPalette(d, palette), c.width, c.height, { palette, delay: wait, repeat: o.loop ? 0 : -1 }); job.progress(0.5 + (i / frames.length) * 0.5, `Drawing ${i + 1} of ${frames.length}`); await pause(); }
      gif.finish(); const b = new Blob([gif.bytes()], { type: "image/gif" }); const total = frames.reduce((a, f) => a + f[1], 0) / 1000;
      return { files: [{ name: `${base(files[0].name)}.gif`, blob: b }], stats: [["Frames", String(frames.length)], ["Length", `${total.toFixed(1)} s`], ["File", size(b.size)]], note: frames.length === 1 ? "One picture makes a very still GIF. Add more pictures, or a video." : b.size > 8e6 ? "That’s a big GIF. Make it narrower or drop the frames a second." : "" };
    },
  });
})();
