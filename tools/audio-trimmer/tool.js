/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, size, clock, rename, blob, audio, strip, wave } = Kit;
  Workshop.tool("audio-trimmer", {
    sample: "sound",
    options: [
      { id: "keep", type: "pick", label: "The part you picked", value: "in", of: [["in", "Keep it"], ["out", "Cut it out"]] },
      { id: "fadeIn", type: "range", label: "Fade in", min: 0, max: 10, step: 0.1, value: 0, unit: " s" },
      { id: "fadeOut", type: "range", label: "Fade out", min: 0, max: 10, step: 0.1, value: 0.2, unit: " s" },
      { id: "to", type: "pick", label: "Save as", value: "m4a", of: [["m4a", "M4A, small"], ["wav", "WAV, perfect"]] },
      { id: "pic", type: "toggle", label: "Save a picture of the sound too", value: false },
    ],
    async stage(host, [f], o) {
      const b = await audio(f); let ctx; let src; let raf; const say = el("p", { class: "note" }); const play = el("button", { class: "btn", type: "button" }, "Play this part");
      const stop = () => { cancelAnimationFrame(raf); try { src?.stop(); } catch { /* already stopped */ } src = null; play.textContent = "Play this part"; };
      const go = (from, to) => { stop(); ctx ||= new AudioContext(); ctx.resume(); src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination); const t0 = ctx.currentTime; src.start(0, from, to - from); const mine = src; src.onended = () => { if (src === mine) stop(); }; play.textContent = "Stop"; const tick = () => { s.head(Math.min(to, from + ctx.currentTime - t0)); if (src === mine) raf = requestAnimationFrame(tick); }; tick(); };
      const tell = () => { say.textContent = `${clock(s.from)} to ${clock(s.to)}, so ${clock(s.to - s.from)} out of ${clock(b.duration)}`; };
      const s = strip(host, { duration: b.duration, back: wave(b), onchange: () => { stop(); tell(); }, onseek: (t) => go(Math.min(t, b.duration - 0.05), b.duration) }); play.onclick = () => (src ? stop() : go(s.from, s.to));
      const box = (k, label) => { const i = el("input", { class: "field", type: "number", min: "0", max: b.duration.toFixed(2), step: "0.1", "aria-label": label }); i.addEventListener("change", () => { s.set(k, +i.value); }); return i; }; const i1 = box("from", "Start, in seconds"); const i2 = box("to", "End, in seconds"); const sync = () => { i1.value = s.from.toFixed(2); i2.value = s.to.toFixed(2); };
      host.append(say, el("div", { class: "edit-bar" }, el("label", { class: "tiny" }, "Start ", i1), play, el("label", { class: "tiny" }, "End ", i2))); sync(); tell(); host.addEventListener("pointerup", sync); host.addEventListener("keyup", (e) => { if (e.target.role === "slider" || e.target.getAttribute("role") === "slider") sync(); });
      return { quit: () => { stop(); ctx?.close(); }, set: s.set, values: () => { stop(); return { sound: b, from: s.from, till: s.to }; } };
    },
    async run([f], o, job) {
      const { sound: b, from, till: to } = o; let c;
      if (o.keep === "in") c = Kit.cutSound(b, from, to);
      else { const a = Math.round(from * b.sampleRate); const z = Math.min(b.length, Math.round(to * b.sampleRate)); if (b.length - (z - a) < 100) throw new Error("That would cut out the whole sound. Pick a smaller part."); c = Kit.sound(b.numberOfChannels, b.length - (z - a), b.sampleRate); for (let i = 0; i < b.numberOfChannels; i++) { const d = b.getChannelData(i); c.copyToChannel(d.subarray(0, a), i); c.copyToChannel(d.subarray(z), i, a); } }
      const sr = c.sampleRate; const n1 = Math.min(c.length, o.fadeIn * sr); const n2 = Math.min(c.length, o.fadeOut * sr); for (let i = 0; i < c.numberOfChannels; i++) { const d = c.getChannelData(i); for (let k = 0; k < n1; k++) d[k] *= k / n1; for (let k = 0; k < n2; k++) d[d.length - 1 - k] *= k / n2; }
      job.progress(0.4); const files = [await Kit.saveSound(c, rename(f, "cut"), o.to, job)]; if (o.pic) files.push({ name: rename(f, "wave", "png"), blob: await blob(wave(c, 1600, 400)) });
      return { files, stats: [["Length", clock(c.duration)], ["File", size(files[0].blob.size)]] };
    },
  });
})();
