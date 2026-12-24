/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const run2 = (up, low, dig, holes = {}) => (t) => [...t].map((c) => { if (holes[c]) return holes[c]; const p = c.charCodeAt(0); if (c.length > 1) return c; if (up && p >= 65 && p <= 90) return String.fromCodePoint(up + p - 65); if (low && p >= 97 && p <= 122) return String.fromCodePoint(low + p - 97); if (dig && p >= 48 && p <= 57) return String.fromCodePoint(dig + p - 48); return c; }).join("");
  const over = (m) => (t) => [...t].map((c) => (/\s/.test(c) ? c : c + m)).join(""); const map = (from, to) => { const m = Object.fromEntries([...from].map((c, i) => [c, [...to][i]])); return (t) => [...t].map((c) => m[c] || c).join(""); };
  const FLIP = ["abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?!'\"()[]{}<>&_;", "ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz∀ᗺƆᗡƎℲ⅁HIſʞ˥WNOԀΌᴚS⊥∩ΛMX⅄Z0ƖᄅƐㄣϛ9ㄥ86˙'¿¡,„)(][}{><⅋‾؛"]; const SMALL = ["abcdefghijklmnopqrstuvwxyz", "ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ"];
  const STYLES = [
    ["Bold", run2(0x1d5d4, 0x1d5ee, 0x1d7ec)], ["Italic", run2(0x1d608, 0x1d622)], ["Bold italic", run2(0x1d63c, 0x1d656)], ["Bookish bold", run2(0x1d400, 0x1d41a, 0x1d7ce)], ["Bookish italic", run2(0x1d434, 0x1d44e, 0, { h: "ℎ" })],
    ["Handwritten", run2(0x1d49c, 0x1d4b6, 0, { B: "ℬ", E: "ℰ", F: "ℱ", H: "ℋ", I: "ℐ", L: "ℒ", M: "ℳ", R: "ℛ", e: "ℯ", g: "ℊ", o: "ℴ" })], ["Handwritten bold", run2(0x1d4d0, 0x1d4ea)], ["Old English", run2(0x1d504, 0x1d51e, 0, { C: "ℭ", H: "ℌ", I: "ℑ", R: "ℜ", Z: "ℨ" })], ["Outline", run2(0x1d538, 0x1d552, 0x1d7d8, { C: "ℂ", H: "ℍ", N: "ℕ", P: "ℙ", Q: "ℚ", R: "ℝ", Z: "ℤ" })], ["Typewriter", run2(0x1d670, 0x1d68a, 0x1d7f6)],
    ["Bubbles", run2(0x24b6, 0x24d0, 0, { 0: "⓪", 1: "①", 2: "②", 3: "③", 4: "④", 5: "⑤", 6: "⑥", 7: "⑦", 8: "⑧", 9: "⑨" })], ["Dark bubbles", (t) => run2(0x1f150, 0)(t.toUpperCase())], ["Boxes", (t) => run2(0x1f130, 0)(t.toUpperCase())], ["Small capitals", (t) => map(...SMALL)(t)], ["Wide", run2(0xff21, 0xff41, 0xff10)], ["Upside down", (t) => [...map(...FLIP)(t)].reverse().join("")], ["Crossed out", over("\u0336")], ["Underlined", over("\u0332")],
  ];
  const undo = (t) => { const back = map(FLIP[1], FLIP[0]); const flipped = [...t].filter((c) => "ɐɔǝɟƃɥᴉɾʞɯɹʇʌʍʎ".includes(c)).length; if (flipped > 1) t = [...back(t)].reverse().join(""); t = [...t].map((c) => { const p = c.codePointAt(0); for (const s of [0x1f150, 0x1f130]) if (p >= s && p < s + 26) return String.fromCharCode(65 + p - s); return c; }).join(""); return map(SMALL[1], SMALL[0])(t).replace(/[\u0332\u0336\u0335\u0337]/g, "").normalize("NFKC"); };
  Workshop.tool("fancy-text", {
    input: "Type something plain", example: "Otto was here", rows: 4, wide: true,
    run(text) { const plain = undo(text); const rows = STYLES.map(([n, f]) => [n, f(plain)]); if (plain !== text.normalize("NFKC") || plain !== text) rows.unshift(["Back to plain", plain]); return { node: Kit.list(rows), note: "Click one to copy it. Screen readers struggle with these letters, so keep them for a word or two." }; },
  });
})();
