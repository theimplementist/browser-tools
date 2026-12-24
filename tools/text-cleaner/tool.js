/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { random } = Kit;
  const words = (s) => s.replace(/([\p{Ll}\d])(\p{Lu})/gu, "$1 $2").match(/[\p{L}\p{N}]+/gu) || [];
  const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
  const SMALL = /^(a|an|and|as|at|but|by|for|if|in|nor|of|on|or|so|the|to|up|yet|via)$/i;
  const perLine = (fn) => (t) => t.split("\n").map((l) => (l.trim() ? fn(l) : l)).join("\n");
  const CASES = {
    none: (t) => t, lower: (t) => t.toLowerCase(), upper: (t) => t.toUpperCase(), sentence: (t) => t.toLowerCase().replace(/(^|[.!?…]\s+|\n\s*)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\bi\b/g, "I"),
    title: perLine((l) => { const all = l.split(/(\s+)/); const last = all.length - 1; return all.map((w, i) => (/^\s*$/.test(w) ? w : i && i < last && SMALL.test(w.replace(/\W/g, "")) ? w.toLowerCase() : w.toLowerCase().replace(/\p{L}/u, (c) => c.toUpperCase()))).join(""); }),
    camel: perLine((l) => words(l).map((w, i) => (i ? cap(w) : w.toLowerCase())).join("")), pascal: perLine((l) => words(l).map(cap).join("")), snake: perLine((l) => words(l).join("_").toLowerCase()), constant: perLine((l) => words(l).join("_").toUpperCase()), kebab: perLine((l) => words(l).join("-").toLowerCase()), dot: perLine((l) => words(l).join(".").toLowerCase()), path: perLine((l) => words(l).join("/").toLowerCase()),
    slug: perLine((l) => words(l.normalize("NFKD").replace(/\p{M}/gu, "").replace(/['’]/g, "")).join("-").toLowerCase()),
  };
  Workshop.tool("text-cleaner", {
    input: "Paste your text here", example: "  the   Mugs came back\nfrom the  dishwasher\n\n\n  the   Mugs came back\nsmaller than \"before\"  \n<b>nobody</b> knows why -- nobody asks", blank: "Paste something messy on the left.",
    options: [
      { id: "case", type: "select", label: "Letters", value: "none", of: [["none", "Leave them"], ["sentence", "Sentence case"], ["title", "Title Case"], ["lower", "lowercase"], ["upper", "UPPERCASE"], ["slug", "link-slug"], ["camel", "camelCase"], ["pascal", "PascalCase"], ["snake", "snake_case"], ["constant", "CONSTANT_CASE"], ["kebab", "kebab-case"], ["dot", "dot.case"], ["path", "path/case"]] },
      { id: "trim", type: "toggle", label: "Tidy the spaces", value: true }, { id: "empty", type: "toggle", label: "Drop empty lines", value: true }, { id: "dupe", type: "toggle", label: "Drop repeated lines", value: false }, { id: "tags", type: "toggle", label: "Take out HTML tags", value: false },
      { id: "quotes", type: "pick", label: "Quote marks", value: "", of: [["", "Leave"], ["curly", "“Curly”"], ["plain", "\"Plain\""]] },
      { id: "sort", type: "select", label: "Order of lines", value: "", of: [["", "Leave it"], ["az", "A to Z"], ["za", "Z to A"], ["short", "Shortest first"], ["long", "Longest first"], ["num", "By number"], ["back", "Backwards"], ["mix", "Shuffled"]] },
      { id: "join", type: "pick", label: "Line breaks", value: "", of: [["", "Leave"], ["one", "Join into one"], ["para", "Fix broken lines"], ["post", "Keep gaps in a post"]] },
      { id: "num", type: "toggle", label: "Number the lines", value: false },
      { id: "find", type: "text", label: "Find", value: "", half: true }, { id: "put", type: "text", label: "Swap for", value: "", half: true }, { id: "exact", type: "toggle", label: "Match capitals", value: false, show: (o) => !!o.find },
    ],
    run(text, o) {
      let t = text.replace(/\r\n?/g, "\n"); const before = t; let swaps = 0;
      if (o.tags) { t = t.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "").replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr)>/gi, "\n").replace(/<\/?[a-z!][^>]*>/gi, ""); const d = document.createElement("textarea"); d.innerHTML = t.replace(/</g, "&lt;"); t = d.value; }
      if (o.find) t = t.replace(new RegExp(o.find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), o.exact ? "g" : "gi"), () => { swaps++; return o.put; });
      if (o.trim) t = t.split("\n").map((l) => l.replace(/[ \t\u00a0\u2000-\u200b]+/g, " ").trim()).join("\n");
      if (o.join === "one") t = t.replace(/\s*\n\s*/g, " ").trim(); if (o.join === "para") t = t.replace(/([^\n])\n(?!\n)(?!\s*([-*•]|\d+[.)])\s)/g, "$1 ");
      let l = t.split("\n"); if (o.empty && o.join !== "para") l = l.filter((x) => x.trim()); if (o.dupe) { const s = new Set(); l = l.filter((x) => { const k = x.trim().toLowerCase(); if (!k) return true; if (s.has(k)) return false; s.add(k); return true; }); }
      const az = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }).compare; const n = (x) => +(x.match(/-?\d+(\.\d+)?/) || [Infinity])[0]; const by = { az, za: (a, b) => az(b, a), short: (a, b) => a.length - b.length, long: (a, b) => b.length - a.length, num: (a, b) => n(a) - n(b) || 0 }[o.sort]; if (by) l.sort(by); if (o.sort === "back") l.reverse(); if (o.sort === "mix") for (let i = l.length - 1; i > 0; i--) { const k = random(i + 1); [l[i], l[k]] = [l[k], l[i]]; }
      t = CASES[o.case](l.join("\n"));
      if (o.quotes === "plain") t = t.replace(/[“”„«»]/g, '"').replace(/[‘’‚]/g, "'"); if (o.quotes === "curly") t = t.replace(/(^|[\s([{—–-])"/gm, "$1“").replace(/"/g, "”").replace(/(^|[\s([{—–“-])'/gm, "$1‘").replace(/'/g, "’");
      // Some apps squash empty lines in a post. An invisible letter holds them open.
      if (o.join === "post") t = t.replace(/\n{2,}/g, "\n\u2800\n").replace(/([^\n\u2800])\n(?!\u2800)/g, "$1\n"); if (o.num) { const w = String(t.split("\n").length).length; t = t.split("\n").map((x, i) => `${String(i + 1).padStart(w)}. ${x}`).join("\n"); }
      return { text: t, quiet: true, files: [{ name: "clean.txt", blob: new Blob([t], { type: "text/plain" }) }], stats: [["Letters", `${before.length} → ${t.length}`], ["Lines", `${before.split("\n").length} → ${t.split("\n").length}`], ...(o.find ? [["Swapped", String(swaps)]] : [])], note: o.join === "post" && o.empty ? "Switch off “Drop empty lines” to keep gaps in a post." : "" };
    },
  });
})();
