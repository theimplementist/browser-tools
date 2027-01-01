/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, lines, words, need, list } = Kit;
  const L = (t) => String(t).split("\n").map((x) => x.trim()).filter(Boolean);
  multi("keyword-mixer", {
    "keyword-combiner": ["Mix lists together", { a: ["First words", "buy\ncheap\n"], b: ["Middle words", "coffee mug\ntea cup\n"], c: ["Last words", "online\nnear me\n"], skip: ["Also without the first or last word", true] }, (o) => { const [a, b, c] = [L(o.a), L(o.b), L(o.c)]; const m = (x) => (o.skip || !x.length ? ["", ...x] : x); const r = [...new Set(m(a).flatMap((x) => (b.length ? b : [""]).flatMap((y) => m(c).map((z) => [x, y, z].filter(Boolean).join(" ")))))].filter(Boolean); if (r.length > 50000) throw new Error("That makes over 50,000 phrases. Use shorter lists."); return { ...out.text(r.join("\n"), "keywords.txt"), stats: [["Phrases", r.length]] }; }],
    "keyword-match-types": ["Add match types", { list: ["Keywords", "coffee mug\ntea cup\n"], exact: ["[Exact]", true], phrase: ["“Phrase”", true], broad: ["Broad", false] }, (o) => out.text(L(o.list).map((x) => x.replace(/^[["]|[\]"]$/g, "")).flatMap((x) => [o.exact && `[${x}]`, o.phrase && `"${x}"`, o.broad && x].filter(Boolean)).join("\n"), "match-types.txt")],
    "negative-keywords": ["Find words to exclude", { terms: ["What people searched, clicks, sales", "free mug, 40, 0\nmug repair, 12, 0\nbuy mug, 90, 8\nfree tea cup, 22, 0\n"] }, (o) => { const w = {}; for (const [t, c, s] of lines(o.terms, 3)) for (const x of new Set(t.toLowerCase().split(/\s+/))) { w[x] ||= [0, 0]; w[x][0] += +c; w[x][1] += +s; } return out.table(["Word", "Clicks", "Sales"], Object.entries(w).filter(([, v]) => !v[1]).sort((a, b) => b[1][0] - a[1][0]).map(([k, v]) => [k, ...v]), { name: "exclude", note: "These words cost clicks and never made a sale." }); }],
    "keyword-grouper": ["Sort keywords into groups", { list: ["Keywords", "red coffee mug\nblue coffee mug\ntea cup set\nchina tea cup\ntravel mug\n"] }, (o) => { const k = L(o.list); const n = {}; const w = (x) => x.toLowerCase().split(/\s+/).filter((y) => y.length > 2 && !/^(the|and|for|with|near)$/.test(y)); k.forEach((x) => new Set(w(x)).forEach((y) => { n[y] = (n[y] || 0) + 1; })); return out.table(["Group", "Keyword"], k.map((x) => [w(x).sort((a, b) => n[b] - n[a] || b.length - a.length)[0] || "other", x]).sort((a, b) => a[0].localeCompare(b[0])), { name: "groups" }); }],
    "hashtag-generator": ["Turn words into hashtags", { list: ["Words", "tiny mugs\nhand made\ncoffee time\n"], style: ["Style", "camel", [["camel", "#TinyMugs"], ["low", "#tinymugs"]]] }, (o) => out.text(L(o.list).map((x) => `#${x.split(/[^\p{L}\p{N}]+/u).map((w) => (o.style === "low" ? w.toLowerCase() : w[0] ? w[0].toUpperCase() + w.slice(1) : "")).join("")}`).join(" "))],
  }, { ask: "What do you need?" });
})();
