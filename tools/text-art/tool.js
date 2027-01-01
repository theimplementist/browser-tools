/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, rename, canvas, pen, picture, draw, blob, flat } = Kit;
  const SETS = { classic: "@%#*+=-:. ", long: "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ", blocks: "█▓▒░ ", simple: "#. ", binary: "01 " };

  /* ---------- More jobs. Each one is: name, boxes to fill in, and how to do it. ---------- */
  const LINES = { thin: "┌─┐│└┘├┤┬┴┼", thick: "┏━┓┃┗┛┣┫┳┻╋", double: "╔═╗║╚╝╠╣╦╩╬", round: "╭─╮│╰╯├┤┬┴┼", plain: "+-+|+++++++", star: "***********", hash: "###########" }; const BOXES = [["thin", "Thin lines"], ["round", "Round corners"], ["thick", "Thick lines"], ["double", "Double lines"], ["plain", "+ - and |"], ["star", "Stars"], ["hash", "Hashes"]];
  const cells = (s) => [...s].reduce((a, c) => a + (/\p{M}|\u200d|\ufe0f/u.test(c) ? 0 : /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60]|\p{Emoji_Presentation}/u.test(c) ? 2 : 1), 0); const FIXED = "Paste it in a fixed-width font, like Courier, or the lines won’t meet.";
  const fill = (s, n, way) => { const g = Math.max(0, n - cells(s)); return way === "right" ? " ".repeat(g) + s : way === "center" ? " ".repeat(g >> 1) + s + " ".repeat(g - (g >> 1)) : s + " ".repeat(g); };
  const say = (text, name) => Kit.out.text(text, name, { mono: true, note: FIXED });
  const MORE = {
    "ascii-lettering": ["Big letters from words", { t: ["Your words", "OTTO"], font: ["Letters", "loud", [["loud", "Loud"], ["round", "Round"], ["book", "Bookish"], ["type", "Typewriter"]]], h: ["Lines tall", 10, { min: 4, max: 40, step: 1 }], ink: ["Made of", "█", [["█", "█ Blocks"], ["half", "▀▄ Half blocks, sharper"], ["#", "# Hashes"], ["*", "* Stars"], ["@", "@ At signs"], ["self", "The letters themselves"]]] }, async (o) => {
      const t = o.t.trim().slice(0, 60); if (!t) throw new Error("Type a word or two first."); const f = { loud: 'Impact, "Arial Black", "Arial Narrow", sans-serif', round: "Gabarito, sans-serif", book: 'Georgia, "Times New Roman", serif', type: '"Courier New", Courier, monospace' }[o.font]; await document.fonts.load("800 40px Gabarito").catch(() => {}); const half = o.ink === "half"; const h = Math.floor(o.h) * (half ? 2 : 1); const wide = half ? 1 : 2;
      // Draw it big, then look at each small box and ask how much of it is inked.
      const z = 16; const probe = pen(canvas(1, 1)); probe.font = `800 200px ${f}`; const all = probe.measureText(t); const up = all.actualBoundingBoxAscent; const tall = up + all.actualBoundingBoxDescent || 200; const px = (200 * h * z) / tall; const rows = [];
      let made = ""; const spots = [...t].map((c) => { const x = (probe.measureText(made).width * px) / 200; made += c; return [x, c]; }); const cols = Math.ceil(((all.width * px) / 200) * wide / z) + 1; const c = canvas(Math.max(1, Math.min(16000, Math.ceil((cols * z) / wide))), h * z); const x = pen(c); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#000"; x.font = `800 ${px}px ${f}`; x.fillText(t, 0, (up * px) / 200); const d = x.getImageData(0, 0, c.width, c.height).data;
      const dark = (a, b) => { let s = 0; let n = 0; const w = z / wide; for (let j = 1; j < z; j += 3) for (let i = 0.5; i < w; i += 2) { s += d[((b * z + j) * c.width + Math.min(c.width - 1, Math.floor(a * w + i))) * 4] < 128 ? 1 : 0; n++; } return s / n > 0.45; };
      for (let b = 0; b < h; b += half ? 2 : 1) { let s = ""; for (let a = 0; a < cols; a++) { const on = dark(a, b); if (half) { const low = dark(a, b + 1); s += on ? (low ? "█" : "▀") : low ? "▄" : " "; } else s += on ? (o.ink === "self" ? spots.filter((q) => q[0] <= ((a + 0.5) * z) / wide).pop()?.[1] || "#" : o.ink) : " "; } rows.push(s.trimEnd()); } while (rows.length && !rows[rows.length - 1]) rows.pop();
      if (!rows.some(Boolean)) throw new Error("Those can’t be drawn as letters. Try letters or numbers."); const w = Math.max(...rows.map((r) => r.length)); return { ...say(rows.join("\n"), "letters.txt"), stats: [["Size", `${w} letters across, ${rows.length} lines`]] };
    }],
    "text-box-border": ["Draw a box round text", { t: ["Your text", "Please do not feed\nthe mugs"], by: ["Lines", "round", BOXES], way: ["Line up", "center", [["left", "Left"], ["center", "Middle"], ["right", "Right"]]], pad: ["Space inside", 2, { min: 0, max: 20, step: 1 }] }, (o) => {
      const l = o.t.replace(/\r/g, "").replace(/\t/g, "    ").split("\n"); if (!o.t.trim()) throw new Error("Type something to put in the box."); const [a, h, b, v, c, d] = LINES[o.by]; const p = Math.floor(o.pad); const w = Math.max(...l.map(cells)); const gap = " ".repeat(p); const empty = Array.from({ length: Math.floor(p / 2) }, () => v + " ".repeat(w + p * 2) + v); return say([a + h.repeat(w + p * 2) + b, ...empty, ...l.map((x) => v + gap + fill(x, w, o.way) + gap + v), ...empty, c + h.repeat(w + p * 2) + d].join("\n"), "box.txt");
    }],
    "ascii-table-maker": ["Text table from a list", { t: ["Your table, with commas or pasted from a spreadsheet", "Mug,Size,Price\nEspresso,60 ml,4.50\nThimble,20 ml,3.00"], by: ["Lines", "thin", BOXES], head: ["First row is headings", true], all: ["Line between every row", false], num: ["Numbers on the right", true] }, (o) => {
      const rows = Kit.table.read(o.t, Kit.table.guess(o.t)).filter((r) => r.some((c) => c.trim())).map((r) => r.map((c) => c.trim().replace(/\s*\n\s*/g, " "))); if (!rows.length) throw new Error("Type a table first, with one row on each line."); const n = Math.max(...rows.map((r) => r.length)); const w = Array.from({ length: n }, (_, i) => Math.max(1, ...rows.map((r) => cells(r[i] || "")))); const right = w.map((_, i) => o.num && rows.slice(o.head ? 1 : 0).some((r) => r[i]) && rows.slice(o.head ? 1 : 0).every((r) => !r[i] || /^[-+$£€]?[\d,]+(\.\d+)?%?$/.test(r[i])));
      const [a, h, b, v, c, d, l, r, t, u, x] = LINES[o.by]; const rule = (p, q, z) => p + w.map((k) => h.repeat(k + 2)).join(q) + z; const line = (row) => v + w.map((k, i) => ` ${fill(row[i] || "", k, right[i] ? "right" : "left")} `).join(v) + v; const out = [rule(a, t, b)]; rows.forEach((row, i) => { if (i && (o.all || (o.head && i === 1))) out.push(rule(l, x, r)); out.push(line(row)); }); out.push(rule(c, u, d)); return say(out.join("\n"), "table.txt");
    }],
  };
  Kit.more("text-art", {
    sample: "object", typed: ["ascii-lettering", "text-box-border", "ascii-table-maker"], typedLine: "Make big letters from words instead",
    options: [
      { id: "cols", type: "range", label: "Letters across", min: 20, max: 240, value: 100 },
      { id: "set", type: "pick", label: "Letters", value: "classic", of: [["classic", "Classic"], ["long", "Detailed"], ["blocks", "Blocks"], ["simple", "Two only"], ["binary", "0 and 1"]] },
      { id: "flip", type: "toggle", label: "For a dark background", value: false },
      { id: "colour", type: "toggle", label: "Coloured picture", value: false },
    ],
    async run([f], o) {
      const img = await picture(f); const cols = o.cols; const rows = Math.max(1, Math.round((cols * img.h) / img.w / 2)); let t = flat(draw(img, Math.min(img.w, 1600), (Math.min(img.w, 1600) * img.h) / img.w), o.flip ? "#000" : "#fff"); while (t.width > cols * 2 && t.height > rows * 2) t = draw(t, t.width / 2, t.height / 2); t = draw(t, cols, rows);
      const d = pen(t).getImageData(0, 0, cols, rows).data; const l = []; for (let i = 0; i < d.length; i += 4) l.push(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]); const lo = Math.min(...l); const hi = Math.max(...l, lo + 1); const set = SETS[o.set]; const lines = [];
      for (let y = 0; y < rows; y++) { let s = ""; for (let x = 0; x < cols; x++) { let v = (l[y * cols + x] - lo) / (hi - lo); if (o.flip) v = 1 - v; s += set[Math.min(set.length - 1, Math.floor(v * set.length))]; } lines.push(s.trimEnd()); }
      const text = lines.join("\n"); const cw = 9; const ch = 18; const c = canvas(cols * cw + 40, rows * ch + 40); const x = pen(c); x.fillStyle = o.flip ? "#0e1626" : "#fff"; x.fillRect(0, 0, c.width, c.height); x.font = "15px Consolas, Menlo, monospace"; x.textBaseline = "top";
      lines.forEach((s, y) => [...s].forEach((q, i) => { if (q === " ") return; const k = (y * cols + i) * 4; x.fillStyle = o.colour ? `rgb(${d[k]},${d[k + 1]},${d[k + 2]})` : o.flip ? "#fdfeff" : "#0e1626"; x.fillText(q, 20 + i * cw, 20 + y * ch); }));
      const pic = await blob(c); const view = el("div", { class: "one pop" }, el("img", { src: URL.createObjectURL(pic), alt: "Your picture, typed out" }));
      return { node: view, copy: text, quiet: true, files: [{ name: rename(f, "typed", "png"), blob: pic }, { name: rename(f, "typed", "txt"), blob: new Blob([text], { type: "text/plain" }) }], stats: [["Letters", text.replace(/\s/g, "").length.toLocaleString("en-US")]], note: "Paste it in a fixed-width font, like Courier, or the letters won’t line up." };
    },
  }, MORE, { main: "A picture into letters" });
})();
