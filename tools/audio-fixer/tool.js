/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { pause, clamp, size, clock, rename, audio } = Kit;
  const rate = async (b, r) => { const o = new OfflineAudioContext(b.numberOfChannels, Math.max(1, Math.ceil(b.length / r)), b.sampleRate); const s = o.createBufferSource(); s.buffer = b; s.playbackRate.value = r; s.connect(o.destination); s.start(); return o.startRendering(); };
  const quiet = (b, db, least) => {
    const sr = b.sampleRate; const win = Math.round(sr * 0.02); const lim = 10 ** (db / 20); const n = Math.ceil(b.length / win); const loud = new Uint8Array(n); const ch = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
    for (let i = 0; i < n; i++) { let p = 0; for (const d of ch) for (let k = i * win; k < Math.min(b.length, (i + 1) * win); k++) p = Math.max(p, Math.abs(d[k])); loud[i] = p > lim ? 1 : 0; }
    const pad = 5; const keep = []; let i = 0; while (i < n) { let j = i; while (j < n && loud[j] === loud[i]) j++; if (loud[i] || (j - i) * 0.02 < least) keep.push([i, j]); else { if (i > 0) keep.push([i, Math.min(j, i + pad)]); if (j < n) keep.push([Math.max(i, j - pad), j]); } i = j; }
    const spans = []; for (const [a, z] of keep) { const l = spans[spans.length - 1]; if (l && l[1] >= a * win) l[1] = Math.min(b.length, z * win); else spans.push([a * win, Math.min(b.length, z * win)]); }
    const len = spans.reduce((a, s) => a + s[1] - s[0], 0); if (!len) throw new Error("It’s all quieter than that. Turn “Quieter than” down."); const out = Kit.sound(b.numberOfChannels, len, sr); const f = Math.round(sr * 0.004);
    ch.forEach((d, c) => { const o = out.getChannelData(c); let at = 0; for (const [a, z] of spans) { o.set(d.subarray(a, z), at); for (let k = 0; k < Math.min(f, z - a); k++) { if (a > 0) o[at + k] *= k / f; if (z < b.length) o[at + z - a - 1 - k] *= k / f; } at += z - a; } }); return out;
  };
  Workshop.tool("audio-fixer", {
    sample: "sound",
    options: [
      { id: "gain", type: "range", label: "Volume", min: -30, max: 30, value: 0, say: (v) => `${v > 0 ? "+" : ""}${v} dB` },
      { id: "even", type: "toggle", label: "As loud as it can go", hint: "Without crackling", value: true },
      { id: "speed", type: "range", label: "Speed", min: 0.25, max: 4, step: 0.05, value: 1, say: (v) => `${v}×` },
      { id: "hold", type: "toggle", label: "Keep the voice normal", hint: "Off gives you chipmunks", value: true, show: (o) => o.speed !== 1 },
      { id: "pitch", type: "range", label: "Pitch", min: -12, max: 12, step: 0.5, value: 0, say: (v) => (v ? `${v > 0 ? "+" : ""}${v} notes` : "Normal") },
      { id: "gone", type: "toggle", label: "Take out the silences", value: false },
      { id: "db", type: "range", label: "Quieter than", min: -70, max: -15, value: -42, unit: " dB", show: (o) => o.gone },
      { id: "least", type: "range", label: "Longer than", min: 0.1, max: 3, step: 0.1, value: 0.4, unit: " s", show: (o) => o.gone },
      { id: "back", type: "toggle", label: "Backwards", value: false },
      { id: "mono", type: "toggle", label: "Mix to one channel", value: false },
      { id: "to", type: "pick", label: "Save as", value: "m4a", of: [["m4a", "M4A, small"], ["wav", "WAV, perfect"]] },
    ],
    async run(files, o, job) {
      let was = 0; let now = 0; let hot = false;
      const out = await job.each(files, async (f, _, sub) => {
        let b = await audio(f); was += b.duration; sub(0.2); if (o.gone) b = quiet(b, o.db, o.least); if (o.mono && b.numberOfChannels > 1) b = await Kit.resample(b, b.sampleRate, 1); await pause();
        const p = 2 ** (o.pitch / 12); const keep = o.speed === 1 || o.hold; const tempo = keep ? o.speed / p : 1 / p; const r = keep ? p : p * o.speed; if (Math.abs(tempo - 1) > 0.004) b = Kit.stretch(b, tempo); sub(0.5); if (Math.abs(r - 1) > 0.001) b = await rate(b, r);
        let top = 0; const ch = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)); if (o.back) ch.forEach((d) => d.reverse()); for (const d of ch) for (let i = 0; i < d.length; i++) top = Math.max(top, Math.abs(d[i]));
        let g = 10 ** (o.gain / 20); if (o.even && top > 0) g = Math.min(g, 1) * (0.891 / top); if (top * g > 1.001) hot = true; if (g !== 1) for (const d of ch) for (let i = 0; i < d.length; i++) d[i] = clamp(d[i] * g, -1, 1); now += b.duration; sub(0.7);
        const res = await Kit.saveSound(b, rename(f, "fixed"), o.to, job); return { ...res, note: `${clock(b.duration)}, ${size(res.blob.size)}` };
      });
      return { files: out, stats: [["Was", clock(was)], ["Now", clock(now)]], note: hot ? "That’s so loud it will crackle. Turn the volume down, or switch on “As loud as it can go”." : "" };
    },
  });
})();
