/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, tidy, file, el, canvas, pen, copy } = Kit;
  const TXT = "Tiny mugs hold big ideas"; const clean = (s) => s.replace(/["'\\;{}<>]/g, "").trim();
  const measure = (font, s) => { const x = pen(canvas(1, 1)); x.font = font; return x.measureText(s).width; };
  const same = (family, s) => ["serif", "monospace"].map((f) => measure(`80px "${family}", ${f}`, s)); const PROBE = "mmmWWWiiillQ@#0";
  const here = (f) => { const a = same(f, PROBE); const b = ["serif", "monospace"].map((g) => measure(`80px ${g}`, PROBE)); return a[0] !== b[0] || a[1] !== b[1]; };
  const line = (family, px, s, bold, slant) => { const p = el("p", { style: "margin:.25rem 0 1.25rem;line-height:1.25;overflow-wrap:anywhere" }, s || TXT); p.style.fontFamily = family; p.style.fontSize = `${px}px`; if (bold) p.style.fontWeight = "700"; if (slant) p.style.fontStyle = "italic"; return p; };
  let live = null; let count = 0;
  const open = async (files) => { if (!files?.[0]) return null; const name = `Opened font ${++count}`; const f = new FontFace(name, await files[0].arrayBuffer()); try { await f.load(); } catch { throw new Error("That file isn’t a font this browser can read. Try a TTF, OTF, WOFF or WOFF2 file."); } if (live) document.fonts.delete(live); document.fonts.add(f); live = f; return name; };
  const LETTERS = [["Capitals", "ABCDEFGHIJKLMNOPQRSTUVWXYZ"], ["Small letters", "abcdefghijklmnopqrstuvwxyz"], ["Numbers", "0123456789"], ["Marks", "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~"], ["Accents", "ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝßàáâãäåæçèéêëìíîïñòóôõöøùúûüýÿ"], ["Money", "£€¥¢"]];
  const LOOK = { say: ["Words to try", TXT], bold: ["Bold", false], slant: ["Slanted", false] };
  multi("font-previewer", {
    "font-tester": ["Fonts on this computer", { ...LOOK, fonts: ["Fonts, one a line", "Arial\nGeorgia\nVerdana\nTimes New Roman\nCourier New\nTrebuchet MS\nImpact\nsans-serif\nserif\nmonospace\n"], px: ["Size, px", 32, { min: 8, max: 160 }] }, (o) => {
      const all = [...new Set(o.fonts.split("\n").map(clean).filter(Boolean))].slice(0, 60); if (!all.length) throw new Error("Type at least one font name."); const own = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui)$/i;
      const has = all.filter((f) => own.test(f) || here(f)); const not = all.filter((f) => !has.includes(f)); if (!has.length) throw new Error("None of those fonts are on this computer. Check the spelling, or open a font file.");
      return { node: el("div", {}, has.map((f) => el("div", {}, el("b", {}, f), line(own.test(f) ? f : `"${f}"`, o.px, o.say, o.bold, o.slant)))), copy: has.join("\n"), stats: [["Found here", has.length], ["Not found", not.length]], ...(not.length && { note: `Not on this computer: ${not.join(", ")}.` }) };
    }],
    "font-file-viewer": ["Open a font file", { ...LOOK, px: ["Size, px", 36, { min: 8, max: 160 }] }, async (o, files) => {
      const f = await open(files); if (!f) throw new Error("Choose a font file first. TTF, OTF, WOFF and WOFF2 all work."); const fam = `"${f}"`; let got = 0; let sum = 0; const lost = [];
      for (const [, s] of LETTERS) for (const c of s) { sum++; const [a, b] = same(f, c); if (a === b) got++; else lost.push(c); }
      return { node: el("div", {}, line(fam, o.px, o.say, o.bold, o.slant), LETTERS.map(([k, s]) => el("div", {}, el("b", {}, k), line(fam, 28, [...s].join(" "))))), copy: `${files[0].name}: ${got} of ${sum} letters checked`, stats: [["File", files[0].name], ["Letters it has", `${got} of ${sum}`]], note: `${lost.length ? `Missing: ${lost.join(" ")}. ` : ""}We check common Latin letters only. The font stays on this page and isn’t installed.` };
    }],
    "font-size-comparison": ["Compare sizes", { ...LOOK, font: ["Font", "Georgia"], sizes: ["Sizes in px", "12, 14, 16, 20, 28, 40, 56"] }, async (o, files) => {
      const px = o.sizes.split(/[\s,]+/).filter(Boolean).map(Number); if (!px.length || px.some((n) => !(n >= 4 && n <= 200))) throw new Error("Type sizes from 4 to 200 with commas between them, like: 12, 16, 24"); const f = (await open(files)) || clean(o.font) || "serif"; const fam = /^(serif|sans-serif|monospace|system-ui)$/i.test(f) ? f : `"${f}", serif`; const wide = (n) => measure(`${o.slant ? "italic " : ""}${o.bold ? "700 " : ""}${n}px ${fam}`, o.say || TXT);
      return { node: el("div", {}, px.map((n) => el("div", {}, el("b", {}, `${n}px, ${tidy(wide(n), 0)}px wide on one line`), line(fam, n, o.say, o.bold, o.slant)))), copy: px.map((n) => `${n}px: ${tidy(wide(n), 0)}px wide`).join("\n"), ...(!files?.[0] && !/^(serif|sans-serif|monospace|system-ui)$/i.test(f) && !here(f) && { note: `${f} isn’t on this computer, so you see a stand-in.` }) };
    }],
  }, { ask: "Try", noFile: "Or open a font file" });
})();
