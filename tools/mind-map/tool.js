/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, lines, chart, svg, svgText, words, file, COLOURS, size, list } = Kit;
  const IDEAS = "New mug\n  Shape\n    Tall\n    Tiny\n  Colour\n    Orange\n    Blue\n  Selling it\n    Market stall\n    Website\n"; const TEAM = "Ada Pott, Head of mugs\n  Ben Kiln, Making\n    Cy Glaze, Painter\n    Di Clay, Potter\n  Eve Shelf, Selling\n    Flo Till, Shop\n";
  const tree = (t) => { const roots = []; const up = []; let n = 0; for (const l of t.replace(/\t/g, "    ").split("\n")) { const s = l.trim().replace(/^[-*•]\s+/, ""); if (!s) continue; const at = l.length - l.trimStart().length; while (up.length && up.at(-1).at >= at) up.pop(); const x = { s, at, kids: [] }; (up.length ? up.at(-1).kids : roots).push(x); up.push(x); n++; } if (!n) throw new Error("Type at least one line."); if (n > 400) throw new Error("That’s over 400 lines. Try a smaller part."); return { roots, n }; };
  const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s); const deep = (x) => 1 + Math.max(0, ...x.kids.map(deep)); const leaves = (x) => (x.kids.length ? x.kids.reduce((a, k) => a + leaves(k), 0) : 1); const HELP = "Your list. Put spaces in front of a line to hang it under the one above";
  multi("mind-map", {
    "mind-map-maker": ["Mind map", { t: [HELP, IDEAS], both: ["Branches on both sides", true] }, async (o, f) => {
      const { roots, n } = tree(await words(f, o.t)); const root = roots.length === 1 ? roots[0] : { s: "Ideas", kids: roots }; const G = 46; const wide = (x) => cut(x.s, 34).length * 8.6 + 30; const sides = [[], []]; let sum = 0; const total = leaves(root); for (const k of root.kids) { sides[o.both && sum >= total / 2 ? 1 : 0].push(k); sum += leaves(k); }
      const cols = (ks) => { const w = []; const go = (x, d) => { w[d] = Math.max(w[d] || 0, wide(x)); x.kids.forEach((k) => go(k, d + 1)); }; ks.forEach((k) => go(k, 0)); return w; }; const high = (ks) => ks.reduce((a, k) => a + leaves(k), 0) * G; const spans = sides.map((s) => cols(s).reduce((a, w) => a + w + 56, 0)); const tall = Math.max(G + 10, ...sides.map(high)); const rw = wide(root) + 20; const X = 24 + spans[1]; const cy = 24 + tall / 2; let under = ""; let b = "";
      sides.forEach((ks, side) => { const w = cols(ks); const dir = side ? -1 : 1; let top = cy - high(ks) / 2;
        const put = (x, d, edge, py, colour, t) => { const y = t + (leaves(x) * G) / 2; const near = edge + dir * 56; const ww = wide(x); const left = dir > 0 ? near : near - ww; const far = near + dir * w[d]; under += `<path d="M${edge} ${py}C${edge + dir * 28} ${py} ${near - dir * 28} ${y} ${near} ${y}" fill="none" stroke="${colour}" stroke-width="${Math.max(2, 5 - d)}"/>`; if (x.kids.length) under += `<path d="M${near + dir * ww} ${y}H${far}" stroke="${colour}" stroke-width="${Math.max(2, 4 - d)}"/>`; b += `<rect x="${left}" y="${y - 16}" width="${ww}" height="32" rx="16" fill="#ffffff" stroke="${colour}" stroke-width="2.5"/>${svgText(left + ww / 2, y + 5, cut(x.s, 34), { at: "middle", size: 14, bold: d === 0 })}`; let at = t; for (const k of x.kids) { put(k, d + 1, far, y, colour, at); at += leaves(k) * G; } };
        ks.forEach((k) => { put(k, 0, side ? X : X + rw, cy, COLOURS[root.kids.indexOf(k) % 8], top); top += leaves(k) * G; }); });
      b += `<rect x="${X}" y="${cy - 24}" width="${rw}" height="48" rx="24" fill="#0e1626"/>${svgText(X + rw / 2, cy + 6, cut(root.s, 34), { at: "middle", size: 17, bold: true, fill: "#ffffff" })}`;
      return out.svg(svg(48 + spans[0] + spans[1] + rw, 48 + tall, under + b), "mind-map", { stats: [["Ideas", n], ["Main branches", root.kids.length], ["Levels", deep(root)]] });
    }],
    "team-tree-chart-maker": ["Org chart", { t: ["Your team, as “name, job”. Put spaces in front of a line to hang it under the one above", TEAM], c: ["Colour", "#2f7fc4"] }, async (o, f) => {
      const { roots, n } = tree(await words(f, o.t)); const W = 190; const H = 110; let b = ""; let lead = 0;
      const put = (x, d, left) => { const cx = left + (leaves(x) * W) / 2; const y = 24 + d * H; if (x.kids.length) lead++; let l = left; const cs = x.kids.map((k) => { const c = put(k, d + 1, l); l += leaves(k) * W; return c; }); if (cs.length) b += `<path d="M${cx} ${y + 62}V${y + 86}M${cs[0]} ${y + 86}H${cs.at(-1)}${cs.map((c) => `M${c} ${y + 86}V${y + H}`).join("")}" fill="none" stroke="#0e1626" stroke-width="2"/>`; const i = x.s.indexOf(","); const [a, j] = i < 0 ? [x.s, ""] : [x.s.slice(0, i), x.s.slice(i + 1).trim()]; b += `<rect x="${cx - 84}" y="${y}" width="168" height="62" rx="12" fill="#ffffff" stroke="${o.c}" stroke-width="3"/>${svgText(cx, y + (j ? 27 : 37), cut(a.trim(), 18), { at: "middle", size: 15, bold: true })}${j ? svgText(cx, y + 47, cut(j, 24), { at: "middle", size: 12 }) : ""}`; return cx; };
      let l = 20; for (const r of roots) { put(r, 0, l); l += leaves(r) * W; } const d = Math.max(...roots.map(deep));
      return out.svg(svg(l + 20, 24 + d * H, b), "org-chart", { stats: [["People", n], ["Levels", d], ["People who lead others", lead]] });
    }],
    "text-to-outline": ["Outline", { t: [HELP, IDEAS], k: ["Style", "dash", [["dash", "Bullets"], ["num", "Numbers, like 1.2"], ["head", "Headings, then bullets"]]] }, async (o, f) => {
      const { roots, n } = tree(await words(f, o.t)); const l = []; const go = (ks, d, p) => ks.forEach((x, i) => { const no = [...p, i + 1]; l.push(o.k === "num" ? `${"    ".repeat(d)}${no.join(".")}${d ? "" : "."} ${x.s}` : o.k === "head" && d < 2 ? `${l.length ? "\n" : ""}${"#".repeat(d + 1)} ${x.s}\n` : `${"  ".repeat(o.k === "head" ? d - 2 : d)}- ${x.s}`); go(x.kids, d + 1, no); }); go(roots, 0, []); return out.text(l.join("\n"), "outline.md", { stats: [["Lines", n], ["Levels", Math.max(...roots.map(deep))]] });
    }],
  }, { ask: "Make a", noFile: "Or open a text file" });
})();
