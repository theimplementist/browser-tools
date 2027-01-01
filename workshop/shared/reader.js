/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
// Works out what is on a PDF page: lines, paragraphs, letter styles and pictures, and where each one sits.
// Places are in points, measured from the top left corner of the page as you see it.
(() => {
  const { canvas, pen, clamp } = Kit; const probe = pen(canvas(1, 1));
  const page = async (doc, n, { fonts = false } = {}) => {
    const p = await doc.getPage(n); const v = p.getViewport({ scale: 1 }); const { items, styles } = await p.getTextContent(); const names = {};
    if (fonts) { try { await p.getOperatorList(); } catch { /* the words still work */ } for (const k of Object.keys(styles)) { try { const f = p.commonObjs.get(k); names[k] = { name: f.name || "", bold: !!f.bold || /bold|black|heavy|semib|demi/i.test(f.name), italic: !!f.italic || /italic|oblique/i.test(f.name) }; } catch { /* not loaded */ } } }
    const bits = [];
    for (const it of items) {
      if (!it.str) continue; const m = pdfjsLib.Util.transform(v.transform, it.transform); const s = Math.hypot(m[2], m[3]) || it.height || 10; const turn = Math.round((Math.atan2(m[1], m[0]) * 180) / Math.PI); const st = styles[it.fontName] || {}; const f = names[it.fontName] || {}; const fam = `${st.fontFamily || ""} ${f.name || ""}`;
      bits.push({ t: it.str, x: m[4], y: m[5], w: it.width, s, turn, font: /mono|courier|consol/i.test(fam) ? "mono" : /sans|arial|helvet/i.test(fam) ? "sans" : /serif|times|roman|georgia|garamond|cambria/i.test(fam) ? "serif" : "sans", bold: !!f.bold, italic: !!f.italic, eol: it.hasEOL, up: st.ascent || 0.75 });
    }
    const flat = bits.filter((b) => Math.abs(b.turn) < 3); const lines = []; let cur = null;
    for (const b of flat) {
      const blank = !b.t.trim(); if (cur && Math.abs(cur.y - b.y) < Math.max(cur.s, b.s) * 0.35 && b.x - cur.end < Math.max(cur.s, b.s) * 1.6 && b.x > cur.end - b.s * 0.8) { if (blank) { if (!/\s$/.test(cur.t)) { cur.map.push(null); cur.t += " "; } continue; } if (b.x - cur.end > b.s * 0.14 && !/\s$/.test(cur.t) && !/^\s/.test(b.t)) { cur.t += " "; cur.map.push(null); } } else { if (blank) continue; cur = { t: "", map: [], bits: [], x: b.x, y: b.y, s: b.s, end: b.x }; lines.push(cur); }
      for (let i = 0; i < b.t.length; i++) cur.map.push([b, i]); cur.t += b.t; cur.bits.push(b); cur.end = Math.max(cur.end, b.x + b.w); cur.s = Math.max(cur.s, b.s);
    }
    for (const l of lines) { const cut = l.t.length - l.t.trimEnd().length; if (cut) { l.t = l.t.trimEnd(); l.map.length = l.t.length; } l.w = l.end - l.x; l.top = l.y - l.s * 0.95; l.h = l.s * 1.22; const lead = [...l.bits].sort((a, b) => b.t.length - a.t.length)[0]; Object.assign(l, { font: lead.font, bold: lead.bold, italic: lead.italic }); }
    lines.sort((a, b) => a.y - b.y || a.x - b.x);
    return { n, w: v.width, h: v.height, lines, turned: bits.filter((b) => Math.abs(b.turn) >= 3 && b.t.trim()) };
  };
  // Lines that belong together. Two columns stay apart because their left edges differ.
  const paras = (p) => {
    const out = [];
    for (const l of p.lines) {
      const at = out.filter((q) => { const m = q.lines[q.lines.length - 1]; const gap = l.y - m.y; return gap > 0 && gap < m.s * 1.95 && Math.abs(l.s - m.s) < m.s * 0.12 && l.bold === m.bold && Math.min(l.end, m.end) - Math.max(l.x, m.x) > 0 && (Math.abs(l.x - q.x) < m.s * 1.6 || Math.abs((l.x + l.end) / 2 - (m.x + m.end) / 2) < m.s) && (q.gap === undefined || Math.abs(gap - q.gap) < m.s * 0.35) && !/^\s*([•●◦▪–-]|\d{1,2}[.)])\s/.test(l.t); }).pop();
      if (at) { const m = at.lines[at.lines.length - 1]; at.gap ??= l.y - m.y; at.lines.push(l); at.x = Math.min(at.x, l.x); at.end = Math.max(at.end, l.end); } else out.push({ lines: [l], x: l.x, end: l.end, s: l.s, font: l.font, bold: l.bold, italic: l.italic });
    }
    for (const q of out) { const a = q.lines[0]; const b = q.lines[q.lines.length - 1]; q.top = a.top; q.w = q.end - q.x; q.h = b.top + b.h - a.top; q.t = q.lines.map((l) => l.t.trim()).join(" ").replace(/(\p{Ll})- (\p{Ll})/gu, "$1$2"); q.mid = q.lines.every((l) => Math.abs((l.x + l.end) / 2 - p.w / 2) < 4) && q.x > p.w * 0.14; }
    return out;
  };
  // Where letters a to b of a line sit, as fractions of the page.
  const span = (p, l, a, b) => {
    let from = Infinity; let to = -Infinity; const by = new Map(); for (const m of l.map.slice(a, b)) if (m) { const g = by.get(m[0]); if (g) g[1] = m[1]; else by.set(m[0], [m[1], m[1]]); }
    for (const [bit, [i, j]] of by) { probe.font = `${bit.bold ? "bold " : ""}100px ${{ mono: "Courier New", serif: "Times New Roman", sans: "Arial" }[bit.font]}`; const full = probe.measureText(bit.t).width || 1; from = Math.min(from, bit.x + (probe.measureText(bit.t.slice(0, i)).width / full) * bit.w); to = Math.max(to, bit.x + (probe.measureText(bit.t.slice(0, j + 1)).width / full) * bit.w); }
    if (to < from) return null; const pad = l.s * 0.25; const x = clamp((from - pad) / p.w, 0, 1); const y = clamp((l.y - l.s * 1.02) / p.h, 0, 1); return { x, y, w: clamp((to + pad) / p.w, 0, 1) - x, h: clamp((l.y + l.s * 0.32) / p.h, 0, 1) - y };
  };
  const OPS = () => pdfjsLib.OPS;
  const toCanvas = (o) => {
    if (!o) return null; const c = canvas(o.width, o.height); const x = pen(c); if (o.bitmap) { x.drawImage(o.bitmap, 0, 0); return c; } if (!o.data) return null; const im = x.createImageData(o.width, o.height); const d = im.data; const s = o.data; const n = o.width * o.height;
    if (s.length >= n * 4) d.set(s.subarray(0, n * 4)); else if (s.length >= n * 3) for (let i = 0; i < n; i++) { d[i * 4] = s[i * 3]; d[i * 4 + 1] = s[i * 3 + 1]; d[i * 4 + 2] = s[i * 3 + 2]; d[i * 4 + 3] = 255; } else { const row = (o.width + 7) >> 3; for (let y = 0; y < o.height; y++) for (let k = 0; k < o.width; k++) { const v = s[y * row + (k >> 3)] & (128 >> (k & 7)) ? 255 : 0; const a = (y * o.width + k) * 4; d[a] = d[a + 1] = d[a + 2] = v; d[a + 3] = 255; } }
    x.putImageData(im, 0, 0); return c;
  };
  // Every picture on a page: { id, x, y, w, h, turned, get() } where get gives a canvas.
  const pictures = async (doc, n) => {
    const p = await doc.getPage(n); const v = p.getViewport({ scale: 1 }); const { fnArray, argsArray } = await p.getOperatorList(); const O = OPS(); const mul = pdfjsLib.Util.transform; let m = v.transform; const pile = []; const out = [];
    const find = (id) => new Promise((ok) => { const from = id.startsWith("g_") ? p.commonObjs : p.objs; const t = setTimeout(() => ok(null), 4000); try { from.get(id, (o) => { clearTimeout(t); ok(o); }); } catch { clearTimeout(t); ok(null); } });
    const put = (get, id, k = m) => { const xs = [k[4], k[4] + k[0], k[4] + k[2], k[4] + k[0] + k[2]]; const ys = [k[5], k[5] + k[1], k[5] + k[3], k[5] + k[1] + k[3]]; const x = Math.min(...xs); const y = Math.min(...ys); out.push({ id, x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, turned: Math.abs(k[1]) > 0.01 || Math.abs(k[2]) > 0.01 || k[0] < 0 || k[3] > 0, get: async () => toCanvas(await get()) }); };
    fnArray.forEach((f, i) => {
      const a = argsArray[i]; if (f === O.save) pile.push(m); else if (f === O.restore) m = pile.pop() || v.transform; else if (f === O.transform) m = mul(m, a); else if (f === O.paintFormXObjectBegin) { pile.push(m); if (a[0]) m = mul(m, a[0]); } else if (f === O.paintFormXObjectEnd) m = pile.pop() || v.transform;
      else if (f === O.paintImageXObject) put(() => find(a[0]), a[0]); else if (f === O.paintInlineImageXObject) put(async () => a[0], `inline-${n}-${i}`); else if (f === O.paintImageXObjectRepeat) { for (let k = 0; k < a[3].length; k += 2) put(() => find(a[0]), a[0], mul(m, [a[1], 0, 0, a[2], a[3][k], a[3][k + 1]])); }
    });
    return out;
  };
  const all = async (doc, job, opts) => { const out = []; for (let n = 1; n <= doc.numPages; n++) { job?.progress?.(n / doc.numPages, `Page ${n} of ${doc.numPages}`); out.push(await page(doc, n, opts)); } return out; };
  const scanned = (list) => list.reduce((a, p) => a + p.lines.reduce((b, l) => b + l.t.length, 0), 0) < list.length * 8;
  Kit.reader = { page, paras, span, pictures, all, scanned };
})();
