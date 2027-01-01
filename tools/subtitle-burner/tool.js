/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, tidy, words, file, blob, base, size, video, film, audio } = Kit;
  const LOOK = { z: ["Text size, % of the height", 6, { min: 2, max: 20, step: 0.5 }], at: ["Where", "bottom", [["bottom", "Bottom"], ["middle", "Middle"], ["top", "Top"]]], c: ["Text colour", "#ffffff"], back: ["Behind the words", "box", [["box", "Dark box"], ["line", "Dark outline"], ["none", "Nothing"]]] };
  const secs = (s) => { const m = s.trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[,.](\d{1,3}))?$/); return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + +`0.${m[4] || 0}` : NaN; };
  const cues = (t) => { const got = []; for (const part of t.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split(/\n\s*\n/)) { const ls = part.split("\n"); const i = ls.findIndex((l) => l.includes("-->")); if (i < 0) continue; const [a, b] = ls[i].split("-->"); const from = secs(a); const to = secs(b.trim().split(/\s+/)[0]); if (!(to > from)) throw new Error(`This time line doesn’t work: “${ls[i].trim()}”. It should look like 00:00:01,000 --> 00:00:03,000.`); const say = ls.slice(i + 1).join("\n").replace(/<[^>\n]*>|\{\\[^}\n]*\}/g, "").trim(); if (say) got.push({ from, to, say }); } if (!got.length) throw new Error("There are no subtitles in there. Paste the words from an SRT file."); return got; };
  const wrap = (x, t, most) => t.split("\n").flatMap((l) => { const got = []; let now = ""; for (const w of l.split(/\s+/).filter(Boolean)) { const next = now ? `${now} ${w}` : w; if (x.measureText(next).width <= most) { now = next; continue; } if (now) got.push(now); now = ""; for (const ch of w) { if (now && x.measureText(now + ch).width > most) { got.push(now); now = ""; } now += ch; } } if (now) got.push(now); return got; });
  const letter = (x, say, w, h, o) => {
    const z = Math.max(8, (h * o.z) / 100); x.font = `700 ${z}px Arial, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; const ls = wrap(x, say, w * 0.88); const gap = z * 1.35; const tall = ls.length * gap; const top = o.at === "top" ? h * 0.05 : o.at === "middle" ? (h - tall) / 2 : h * 0.95 - tall;
    ls.forEach((l, i) => { const y = top + gap * (i + 0.5); if (o.back === "box") { const lw = x.measureText(l).width + z * 0.7; x.fillStyle = "rgba(0,0,0,.72)"; x.fillRect((w - lw) / 2, y - gap / 2, lw, gap); } else if (o.back === "line") { x.lineWidth = z * 0.2; x.strokeStyle = "#000000"; x.strokeText(l, w / 2, y); } x.fillStyle = o.c; x.fillText(l, w / 2, y); });
  };
  const burn = async (f, o, job, plan) => {
    if (!f[0]) throw new Error("Choose a video first."); const v = await video(f[0]); try {
      const said = plan(v.duration); const w = Math.round(v.videoWidth / 2) * 2; const h = Math.round(v.videoHeight / 2) * 2; let sound = await audio(f[0]).catch(() => null); let note = sound ? "" : "There’s no sound in this video, so the new one is silent too."; const late = said.filter((c) => c.from >= v.duration).length; if (late === said.length) throw new Error(`All the words start after the video ends, at ${tidy(v.duration, 1)} seconds.`);
      const go = () => film(v, { w, h, job, sound, paint: (x) => { x.drawImage(v, 0, 0, w, h); const say = said.filter((c) => v.currentTime >= c.from && v.currentTime < c.to).map((c) => c.say).join("\n"); if (say) letter(x, say, w, h, o); } }); let b;
      try { b = await go(); } catch (e) { if (!sound || !/add sound to an MP4/.test(e.message)) throw e; sound = null; note = "This browser can’t add sound to an MP4, so this one is silent."; b = await go(); }
      if (late) note = `${late} ${late === 1 ? "line starts" : "lines start"} after the video ends, so you won’t see ${late === 1 ? "it" : "them"}. ${note}`.trim();
      return { files: [{ name: `${base(f[0].name)}-subtitled.mp4`, blob: b }], stats: [["Lines shown", said.length - late], ["Length", `${tidy(v.duration, 1)} s`], ["File", size(b.size)]], ...(note && { note }) };
    } finally { URL.revokeObjectURL(v.src); }
  };
  multi("subtitle-burner", {
    "burn-subtitles-into-video": ["Burn in SRT subtitles", { t: ["Paste your SRT here", "1\n00:00:00,000 --> 00:00:01,000\nThis is a mug.\n\n2\n00:00:01,000 --> 00:00:03,000\nIt holds tea.\n", { rows: 9 }], ...LOOK }, (o, f, job) => burn(f, o, job, () => cues(o.t))],
    "add-caption-to-video": ["One caption", { t: ["Words", "Wait for it"], from: ["Show from, in seconds", 0, { min: 0, step: 0.1 }], to: ["Hide at, in seconds (0 for the end)", 0, { min: 0, step: 0.1 }], ...LOOK }, (o, f, job) => { if (!o.t.trim()) throw new Error("Type a caption first."); if (o.to && o.to <= o.from) throw new Error("The caption has to hide after it shows."); return burn(f, o, job, () => [{ from: o.from, to: o.to || Infinity, say: o.t }]); }],
    "captions-from-text": ["Lines, shared out evenly", { t: ["One caption on each line", "First, a mug.\nThen, some tea.\n", { rows: 6 }], ...LOOK }, (o, f, job) => { const ls = o.t.split("\n").map((l) => l.trim()).filter(Boolean); if (!ls.length) throw new Error("Type at least one line."); return burn(f, o, job, (d) => ls.map((say, i) => ({ from: (d * i) / ls.length, to: i === ls.length - 1 ? Infinity : (d * (i + 1)) / ls.length, say }))); }],
  }, { ask: "Add", noFile: "Choose a video", sample: "video" });
})();
