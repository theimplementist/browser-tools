/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { rename, canvas, pen, picture, blob } = Kit;
  const BACKS = [["sky", "Sky"], ["sun", "Sunny"], ["orange", "Orange"], ["ink", "Ink"], ["dusk", "Sunset"], ["sea", "Sea"], ["dots", "Dots"], ["own", "My colour"], ["none", "Clear"]];
  const wall = (x, w, h, o) => {
    if (o.back === "none") return;
    const flatOnes = { sky: "#bfe0ff", sun: "#ffcf33", orange: "#ff6b1a", ink: "#0e1626", own: o.own, dots: "#bfe0ff" };
    if (flatOnes[o.back]) x.fillStyle = flatOnes[o.back];
    else { const g = x.createLinearGradient(0, 0, w, h); (o.back === "dusk" ? ["#ffcf33", "#ff6b1a", "#c8371f"] : ["#d8f3ee", "#5cb8d6", "#14507f"]).forEach((c, i) => g.addColorStop(i / 2, c)); x.fillStyle = g; }
    x.fillRect(0, 0, w, h);
    if (o.back === "dots") { x.fillStyle = "#8fc6f8"; const s = Math.max(w, h) / 28; for (let y = s / 2, r = 0; y < h + s; y += s, r++) for (let i = (r % 2) * (s / 2); i < w + s; i += s) { x.beginPath(); x.arc(i, y, s * 0.16, 0, 7); x.fill(); } }
  };
  Workshop.tool("screenshot-framer", {
    sample: "photo",
    options: [
      { id: "frame", type: "pick", label: "Frame", value: "mac", of: [["mac", "Mac window"], ["win", "Windows"], ["web", "Browser"], ["phone", "Phone"], ["laptop", "Laptop"], ["none", "No frame"]] },
      { id: "title", type: "text", label: "Title or address", value: "otto.example", show: (o) => ["mac", "win", "web"].includes(o.frame) },
      { id: "dark", type: "toggle", label: "Dark frame", value: false, show: (o) => o.frame !== "none" && o.frame !== "laptop" && o.frame !== "phone" },
      { id: "back", type: "pick", label: "Background", value: "sky", of: BACKS },
      { id: "own", type: "colour", label: "My colour", value: "#e8443a", show: (o) => o.back === "own" },
      { id: "pad", type: "range", label: "Space around it", min: 0, max: 30, value: 9, unit: "%" },
      { id: "round", type: "range", label: "Round corners", min: 0, max: 40, value: 14, show: (o) => !["phone", "laptop"].includes(o.frame) },
      { id: "shadow", type: "range", label: "Shadow", min: 0, max: 100, value: 45, unit: "%" },
      { id: "shape", type: "pick", label: "Shape", value: 0, of: [[0, "Fits the picture"], [16 / 9, "16:9"], [1, "Square"], [4 / 5, "4:5"]] },
    ],
    async run([f], o) {
      const img = await picture(f); let iw = img.w; let ih = img.h; const k0 = Math.max(1, 900 / Math.max(iw, ih)); iw *= k0; ih *= k0;
      const u = Math.max(iw, ih) / 1000; const dark = o.dark; const bar = { mac: 44, win: 44, web: 92 }[o.frame] || 0; const face = dark ? "#23272f" : "#f2f4f7"; const text = dark ? "#e8ebf0" : "#3a4250";
      let fw = iw; let fh = ih + bar * u; let ox = 0; let oy = bar * u;
      if (o.frame === "phone") { const b = 26 * u * (iw / ih < 0.8 ? 1 : 1.2); fw = iw + b * 2; fh = ih + b * 2; ox = oy = b; }
      if (o.frame === "laptop") { const b = 22 * u; fw = iw + b * 2 + 200 * u; fh = ih + b * 2 + 54 * u; ox = b + 100 * u; oy = b; }
      const pad = (Math.max(fw, fh) * o.pad) / 100; let w = fw + pad * 2; let h = fh + pad * 2;
      if (o.shape) { if (w / h < o.shape) w = h * o.shape; else h = w / o.shape; }
      const c = canvas(w, h); const x = pen(c); wall(x, c.width, c.height, o);
      x.translate((w - fw) / 2, (h - fh) / 2); const r = o.frame === "phone" ? Math.min(iw, ih) * 0.1 + ox : o.round * u;
      const shade = () => { x.shadowColor = `rgba(8,16,34,${o.shadow / 130})`; x.shadowBlur = 60 * u; x.shadowOffsetY = 24 * u; }; const bare = () => { x.shadowColor = "transparent"; };
      const type = (s, a, b, max, size = 15, align = "center") => { x.fillStyle = text; x.font = `500 ${size * u}px Onest, sans-serif`; x.textAlign = align; x.textBaseline = "middle"; let t = s; while (t.length > 1 && x.measureText(t).width > max) t = `${t.slice(0, -2)}…`; x.fillText(t, a, b); };
      if (o.frame === "laptop") {
        const sw = iw + 44 * u; shade(); x.fillStyle = "#1a1e26"; x.beginPath(); x.roundRect(100 * u, 0, sw, ih + 44 * u, [22 * u, 22 * u, 0, 0]); x.fill();
        x.fillStyle = "#c9d1db"; x.beginPath(); x.roundRect(0, ih + 44 * u, fw, 34 * u, [4 * u, 4 * u, 30 * u, 30 * u]); x.fill(); bare(); x.fillStyle = "#9aa5b3"; x.beginPath(); x.roundRect(fw / 2 - 80 * u, ih + 44 * u, 160 * u, 12 * u, [0, 0, 12 * u, 12 * u]); x.fill(); x.drawImage(img, ox, oy, iw, ih);
      } else if (o.frame === "phone") {
        shade(); x.fillStyle = "#12161e"; x.beginPath(); x.roundRect(0, 0, fw, fh, r); x.fill(); bare(); x.save(); x.beginPath(); x.roundRect(ox, oy, iw, ih, r - ox); x.clip(); x.drawImage(img, ox, oy, iw, ih); x.restore();
        x.fillStyle = "#12161e"; const nw = Math.min(iw, ih) * 0.28; x.beginPath(); x.roundRect(fw / 2 - nw / 2, oy + 14 * u, nw, nw * 0.27, nw); x.fill();
      } else {
        shade(); x.fillStyle = bar ? face : "#fff"; x.beginPath(); x.roundRect(0, 0, fw, fh, r); if (bar || !/png|webp|svg/i.test(f.name)) x.fill(); bare(); x.save(); x.beginPath(); x.roundRect(0, 0, fw, fh, r); x.clip(); x.drawImage(img, ox, oy, iw, ih); x.restore();
        if (o.frame === "mac" || o.frame === "web") ["#ff5f57", "#febc2e", "#28c840"].forEach((q, i) => { x.fillStyle = q; x.beginPath(); x.arc((26 + i * 22) * u, 22 * u, 7 * u, 0, 7); x.fill(); });
        if (o.frame === "mac") type(o.title, fw / 2, 23 * u, fw - 220 * u);
        if (o.frame === "win") { type(o.title, 18 * u, 23 * u, fw - 190 * u, 15, "left"); x.strokeStyle = text; x.lineWidth = 1.6 * u; const y = 22 * u; const s = 6 * u; const a = fw - 118 * u; const b = fw - 72 * u; const q = fw - 26 * u; x.beginPath(); x.moveTo(a - s, y); x.lineTo(a + s, y); x.rect(b - s, y - s, s * 2, s * 2); x.moveTo(q - s, y - s); x.lineTo(q + s, y + s); x.moveTo(q + s, y - s); x.lineTo(q - s, y + s); x.stroke(); }
        if (o.frame === "web") { x.fillStyle = dark ? "#343a45" : "#fff"; x.beginPath(); x.roundRect(92 * u, 8 * u, 210 * u, 40 * u, [12 * u, 12 * u, 0, 0]); x.fill(); x.fillRect(0, 44 * u, fw, 48 * u); type(o.title, 110 * u, 27 * u, 170 * u, 14, "left"); x.fillStyle = dark ? "#23272f" : "#edf0f4"; x.beginPath(); x.roundRect(24 * u, 51 * u, fw - 48 * u, 33 * u, 17 * u); x.fill(); type(o.title, 46 * u, 69 * u, fw - 100 * u, 15, "left"); }
      }
      return { files: [{ name: rename(f, "framed", "png"), blob: await blob(c) }], stats: [["Size", `${c.width} × ${c.height}`]] };
    },
  });
})();
