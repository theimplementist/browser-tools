/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, clamp, base, ext, many } = Kit;
  const az = new Intl.Collator(undefined, { numeric: true }).compare; const day = (t) => { const d = new Date(t); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  Workshop.tool("file-renamer", {
    sample: ["photo", "photo2", "photo3"],
    options: [
      { id: "name", type: "text", label: "New name", value: "", hint: "Empty keeps the old one" }, { id: "find", type: "text", label: "Find", value: "", half: true }, { id: "put", type: "text", label: "Swap for", value: "", half: true }, { id: "pre", type: "text", label: "Put in front", value: "", half: true }, { id: "post", type: "text", label: "Put at the end", value: "", half: true },
      { id: "num", type: "toggle", label: "Number them", value: true }, { id: "from", type: "number", label: "Start at", min: 0, step: 1, value: 1, half: true, show: (o) => o.num }, { id: "dig", type: "number", label: "Digits", min: 1, max: 8, step: 1, value: 3, half: true, show: (o) => o.num }, { id: "date", type: "toggle", label: "Add the date it was changed", value: false },
      { id: "gap", type: "pick", label: "Spaces", value: "", of: [["", "Leave"], ["-", "Dashes"], ["_", "Underscores"]] }, { id: "case", type: "pick", label: "Letters", value: "", of: [["", "Leave"], ["low", "small"], ["up", "BIG"]] }, { id: "sort", type: "pick", label: "Count in order of", value: "name", of: [["name", "Name"], ["date", "Date"], ["size", "Size"], ["", "As added"]], show: (o) => o.num },
    ],
    run(files, o) {
      const list = [...files]; if (o.sort) list.sort({ name: (a, b) => az(a.name, b.name), date: (a, b) => a.lastModified - b.lastModified, size: (a, b) => a.size - b.size }[o.sort]); const used = new Set(); let clash = 0; const dig = clamp(Math.round(o.dig || 1), 1, 8);
      const out = list.map((f, i) => { let n = o.name.trim() || base(f.name); if (o.find) n = n.split(o.find).join(o.put); n = `${o.pre}${n}${o.post}`; if (o.date) n = `${day(f.lastModified)} ${n}`; if (o.num) n += `-${String(Math.round(o.from || 0) + i).padStart(dig, "0")}`; if (o.gap) n = n.trim().replace(/\s+/g, o.gap); if (o.case) n = o.case === "low" ? n.toLowerCase() : n.toUpperCase(); n = n.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-").replace(/^[\s.]+|[\s.]+$/g, "").slice(0, 180) || "file"; if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(n)) n = `${n}_`; const e = ext(f.name) ? `.${ext(f.name)}` : ""; let full = n + e; for (let k = 2; used.has(full.toLowerCase()); k++) { full = `${n} (${k})${e}`; if (k === 2) clash++; } used.add(full.toLowerCase()); return { name: full, blob: f }; });
      return { files: out, quiet: true, stats: [["Files", String(out.length)]], node: el("ol", { class: "renames" }, out.slice(0, 300).map((f, i) => el("li", {}, el("s", {}, list[i].name), el("b", {}, f.name)))), note: `${clash ? `${many(clash, "name")} came up twice, so a number was added. ` : ""}You get copies with the new names${out.length > 1 ? ", in one ZIP" : ""}. A web page can’t rename the originals.` };
    },
  });
})();
