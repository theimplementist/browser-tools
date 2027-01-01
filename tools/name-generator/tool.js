/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, words, base, many, random } = Kit;
  const A = "bright happy tiny bold swift sunny clever cosy lucky north wild little".split(" "); const Z = "lab hub nest works kit base loop craft yard box wave spot".split(" "); const E = "ly ify io a o en ero".split(" "); const cap = (s) => s[0].toUpperCase() + s.slice(1); const pick = (l) => l[random(l.length)];
  const ws = (t) => { const w = String(t).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean); if (!w.length) throw new Error("Type a word or two first."); return w; }; const make = (fn, n) => { const s = new Set(); for (let i = 0; i < n * 20 && s.size < n; i++) s.add(fn()); return [...s]; };
  multi("name-generator", {
    "business-name-generator": ["Company and product names", { w: ["Your words", "mug coffee pocket"], n: ["How many", 24, { min: 1, max: 200 }], max: ["Longest name", 14, { min: 4, max: 30 }], more: ["Shuffle", false] }, (o) => { const w = ws(o.w); const r = make(() => { const a = pick(w); const b = pick(w); return pick([() => cap(pick(A)) + cap(a), () => cap(a) + pick(Z), () => cap(a.replace(/[aeiouy]+$/, "")) + pick(E), () => cap(a.slice(0, Math.ceil(a.length * 0.6))) + b.slice(-Math.ceil(b.length * 0.6)), () => cap(a) + cap(b)])(); }, o.n * 2).filter((x) => x.length <= o.max).slice(0, o.n); if (!r.length) throw new Error("Nothing that short. Allow longer names."); return out.text(r.join("\n"), "names.txt", { note: "Made from word parts, on your computer. Search for a name and check trade marks before you use it." }); }],
    "username-generator": ["Usernames", { w: ["Your words", "sam mugs"], n: ["How many", 20, { min: 1, max: 200 }], num: ["Add numbers", true] }, (o) => { const w = ws(o.w); return out.text(make(() => `${pick([pick(A), pick(w)])}${pick(["", "_", "."])}${pick(w)}${o.num ? random(100) : ""}`, o.n).join("\n")); }],
    "team-name-generator": ["Team names", { w: ["Town or word", "Leeds"], n: ["How many", 12, { min: 1, max: 60 }] }, (o) => out.text(make(() => `${cap(ws(o.w)[0])} ${pick("Otters Comets Kettles Badgers Rockets Teapots Falcons Biscuits Thunder Pirates Turnips Giants Penguins Wolves".split(" "))}`, Math.min(14, o.n)).join("\n"))],
    "domain-name-ideas": ["Web address ideas", { w: ["Name", "Tiny Mug"], ends: ["Endings", ".com .co .app .shop .io"] }, (o) => { const s = ws(o.w).join(""); return out.text(o.ends.split(/\s+/).filter(Boolean).flatMap((e) => [s, `get${s}`, `${s}hq`, `try${s}`].map((x) => x + (e[0] === "." ? e : `.${e}`))).join("\n"), "", { note: "Ideas only. Check with a domain seller to see which are free." }); }],
  }, { ask: "Make" });
})();
