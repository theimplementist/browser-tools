/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, rename, canvas, pen, picture, draw, blob, flat } = Kit;
  const SETS = { classic: "@%#*+=-:. ", long: "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ", blocks: "█▓▒░ ", simple: "#. ", binary: "01 " };
  Workshop.tool("text-art", {
    sample: "object",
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
  });
})();
