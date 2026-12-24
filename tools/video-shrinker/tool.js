/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { clamp, size, clock, rename, audio, video, film } = Kit;
  Workshop.tool("video-shrinker", {
    sample: "video",
    wait: "Ready when you are",
    waitLine: "Pick a size, then press Shrink. It redraws every frame on your own computer, so a long video takes a while. You can stop at any time.",
    options: [
      { id: "side", type: "pick", label: "Picture height", value: 720, of: [[0, "Same"], [1080, "1080"], [720, "720"], [480, "480"], [360, "360"]] },
      { id: "shape", type: "pick", label: "Shape", value: 0, of: [[0, "Same"], [9 / 16, "Phone"], [1, "Square"], [4 / 5, "4:5"], [16 / 9, "Wide"]] },
      { id: "at", type: "range", label: "Which part to keep", min: 0, max: 100, value: 50, say: (v) => (v < 35 ? "Left or top" : v > 65 ? "Right or bottom" : "Middle"), show: (o) => o.shape > 0 },
      { id: "q", type: "pick", label: "File size", value: 0.06, of: [[0.12, "Bigger, sharper"], [0.06, "Balanced"], [0.03, "Tiny"]] },
      { id: "cap", type: "number", label: "Or fit under a size", min: 0.1, value: null, unit: "MB", hint: "no limit", keep: false },
      { id: "fps", type: "pick", label: "Frames a second", value: 30, of: [[15, "15"], [24, "24"], [30, "30"]] },
      { id: "sound", type: "toggle", label: "Keep the sound", value: true },
    ],
    async run([f], o, job) {
      const v = await video(f); const W = v.videoWidth; const H = v.videoHeight; let cw = W; let ch = H; if (o.shape) { if (W / H > o.shape) cw = H * o.shape; else ch = W / o.shape; } const short = Math.min(cw, ch); const k = o.side ? Math.min(1, o.side / short) : Math.min(1, 2160 / short); const w = Math.max(2, Math.round((cw * k) / 2) * 2); const h = Math.max(2, Math.round((ch * k) / 2) * 2); const l = ((W - cw) * o.at) / 100; const t = ((H - ch) * o.at) / 100; let track = null;
      if (o.sound) { try { track = await audio(f); } catch { /* no sound in it */ } }
      const now = Math.max(8e4, (f.size * 8) / v.duration - (track ? 128000 : 0)) * ((w * h) / (cw * ch)); const press = { 0.12: 0.8, 0.06: 0.55, 0.03: 0.3 }[o.q] || 0.55; let bitrate = clamp(Math.min(w * h * o.fps * o.q, now * press), 6e4, 2e7); // never spend more than the file already does
      if (o.cap) { const room = (o.cap * 8e6 * 0.9) / v.duration - (track ? 128000 : 0); if (room < 60000) throw new Error(`${clock(v.duration)} of video can’t fit in ${o.cap} MB. Try a bigger limit, or trim it first.`); bitrate = Math.min(bitrate, room); }
      const b = await film(v, { w, h, fps: o.fps, bitrate, sound: track, job, paint: (x) => x.drawImage(v, l, t, cw, ch, 0, 0, w, h) }); URL.revokeObjectURL(v.src); const less = Math.round((1 - b.size / f.size) * 100);
      return { files: [{ name: rename(f, "small", "mp4"), blob: b }], stats: [["Before", size(f.size)], ["After", size(b.size)], less >= 0 ? ["Smaller by", `${less}%`] : ["Bigger by", `${-less}%`], ["Size", `${w} × ${h}`]], note: less < 0 ? "Your video was already squeezed harder than this. Pick a smaller height, or “Tiny”." : o.cap && b.size > o.cap * 1e6 ? "It came out a little over your limit. Lower the limit slightly and try again." : "" };
    },
  });
})();
