/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el } = Kit;
  const seg = window.Intl?.Segmenter ? { w: new Intl.Segmenter(undefined, { granularity: "word" }), s: new Intl.Segmenter(undefined, { granularity: "sentence" }), g: new Intl.Segmenter(undefined, { granularity: "grapheme" }) } : null;
  const LIMITS = [["X post", 280], ["SMS text", 160], ["Search title", 60], ["Search description", 155], ["Instagram caption", 2200], ["LinkedIn post", 3000], ["YouTube title", 100], ["Bluesky post", 300]];
  // X counts links as 23, and most emoji and Asian letters as two.
  const forX = (t) => { const s = t.replace(/https?:\/\/\S+/g, "x".repeat(23)).normalize("NFC"); let n = 0; for (const g of seg ? [...seg.g.segment(s)].map((x) => x.segment) : [...s]) { if (/\p{Extended_Pictographic}/u.test(g)) n += 2; else for (const c of g) { const p = c.codePointAt(0); n += p <= 4351 || (p >= 8192 && p <= 8205) || (p >= 8208 && p <= 8223) || (p >= 8242 && p <= 8247) ? 1 : 2; } } return n; };
  Workshop.tool("word-counter", {
    input: "Start typing, or paste something", example: "Otto had one job. Every morning he opened his lid, and every morning somebody put something in it. A photo too big to email. A contract with the wrong date. Once, a sandwich.\n\nHe never complained. He closed his lid, thought about it, and gave it back better than before.",
    run(text) {
      const w = seg ? [...seg.w.segment(text)].filter((x) => x.isWordLike).map((x) => x.segment) : text.match(/[\p{L}\p{N}'’-]+/gu) || []; const letters = seg ? [...seg.g.segment(text)].length : [...text].length; const sent = seg ? [...seg.s.segment(text)].filter((x) => /[\p{L}\p{N}]/u.test(x.segment)).length : (text.match(/[^.!?]+[.!?]+/g) || [text]).length; const paras = text.split(/\n\s*\n/).filter((p) => p.trim()).length; const mins = (r) => { const s = Math.round((w.length / r) * 60); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`; };
      const low = w.map((x) => x.toLowerCase()); const count = (list) => { const m = new Map(); list.forEach((x) => m.set(x, (m.get(x) || 0) + 1)); return [...m].filter((x) => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 8); }; const dull = new Set("a an and are as at be but by for from had has have he her his i in is it its me my not of on or our she so that the their them they this to was we were what will with you your".split(" ")); const top = count(low.filter((x) => !dull.has(x) && x.length > 1)); const phrases = []; for (const n of [5, 4, 3]) for (const [p, c] of count(low.map((_, i) => low.slice(i, i + n).join(" ")).slice(0, Math.max(0, low.length - n + 1)))) if (!phrases.some((q) => q[0].includes(p))) phrases.push([p, c]); const doubled = low.filter((x, i) => i && x === low[i - 1] && /\p{L}/u.test(x));
      const row = (list) => el("ul", { class: "tally" }, list.map(([k, c]) => el("li", {}, el("span", {}, k), el("b", {}, String(c))))); const x = forX(text);
      const node = el("div", { class: "edit" }, el("div", {}, el("h3", {}, "Will it fit?"), el("ul", { class: "fits" }, LIMITS.map(([name, max]) => { const n = name === "X post" ? x : letters; return el("li", { class: n > max ? "over" : "" }, el("span", {}, name), el("i", {}, el("i", { style: `transform:scaleX(${Math.min(1, n / max)})` })), el("b", {}, n > max ? `${(n - max).toLocaleString("en-US")} over` : `${(max - n).toLocaleString("en-US")} left`)); }))), top.length ? el("div", {}, el("h3", {}, "Said a lot"), row(top)) : "", phrases.length ? el("div", {}, el("h3", {}, "Said again and again"), row(phrases.slice(0, 6))) : "", doubled.length ? el("p", { class: "note" }, `Typed twice in a row: ${[...new Set(doubled)].join(", ")}`) : "");
      return { stats: [["Words", w.length.toLocaleString("en-US")], ["Characters", letters.toLocaleString("en-US")], ["Without spaces", (seg ? [...seg.g.segment(text)].filter((g) => g.segment.trim()).length : text.replace(/\s/g, "").length).toLocaleString("en-US")], ["Sentences", String(sent)], ["Paragraphs", String(paras)], ["Lines", String(text.split("\n").length)], ["To read", mins(238)], ["To say aloud", mins(150)]], node };
    },
  });
})();
