/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, clamp, size, clock, rename, canvas, pen, blob, audio, video, seek, film, strip } = Kit;
  Workshop.tool("video-trimmer", {
    sample: "video",
    jobs: { "video-frame-by-frame": {}, "save-video-frame": {} },
    options: [
      { id: "speed", type: "range", label: "Speed", min: 0.25, max: 4, step: 0.25, value: 1, say: (v) => `${v}×` },
      { id: "mute", type: "toggle", label: "No sound", value: false },
      { id: "turn", type: "pick", label: "Turn", value: 0, of: [[0, "No"], [1, "Right"], [2, "Upside down"], [3, "Left"]] },
      { id: "fx", type: "toggle", label: "Mirror it", value: false },
      { id: "fps", type: "pick", label: "Frames a second", value: 30, of: [[24, "24"], [30, "30"], [60, "60"]] },
    ],
    async stage(host, [f], o, api) {
      const v = await video(f); v.muted = o.mute; const shell = el("div", { class: "reel" }, v); host.append(shell); const film = el("div", { class: "film" }); const n = 10; const probe = await video(f);
      for (let i = 0; i < n; i++) { await seek(probe, ((i + 0.5) / n) * probe.duration); if (!api.alive()) { v.pause(); return; } const c = canvas((120 * v.videoWidth) / v.videoHeight, 120); pen(c).drawImage(probe, 0, 0, c.width, 120); film.append(c); } URL.revokeObjectURL(probe.src);
      const say = el("p", { class: "note" }); const play = el("button", { class: "btn", type: "button" }, "Play this part"); const tell = () => { say.textContent = `${clock(s.from)} to ${clock(s.to)}. Your clip will last ${clock((s.to - s.from) / o.speed)}.`; };
      const s = strip(host, { duration: v.duration, back: film, onchange: (x, k) => { v.pause(); v.currentTime = Math.min(x[k], v.duration - 0.01); tell(); }, onseek: (t) => { v.pause(); v.currentTime = t; } });
      play.onclick = () => { if (!v.paused) return v.pause(); if (v.currentTime < s.from || v.currentTime >= s.to - 0.05) v.currentTime = s.from; v.playbackRate = o.speed; v.play(); }; v.onplay = () => { play.textContent = "Stop"; tick(); }; v.onpause = () => { play.textContent = "Play this part"; };
      const tick = () => { s.head(v.currentTime); if (v.paused || !host.isConnected) return v.pause(); if (v.currentTime >= s.to) { v.pause(); v.currentTime = s.from; } requestAnimationFrame(tick); }; v.ontimeupdate = () => s.head(v.currentTime);
      const pose = () => { const k = o.turn % 2 ? Math.min(v.videoWidth, v.videoHeight) / Math.max(v.videoWidth, v.videoHeight) : 1; v.style.transform = `${o.fx ? "scaleX(-1) " : ""}rotate(${o.turn * 90}deg) scale(${k})`; v.muted = o.mute; v.playbackRate = o.speed; tell(); }; pose();
      // Videos don't say how long a frame lasts, so move a little at a time until the picture really changes.
      const spot = el("p", { class: "note", role: "status", hidden: true }); let at = null; let busy = false; const show = async (t) => { const seen = v.requestVideoFrameCallback ? new Promise((ok) => { const id = v.requestVideoFrameCallback((_, m) => ok(m.mediaTime)); setTimeout(() => { v.cancelVideoFrameCallback(id); ok(null); }, 300); }) : null; await seek(v, clamp(t, 0, Math.max(0, v.duration - 0.001))); return seen; }; const where = (t) => { spot.hidden = false; spot.textContent = `At ${t.toFixed(3)} seconds`; s.head(t); };
      const step = (way) => async () => { if (busy) return; busy = true; v.pause(); try { const here = v.currentTime; if (at === null || Math.abs(here - at) > 0.01) at = (await show(here + 0.001)) ?? here; let t = at; for (let i = 1; i <= 12; i++) { t = at + (way * i) / 60 + 0.002; if (t < 0 || t >= v.duration) { t = at; break; } const m = await show(t); if (m === null) { if (i > 1) break; } else if (Math.abs(m - at) > 0.001) { t = m; break; } } at = t; where(at); } finally { busy = false; } };
      const keep = el("button", { class: "btn", type: "button" }, "Save this frame"); keep.onclick = async () => { if (busy) return; busy = true; v.pause(); try { const odd = o.turn % 2; const c = canvas(odd ? v.videoHeight : v.videoWidth, odd ? v.videoWidth : v.videoHeight); const x = pen(c); x.translate(c.width / 2, c.height / 2); if (o.fx) x.scale(-1, 1); x.rotate((o.turn * Math.PI) / 2); x.drawImage(v, -v.videoWidth / 2, -v.videoHeight / 2); where(v.currentTime); api.take(await blob(c), rename(f, `frame-${v.currentTime.toFixed(3)}s`, "png")); } finally { busy = false; } };
      host.append(say, el("div", { class: "edit-bar" }, play), el("div", { class: "edit-bar" }, el("button", { class: "btn btn-quiet", type: "button", onclick: step(-1) }, "Back a frame"), el("button", { class: "btn btn-quiet", type: "button", onclick: step(1) }, "On a frame"), keep), spot);
      return { changed: pose, set: s.set, quit: () => v.pause(), values: () => { v.pause(); return { from: s.from, to: s.to }; } };
    },
    async run([f], o, job) {
      const v = await video(f); const odd = o.turn % 2; const k = Math.min(1, 1920 / Math.max(v.videoWidth, v.videoHeight)); const w = Math.round(((odd ? v.videoHeight : v.videoWidth) * k) / 2) * 2; const h = Math.round(((odd ? v.videoWidth : v.videoHeight) * k) / 2) * 2; let track = null; let silent = "";
      if (!o.mute) { try { track = Kit.cutSound(await audio(f), o.from, o.to); if (o.speed !== 1) track = Kit.stretch(track, o.speed); } catch { silent = "There was no sound in this video, so there’s none in the new one."; } }
      const b = await film(v, { w, h, from: o.from, to: o.to, speed: o.speed, fps: o.fps, sound: track, job, paint: (x) => { x.translate(w / 2, h / 2); if (o.fx) x.scale(-1, 1); x.rotate((o.turn * Math.PI) / 2); x.drawImage(v, (odd ? -h : -w) / 2, (odd ? -w : -h) / 2, odd ? h : w, odd ? w : h); } }); URL.revokeObjectURL(v.src);
      return { files: [{ name: rename(f, "cut", "mp4"), blob: b }], stats: [["Length", clock((o.to - o.from) / o.speed)], ["Size", `${w} × ${h}`], ["File", size(b.size)]], note: silent };
    },
  });
})();
