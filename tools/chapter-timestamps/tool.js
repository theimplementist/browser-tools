/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, video } = Kit;
  const sec = (s) => { const p = s.split(":").map(Number); if (p.some((x) => !Number.isFinite(x))) throw new Error(`“${s}” isn’t a time. Write it like 1:30.`); return p.reduce((a, x) => a * 60 + x, 0); }; const tc = (s, long) => { s = Math.floor(s); const h = Math.floor(s / 3600); const m = Math.floor(s / 60) % 60; return `${long ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(s % 60).padStart(2, "0")}`; }; const read = (t) => t.split("\n").map((x) => x.trim()).filter(Boolean).map((l) => { const m = l.match(/(\d+(?::\d{1,2}){0,2})/); if (!m) throw new Error(`There’s no time in “${l}”.`); return [sec(m[1]), l.replace(m[0], "").replace(/^[\s\-–|.):]+|[\s\-–|(]+$/g, "") || "Chapter"]; }).sort((a, b) => a[0] - b[0]);
  multi("chapter-timestamps", { "youtube-chapters": ["Chapters for a description", { t: ["Rough times and names", "Unboxing 0:45\n2:10 - Washing it\n95 the lid\n1:02:05 Goodbye\n"] }, (o) => { const r = read(o.t); if (!r.length) throw new Error("Type some times first."); if (r[0][0] > 0) r.unshift([0, "Intro"]); const long = r[r.length - 1][0] >= 3600; const close = r.some((x, i) => i && x[0] - r[i - 1][0] < 10); return { text: r.map((x) => `${tc(x[0], long)} ${x[1]}`).join("\n"), note: [r.length < 3 && "Most video sites want at least three chapters.", close && "Some chapters are under 10 seconds. Make them longer."].filter(Boolean).join(" ") || "Starts at 0:00, in order, each 10 seconds or more. Good to go." }; }], "shift-timestamps": ["Move every time", { t: ["Times and names", "0:00 Hello\n1:30 Mugs\n"], by: ["Seconds to add (or minus)", 12] }, (o) => read(o.t).map((x) => `${tc(Math.max(0, x[0] + o.by), x[0] + o.by >= 3600)} ${x[1]}`).join("\n")] }, { ask: "Make" });
})();
