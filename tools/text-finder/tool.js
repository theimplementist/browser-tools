/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const FIND = {
    links: (t) => [...t.matchAll(/\b(?:https?:\/\/|www\.)[^\s<>"'“”]+/gi)].map((m) => { let u = m[0].replace(/[.,;:!?]+$/, ""); while (/\)$/.test(u) && (u.match(/\(/g) || []).length < (u.match(/\)/g) || []).length) u = u.slice(0, -1); return u; }),
    emails: (t) => t.match(/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu) || [], tags: (t) => [...t.matchAll(/(?<![\p{L}\p{N}_&/])#[\p{L}\p{N}_]*\p{L}[\p{L}\p{N}_]*/gu)].map((m) => m[0]), people: (t) => [...t.matchAll(/(?<![\p{L}\p{N}_.@/])@[A-Za-z0-9_](?:[A-Za-z0-9_.]*[A-Za-z0-9_])?/gu)].map((m) => m[0]),
    phones: (t) => (t.match(/(?<![\d.])(?:\+|00)?\(?\d[\d\s().-]{5,18}\d(?![\d])/g) || []).map((p) => p.trim()).filter((p) => { const n = p.replace(/\D/g, "").length; return n >= 7 && n <= 15 && !/^\d{4}-\d{2}-\d{2}/.test(p) && !/^\d+\.\d+$/.test(p); }), numbers: (t) => t.match(/(?<![\p{L}\d.])-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|(?<![\p{L}\d.])-?\d+(?:\.\d+)?/gu) || [],
    md: (t) => [...t.matchAll(/(?<!!)\[([^\]]*)\]\(\s*<?([^\s)>]+)>?(?:\s+"[^"]*")?\s*\)/g)].map((m) => `${m[1]}: ${m[2]}`), make: (t) => t.split(/[\n,;]+/).map((s) => (s.match(/[\p{L}\p{N}]+/gu) || []).map((w, i, a) => (a.length > 1 ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join("")).filter(Boolean).map((s) => `#${s}`),
  };
  Workshop.tool("text-finder", {
    input: "Paste anything with useful bits hidden in it", example: "Hi! Otto here (otto@example.com). The mugs are at https://example.com/mugs?size=tiny and there are 1,204 of them.\nCall +44 20 7946 0018 or ask @tinymugs. #mugs #TinyThings\nMore: [the full story](https://example.com/story), or write to help@example.com.",
    options: [{ id: "what", type: "pick", label: "Find", value: "links", of: [["links", "Links"], ["emails", "Emails"], ["phones", "Phone numbers"], ["numbers", "Numbers"], ["tags", "Hashtags"], ["people", "@names"], ["md", "Markdown links"], ["make", "Make hashtags"]] }, { id: "once", type: "toggle", label: "Each one once", value: true }, { id: "sort", type: "toggle", label: "A to Z", value: false }, { id: "sep", type: "pick", label: "Put between them", value: "\n", of: [["\n", "New line"], [", ", "Comma"], [" ", "Space"]] }],
    run(text, o) {
      let l = FIND[o.what](text); const all = l.length; if (o.once) l = [...new Set(l)]; if (o.sort) l.sort((a, b) => a.localeCompare(b, undefined, { numeric: true })); if (!l.length) throw new Error("None of those in here. Try another kind."); const t = l.join(o.sep); const sum = o.what === "numbers" ? l.reduce((a, n) => a + +n.replace(/,/g, ""), 0) : null;
      return { text: t, quiet: true, files: [{ name: "found.txt", blob: new Blob([t], { type: "text/plain" }) }], stats: [["Found", String(all)], ["Different ones", String(new Set(l).size)], ...(sum !== null ? [["Add up to", sum.toLocaleString("en-US", { maximumFractionDigits: 6 })]] : [])], note: o.what === "make" ? "One hashtag for each line or comma." : "" };
    },
  });
})();
