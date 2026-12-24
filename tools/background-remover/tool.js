/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { clamp, rename, canvas, pen, picture, draw, blob, flat } = Kit;
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  Workshop.tool("background-remover", {
    sample: "object",
    compare: true,
    options: [
      { id: "what", type: "pick", label: "What’s behind it", value: "plain", of: [["plain", "A plain colour"], ["green", "A green screen"], ["paper", "Paper, for a signature"]] },
      { id: "reach", type: "range", label: "How much to rub out", min: 1, max: 100, value: 30 },
      { id: "soft", type: "range", label: "Soft edge", min: 0, max: 100, value: 35 },
      { id: "outer", type: "toggle", label: "Only the outside", hint: "Keeps the same colour when it’s inside the object", value: true, show: (o) => o.what === "plain" },
      { id: "ink", type: "colour", label: "Ink colour", value: "#0e1626", show: (o) => o.what === "paper" },
      { id: "trim", type: "toggle", label: "Trim the empty space", value: false },
      { id: "fill", type: "pick", label: "Put behind it", value: "none", of: [["none", "Nothing"], ["colour", "A colour"]] },
      { id: "back", type: "colour", label: "New background", value: "#bfe0ff", show: (o) => o.fill === "colour" },
    ],
    async run(files, o, job) {
      let hard = 0;
      const out = await job.each(files, async (f, _, sub) => {
        const img = await picture(f); let c = draw(img); const { width: w, height: h } = c; const x = pen(c); const d = x.getImageData(0, 0, w, h); const p = d.data; const alpha = new Float32Array(w * h).fill(1);
        const tol = 8 + o.reach * 1.7; const soft = 2 + o.soft * 1.1;
        if (o.what === "green") {
          for (let i = 0, k = 0; i < p.length; i += 4, k++) { const top = Math.max(p[i], p[i + 2]); const g = p[i + 1] - top; alpha[k] = 1 - clamp((g - (62 - o.reach * 0.6)) / soft, 0, 1); if (g > 0) p[i + 1] = top + g * 0.15; }
        } else if (o.what === "paper") {
          // Light changes across a photo of paper, so compare each spot with the paper around it.
          const n = 24; const bw = Math.ceil(w / n); const bh = Math.ceil(h / n); const paper = canvas(n, n); const px = pen(paper); const pd = px.createImageData(n, n); const lum = (i) => 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
          for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = []; for (let y = j * bh; y < Math.min(h, (j + 1) * bh); y += 3) for (let q = i * bw; q < Math.min(w, (i + 1) * bw); q += 3) v.push(lum((y * w + q) * 4)); v.sort((a, b) => a - b); const t = v.length ? v[Math.floor(v.length * 0.85)] : 255; pd.data.set([t, t, t, 255], (j * n + i) * 4); }
          px.putImageData(pd, 0, 0); const big = pen(draw(paper, w, h)).getImageData(0, 0, w, h).data; const ink = [1, 3, 5].map((i) => parseInt(o.ink.slice(i, i + 2), 16)); const from = 6 + (o.reach / 100) * 90;
          for (let i = 0, k = 0; i < p.length; i += 4, k++) { alpha[k] = clamp((big[i] - lum(i) - from) / (10 + soft), 0, 1); p[i] = ink[0]; p[i + 1] = ink[1]; p[i + 2] = ink[2]; }
        } else {
          const edge = []; const st = Math.max(1, Math.floor((w + h) / 400));
          for (let i = 0; i < w; i += st) for (const y of [0, h - 1]) { const k = (y * w + i) * 4; if (p[k + 3] > 200) edge.push([p[k], p[k + 1], p[k + 2]]); }
          for (let y = 0; y < h; y += st) for (const i of [0, w - 1]) { const k = (y * w + i) * 4; if (p[k + 3] > 200) edge.push([p[k], p[k + 1], p[k + 2]]); }
          if (!edge.length) throw new Error(`The edges of ${f.name} are already see-through.`);
          const mid = [0, 1, 2].map((n) => edge.map((e) => e[n]).sort((a, b) => a - b)[edge.length >> 1]);
          if (edge.filter((e) => near(e, mid) > 60).length > edge.length * 0.35) hard++;
          const dist = (k) => Math.hypot(p[k * 4] - mid[0], p[k * 4 + 1] - mid[1], p[k * 4 + 2] - mid[2]); const cut = (k) => { const a = clamp((dist(k) - tol) / soft, 0, 1); alpha[k] = a; if (a > 0 && a < 1) for (let n = 0; n < 3; n++) p[k * 4 + n] = clamp((p[k * 4 + n] - (1 - a) * mid[n]) / a, 0, 255); return a; };
          if (!o.outer) for (let k = 0; k < alpha.length; k++) cut(k);
          else {
            const seen = new Uint8Array(w * h); const todo = new Int32Array(w * h); let n = 0; const add = (k) => { if (!seen[k]) { seen[k] = 1; todo[n++] = k; } };
            for (let i = 0; i < w; i++) { add(i); add((h - 1) * w + i); } for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1); }
            while (n) { const k = todo[--n]; if (cut(k) >= 0.6) continue; const i = k % w; if (i) add(k - 1); if (i < w - 1) add(k + 1); if (k >= w) add(k - w); if (k < w * (h - 1)) add(k + w); }
          }
        }
        sub(0.7);
        let l = w; let t = h; let r = -1; let b = -1;
        for (let k = 0; k < alpha.length; k++) { p[k * 4 + 3] *= alpha[k]; if (p[k * 4 + 3] > 12) { const i = k % w; const y = (k / w) | 0; if (i < l) l = i; if (i > r) r = i; if (y < t) t = y; if (y > b) b = y; } }
        if (r < 0) throw new Error("That rubbed everything out. Lower “How much to rub out” and try again.");
        x.putImageData(d, 0, 0);
        if (o.trim) { const n = canvas(r - l + 1, b - t + 1); pen(n).drawImage(c, -l, -t); c = n; }
        if (o.fill === "colour") c = flat(c, o.back);
        return { name: rename(f, "cut-out", "png"), blob: await blob(c) };
      });
      return { files: out, note: hard ? "The background here has more than one colour, so the result may be patchy. This tool is for plain backgrounds. It doesn’t guess what’s a person and what isn’t." : "" };
    },
  });
})();
