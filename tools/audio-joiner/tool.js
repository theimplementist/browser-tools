/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { size, clock, audio, order } = Kit;
  Workshop.tool("audio-joiner", {
    sample: ["sound", "sound2"],
    options: [
      { id: "how", type: "pick", label: "Between sounds", value: "blend", of: [["blend", "Blend"], ["cut", "Straight cut"], ["gap", "A gap"]] },
      { id: "len", type: "range", label: "How long", min: 0.1, max: 8, step: 0.1, value: 0.8, unit: " s", show: (o) => o.how !== "cut" },
      { id: "even", type: "toggle", label: "Match the loudness", value: true },
      { id: "to", type: "pick", label: "Save as", value: "m4a", of: [["m4a", "M4A, small"], ["wav", "WAV, perfect"]] },
    ],
    async run(files, o, job) {
      const list = await job.each(files, async (f) => Kit.resample(await audio(f), 48000, 2)); const sr = 48000;
      if (o.even) for (const b of list) { let s = 0; let top = 0; const d = [b.getChannelData(0), b.getChannelData(1)]; for (const c of d) for (let i = 0; i < c.length; i++) { s += c[i] * c[i]; top = Math.max(top, Math.abs(c[i])); } const rms = Math.sqrt(s / (b.length * 2)); if (!rms) continue; const g = Math.min(0.12 / rms, 0.95 / top); for (const c of d) for (let i = 0; i < c.length; i++) c[i] *= g; }
      const x = o.how === "cut" ? 0 : Math.round(o.len * sr); let at = 0; const spots = list.map((b, i) => { const lap = o.how === "blend" && i ? Math.min(x, Math.floor(b.length / 2), Math.floor(list[i - 1].length / 2)) : 0; if (i) at += o.how === "gap" ? x : -lap; const s = { at, lap }; at += b.length; return s; });
      if (at > sr * 7200) throw new Error("That adds up to more than two hours, which is too much for a browser. Join fewer at a time."); const out = Kit.sound(2, at, sr);
      list.forEach((b, i) => { const { at: a, lap } = spots[i]; const next = spots[i + 1]?.lap || 0; for (let c = 0; c < 2; c++) { const s = b.getChannelData(c); const d = out.getChannelData(c); for (let k = 0; k < s.length; k++) { let g = 1; if (k < lap) g = Math.sin(((k / lap) * Math.PI) / 2); const left = s.length - k; if (left <= next) g *= Math.sin(((left / next) * Math.PI) / 2); d[a + k] += s[k] * g; } } });
      for (let c = 0; c < 2; c++) { const d = out.getChannelData(c); for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > 1) d[i] = Math.sign(d[i]); }
      const r = await Kit.saveSound(out, "joined", o.to, job); return { files: [r], stats: [["Sounds", String(files.length)], ["Length", clock(out.duration)], ["File", size(r.blob.size)]], node: order(files, job) };
    },
  });
})();
