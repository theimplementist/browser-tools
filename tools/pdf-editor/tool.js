/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, rename, many, pdf, savePdf, pdfView, pageShot, pager, typist, ink, need, pen } = Kit;

  /* ---- Taking words out of a page. A PDF page is a list of drawing orders. This reads them and drops the letters you changed. ---- */
  const orders = (s) => {
    const out = []; let i = 0; let args = []; const white = /[\0\t\n\f\r ]/; const edge = /[\0\t\n\f\r ()<>[\]{}/%]/;
    const word = () => { const a = i; while (i < s.length && !edge.test(s[i])) i++; return s.slice(a, i); };
    const text = () => { let d = 1; let t = ""; i++; while (i < s.length && d) { const c = s[i++]; if (c === "\\") { const n = s[i++]; const o = { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f" }[n]; if (o) t += o; else if (/[0-7]/.test(n)) { let q = n; while (q.length < 3 && /[0-7]/.test(s[i])) q += s[i++]; t += String.fromCharCode(parseInt(q, 8) & 255); } else if (n === "\r") { if (s[i] === "\n") i++; } else if (n !== "\n") t += n; } else { if (c === "(") d++; if (c === ")") d--; if (d) t += c; } } return { k: "s", v: t }; };
    const hex = () => { const e = s.indexOf(">", i); let h = s.slice(i + 1, e).replace(/[^0-9a-f]/gi, ""); if (h.length % 2) h += "0"; i = e + 1; return { k: "s", v: (h.match(/../g) || []).map((x) => String.fromCharCode(parseInt(x, 16))).join("") }; };
    const thing = () => {
      while (i < s.length) { if (white.test(s[i])) i++; else if (s[i] === "%") { while (i < s.length && !/[\r\n]/.test(s[i])) i++; } else break; } if (i >= s.length) return null; const c = s[i]; const from = i;
      if (c === "(") return { ...text(), from }; if (c === "<" && s[i + 1] === "<") { i += 2; const v = []; let q; while ((q = thing()) && q.k !== ">>") v.push(q); return { k: "d", v, from }; } if (c === "<") return { ...hex(), from }; if (c === ">" && s[i + 1] === ">") { i += 2; return { k: ">>", from }; } if (c === "[") { i++; const v = []; let q; while ((q = thing()) && q.k !== "]") v.push(q); return { k: "a", v, from }; } if (c === "]") { i++; return { k: "]", from }; } if (c === "/") { i++; return { k: "n", v: word().replace(/#([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))), from }; }
      const w = word(); if (!w) { i++; return { k: "?", from }; } return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(w) || /^[+-]*[\d.]+$/.test(w) ? { k: "#", v: parseFloat(w.replace(/^[+-]*(?=[+-])/, "")) || 0, from } : { k: "o", v: w, from };
    };
    for (let q = thing(); q; q = thing()) {
      if (q.k !== "o" || /^(true|false|null)$/.test(q.v)) { args.push(q); continue; } if (q.v === "BI") { while ((q = thing()) && !(q.k === "o" && q.v === "ID")); i++; const e = /[\s]EI(?=[\s]|$)/g; e.lastIndex = i; let m; while ((m = e.exec(s))) { if (!/[^\x09\x0a\x0d\x20-\x7e]/.test(s.slice(m.index + 3, m.index + 13))) break; } i = m ? m.index + 3 : s.length; args = []; continue; }
      out.push({ op: q.v, args, from: args.length ? args[0].from : q.from, to: i }); args = [];
    }
    return out;
  };
  const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
  const bin = (u) => { let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return s; };
  // spots: [{ x, end, y, s }] as you see the page. Returns how many letters each spot lost.
  const strike = (d, page, spots, view, std) => {
    const { PDFName: N, PDFDict, PDFArray, PDFStream, PDFRawStream, PDFNumber } = PDFLib; const ctx = d.context; const num = (v) => (v instanceof PDFNumber ? v.asNumber() : 0); const open = (s) => bin(s instanceof PDFRawStream ? PDFLib.decodePDFRawStream(s).decode() : s.getUnencodedContents?.() || s.getContents()); const fonts = new Map(); const lost = spots.map(() => 0);
    const fontOf = (res, name) => {
      const f = res?.lookup(N.of("Font"))?.lookup?.(N.of(name)); if (!(f instanceof PDFDict)) return { bytes: 1, w: () => 500 }; if (fonts.has(f)) return fonts.get(f); let r; const kind = f.lookup(N.of("Subtype"))?.decodeText();
      if (kind === "Type0") { const c = f.lookup(N.of("DescendantFonts"))?.lookup(0); const dw = c?.lookup(N.of("DW")); const def = dw ? num(dw) : 1000; const map = new Map(); const W = c?.lookup(N.of("W")); if (W instanceof PDFArray) for (let i = 0; i < W.size();) { const a = num(W.lookup(i)); const b = W.lookup(i + 1); if (b instanceof PDFArray) { for (let k = 0; k < b.size(); k++) map.set(a + k, num(b.lookup(k))); i += 2; } else { const v = num(W.lookup(i + 2)); for (let k = a; k <= num(b); k++) map.set(k, v); i += 3; } } r = { bytes: 2, w: (c2) => map.get(c2) ?? def }; }
      else { const first = num(f.lookup(N.of("FirstChar"))); const W = f.lookup(N.of("Widths")); const miss = num(f.lookup(N.of("FontDescriptor"))?.lookup?.(N.of("MissingWidth"))); const k = kind === "Type3" ? Math.abs(num(f.lookup(N.of("FontMatrix"))?.lookup(0))) * 1000 || 1 : 1; const name2 = f.lookup(N.of("BaseFont"))?.decodeText() || ""; const s = std(name2); r = { bytes: 1, w: (c) => (W instanceof PDFArray && c >= first && c - first < W.size() ? num(W.lookup(c - first)) * k : W ? miss : s(c)) }; }
      fonts.set(f, r); return r;
    };
    const work = (s, res, ctm0) => {
      let g = { m: ctm0, f: null, z: 1, tc: 0, tw: 0, th: 1, tl: 0, rise: 0 }; const pile = []; let tm = [1, 0, 0, 1, 0, 0]; let tlm = tm; const cuts = []; const forms = {};
      const show = (list, before) => {
        const parts = []; let hit = false; let keep = ""; let gap = 0; const flush = () => { if (keep) parts.push(`<${[...keep].map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("")}>`); keep = ""; if (gap) parts.push(gap.toFixed(3)); gap = 0; }; const z = g.z || 1; const f = g.f || { bytes: 1, w: () => 500 };
        for (const q of list) {
          if (q.k === "#") { flush(); gap = q.v; flush(); tm = mul([1, 0, 0, 1, (-q.v / 1000) * z * g.th, 0], tm); continue; } if (q.k !== "s") continue;
          for (let i = 0; i < q.v.length; i += f.bytes) {
            const raw = q.v.slice(i, i + f.bytes); const code = f.bytes === 2 ? (raw.charCodeAt(0) << 8) | (raw.charCodeAt(1) || 0) : raw.charCodeAt(0); const step = (f.w(code) / 1000) * z + g.tc + (f.bytes === 1 && code === 32 ? g.tw : 0); const m = mul(mul([1, 0, 0, 1, 0, g.rise], tm), g.m); const half = (f.w(code) / 2000) * z * g.th; const X = m[0] * half + m[4]; const Y = m[1] * half + m[5]; const vx = view[0] * X + view[2] * Y + view[4]; const vy = view[1] * X + view[3] * Y + view[5];
            const at = spots.findIndex((p) => Math.abs(vy - p.y) < p.s * 0.3 && vx > p.x - p.s * 0.12 && vx < p.end + p.s * 0.12); if (at >= 0) { if (keep) flush(); hit = true; lost[at]++; gap -= (step / z) * 1000; } else { if (gap) flush(); keep += raw; } tm = mul([1, 0, 0, 1, step * g.th, 0], tm);
          }
        }
        flush(); return hit ? `${before} [${parts.join(" ")}] TJ` : null;
      };
      for (const q of orders(s)) {
        const a = q.args; const n = a.map((x) => x.v); let swap = null; const next = (x, y) => { tlm = mul([1, 0, 0, 1, x, y], tlm); tm = tlm; };
        switch (q.op) {
          case "q": pile.push({ ...g }); break; case "Q": g = pile.pop() || g; break; case "cm": g.m = mul(n, g.m); break; case "BT": tm = tlm = [1, 0, 0, 1, 0, 0]; break; case "Tf": g.f = fontOf(res, n[0]); g.z = n[1]; break; case "Tc": g.tc = n[0]; break; case "Tw": g.tw = n[0]; break; case "Tz": g.th = n[0] / 100; break; case "TL": g.tl = n[0]; break; case "Ts": g.rise = n[0]; break; case "Td": next(n[0], n[1]); break; case "TD": g.tl = -n[1]; next(n[0], n[1]); break; case "Tm": tm = tlm = n; break; case "T*": next(0, -g.tl); break;
          case "gs": { const e = res?.lookup(N.of("ExtGState"))?.lookup?.(N.of(n[0]))?.lookup?.(N.of("Font")); if (e instanceof PDFArray) g.z = num(e.lookup(1)); break; }
          case "Tj": swap = show(a, ""); break; case "TJ": swap = show(a[0]?.v || [], ""); break; case "'": next(0, -g.tl); swap = show(a, "T*"); break; case "\"": g.tw = n[0]; g.tc = n[1]; next(0, -g.tl); swap = show(a.slice(2), `${n[0]} Tw ${n[1]} Tc T*`); break;
          case "Do": { const x = res?.lookup(N.of("XObject"))?.lookup?.(N.of(n[0])); if (!(x instanceof PDFStream) || x.dict.lookup(N.of("Subtype")) !== N.of("Form") || forms[n[0]]) break; const mx = x.dict.lookup(N.of("Matrix")); const r = work(open(x), x.dict.lookup(N.of("Resources")) || res, mul(mx ? mx.asArray().map((v) => num(ctx.lookup(v))) : [1, 0, 0, 1, 0, 0], g.m)); if (r) forms[n[0]] = { x, ...r }; break; }
        }
        if (swap) cuts.push([q.from, q.to, swap]);
      }
      if (!cuts.length && !Object.keys(forms).length) return null; let out = s; for (const [a, b, t] of cuts.reverse()) out = out.slice(0, a) + t + out.slice(b); let own = res;
      if (Object.keys(forms).length) { own = res.clone(ctx); const xs = own.lookup(N.of("XObject")).clone(ctx); for (const [k, v] of Object.entries(forms)) { const dict = v.x.dict.clone(ctx); for (const q of ["Filter", "DecodeParms", "Length"]) dict.delete(N.of(q)); const st = ctx.flateStream(Uint8Array.from(v.text, (c) => c.charCodeAt(0))); for (const [kk, vv] of dict.entries()) if (!st.dict.has(kk)) st.dict.set(kk, vv); if (v.res) st.dict.set(N.of("Resources"), v.res); xs.set(N.of(k), ctx.register(st)); } own.set(N.of("XObject"), xs); }
      return { text: out, res: own };
    };
    const c = page.node.Contents(); if (!c) return lost; const all = c instanceof PDFArray ? c.asArray().map((r) => open(ctx.lookup(r))).join("\n") : open(c); const r = work(all, page.node.Resources(), [1, 0, 0, 1, 0, 0]); if (r) { page.node.set(N.of("Contents"), ctx.register(ctx.flateStream(Uint8Array.from(r.text, (q) => q.charCodeAt(0))))); page.node.set(N.of("Resources"), r.res); } return lost;
  };

  // The ink and paper colours around some words, read off the page.
  const hues = (c, p, q) => {
    const k = c.width / p.w; const x = Math.max(0, Math.floor(q.x * k)); const y = Math.max(0, Math.floor(q.top * k)); const w = Math.max(1, Math.min(c.width - x, Math.ceil(q.w * k))); const h = Math.max(1, Math.min(c.height - y, Math.ceil(q.h * k))); const d = pen(c).getImageData(x, y, w, h).data; const n = {}; for (let i = 0; i < d.length; i += 4) { const id = `${d[i] >> 3},${d[i + 1] >> 3},${d[i + 2] >> 3}`; (n[id] ||= [0, 0, 0, 0]); n[id][0]++; n[id][1] += d[i]; n[id][2] += d[i + 1]; n[id][3] += d[i + 2]; }
    const list = Object.values(n).map(([m, r, g, b]) => ({ m, c: [r / m, g / m, b / m] })).sort((a, b) => b.m - a.m); const paper = list[0].c; const far = (a) => Math.hypot(...a.map((v, i) => v - paper[i])); const least = Math.max(3, w * h * 0.004); const top = list.filter((l) => l.m >= least); const ink2 = (top.length > 1 ? top : list).slice().sort((a, b) => far(b.c) - far(a.c))[0].c; const hex = (a) => `#${a.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`; return { ink: far(ink2) < 30 ? "#0e1626" : hex(ink2), paper: hex(paper) };
  };
  const FACE = { sans: "Arial, sans-serif", serif: "'Times New Roman', serif", mono: "'Courier New', monospace" };
  Workshop.tool("pdf-editor", {
    sample: "pdf",
    options: [{ id: "by", type: "pick", label: "Change", value: "line", of: [["line", "One line"], ["para", "A whole paragraph"]] }, { id: "find", type: "text", label: "Find", value: "", half: true, keep: false }, { id: "swap", type: "text", label: "Change to", value: "", half: true, keep: false }],
    async stage(host, [f], o, api) {
      await need("reader"); const doc = await pdfView(f); const marks = {}; const seen = {}; let shot = null; let turn = 0; let pick = null; const view = el("div", { class: "ed-page" }); const tools = el("div", { class: "edit ed-tools" }); const info = el("p", { class: "note", role: "status" }, "Press any words on the page to change them.");
      const read = async (n) => (seen[n] ||= await Kit.reader.page(doc, n, { fonts: true })); const lines = (q) => q.lines || [q]; const hits = (a, b) => lines(a).some((l) => lines(b).includes(l));
      const tell = () => { const n = Object.values(marks).flat().length; info.textContent = n ? `${many(n, "change")} on ${many(Object.values(marks).filter((m) => m.length).length, "page")}.` : "Press any words on the page to change them."; api.changed(); };
      const fresh = (n, q, extra = {}) => { const m = { n, item: q, text: q.lines ? q.lines.map((l) => l.t).join(" ") : q.t, size: +(q.s || 12).toFixed(1), font: q.font, bold: q.bold, italic: q.italic, ...extra }; m.was = m.text; m.first = m.ink; return m; };
      const overlay = (n) => {
        const p = seen[n]; view.querySelectorAll(".ed-line").forEach((e) => e.remove()); const list = marks[n] || []; const items = [...list.map((m) => m.item), ...(o.by === "para" ? Kit.reader.paras(p) : p.lines).filter((q) => !list.some((m) => hits(m.item, q)))];
        for (const q of items) {
          const m = list.find((x) => x.item === q); const b = el("button", { type: "button", class: `ed-line${m ? " is-new" : ""}${m && m === pick ? " is-on" : ""}`, "aria-label": m ? `Changed to: ${m.text || "nothing"}` : `Change: ${q.t.slice(0, 80)}`, style: `left:${(q.x / p.w) * 100}%;top:${(q.top / p.h) * 100}%;min-width:${(q.w / p.w) * 100}%;min-height:${(q.h / p.h) * 100}%` });
          if (m) { b.style.background = m.paper; b.append(el("span", { style: `font:${m.italic ? "italic " : ""}${m.bold ? 700 : 400} ${(m.size / p.w) * 100}cqw/${q.lines ? (q.gap || q.s * 1.25) / m.size : 1.2} ${FACE[m.font]};color:${m.ink};${q.lines?.length > 1 ? `width:${((q.w * 1.02) / p.w) * 100}cqw;white-space:pre-wrap` : "white-space:pre"}` }, m.text)); }
          b.addEventListener("click", () => { let mark = m; if (!mark) { mark = fresh(n, q, hues(shot, p, q)); (marks[n] ||= []).push(mark); } pick = mark; overlay(n); panel(n); }); view.append(b);
        }
      };
      const panel = (n) => {
        if (!pick) { tools.replaceChildren(); return; } const m = pick; const a = el("textarea", { class: "text-in is-short", rows: m.item.lines?.length > 1 ? "4" : "2", "aria-label": "New words", spellcheck: "true" }); a.value = m.text; const after = () => { overlay(n); tell(); }; a.addEventListener("input", () => { m.text = a.value; after(); }); const b = (t, fn) => el("button", { class: "btn btn-quiet", type: "button", onclick: fn }, t);
        tools.replaceChildren(a, api.form([{ id: "font", type: "pick", label: "Letters", of: [["sans", "Clean"], ["serif", "Bookish"], ["mono", "Typewriter"]] }, { id: "size", type: "number", label: "Size", min: 2, max: 300, unit: "pt", half: true }, { id: "ink", type: "colour", label: "Colour", half: true }, { id: "bold", type: "toggle", label: "Bold", half: true }, { id: "italic", type: "toggle", label: "Slanted", half: true }], m, after), el("div", { class: "edit-bar is-left" }, b("Take these words out", () => { m.text = ""; pick = null; after(); panel(n); }), b("Put it back", () => { marks[n] = marks[n].filter((x) => x !== m); pick = null; after(); panel(n); }), b("Done", () => { if (m.text === m.was && !styled(m)) marks[n] = marks[n].filter((x) => x !== m); pick = null; after(); panel(n); }))); a.focus({ preventScroll: true }); tell();
      };
      const styled = (m) => m.size !== +(m.item.s || 12).toFixed(1) || m.font !== m.item.font || !!m.bold !== !!m.item.bold || !!m.italic !== !!m.item.italic || m.ink !== m.first; const nav = pager(doc.numPages, async (n) => { const mine = ++turn; pick = null; tools.replaceChildren(); const c = await pageShot(doc, n, 2, 1700); const p = await read(n); if (mine !== turn || !api.alive()) return; shot = c; view.replaceChildren(c); if (!p.lines.length) info.textContent = "There are no words to change on this page. If it’s a scan, run it through Scan Reader first."; overlay(n); });
      const all = async () => { const q = o.find; if (!q.trim()) { api.toast("Type what to find first."); return; } let count = 0; let first = 0; for (let n = 1; n <= doc.numPages; n++) { const p = await read(n); let c = null; for (const l of p.lines) { const old = (marks[n] || []).find((m) => hits(m.item, l)); const now = old ? old.text : l.t; const next = now.split(q).join(o.swap); if (next === now) continue; count += now.split(q).length - 1; first ||= n; if (old) old.text = next; else { c ||= n === nav.n && shot ? shot : await pageShot(doc, n, 1.5, 1300); const m = fresh(n, l, hues(c, p, l)); m.text = next; (marks[n] ||= []).push(m); } } } if (!count) { api.toast(`“${q}” isn’t in this PDF. Capitals matter, and words split across two lines aren’t found.`); return; } tell(); nav.go(first); api.toast(`Changed ${many(count, "time")}. Check them before you save.`); };
      host.append(el("div", { class: "edit-bar" }, el("button", { class: "btn btn-quiet", type: "button", onclick: all }, "Find and change them all")), info, tools, view, nav.node); nav.go(1);
      return { marks, all, read, fresh, changed: () => { if (seen[nav.n]) overlay(nav.n); }, values() { const list = Object.values(marks).flat().filter((m) => m.text !== m.was || styled(m)); if (!list.length) throw new Error("Change some words first. Press them on the page."); return { list }; } };
    },
    async run([f], o, job) {
      const d = await pdf(f); const v = await pdfView(f); const t = await typist(d).ready(); const probe = {}; const fonts = {}; for (const [k, n] of [["sans", "Helvetica"], ["bold", "HelveticaBold"], ["serif", "TimesRoman"], ["serifbold", "TimesRomanBold"], ["mono", "Courier"]]) fonts[k] = await d.embedFont(PDFLib.StandardFonts[n]);
      const std = (name) => { const k = /cour/i.test(name) ? "mono" : /times|serif/i.test(name) ? (/bold/i.test(name) ? "serifbold" : "serif") : /bold/i.test(name) ? "bold" : "sans"; return (c) => (probe[`${k}${c}`] ??= (() => { try { return fonts[k].widthOfTextAtSize(String.fromCharCode(c), 1000); } catch { return 500; } })()); };
      const by = {}; for (const m of o.list) (by[m.n] ||= []).push(m); let covered = 0; let i = 0;
      for (const [n, list] of Object.entries(by)) {
        job.progress(i++ / Object.keys(by).length, `Page ${n}`); const page = d.getPage(n - 1); const vp = (await v.getPage(+n)).getViewport({ scale: 1 }); const spots = list.flatMap((m) => (m.item.lines || [m.item]).map((l) => ({ x: l.x, end: l.end, y: l.y, s: l.s, m }))); let lost; try { lost = strike(d, page, spots, vp.transform, std); } catch (e) { console.warn(e); lost = spots.map(() => 0); }
        // Words that couldn't be lifted off get painted over instead.
        const u = Kit.upright(page); for (const [k, s] of spots.entries()) if (!lost[k]) { covered++; const h = s.s * 1.25; page.drawRectangle({ ...u.at(s.x - 1, u.h - s.y - s.s * 0.28), width: s.end - s.x + 2, height: h, color: ink(s.m.paper), rotate: PDFLib.degrees(u.turn) }); }
        for (const m of list) { const q = m.item; const st = { size: m.size || 12, font: m.font, bold: m.bold, italic: m.italic, colour: m.ink }; const first = q.lines ? q.lines[0] : q; const rows = q.lines?.length > 1 ? t.wrap(m.text, q.w * 1.02, st) : m.text.split("\n"); const gap = q.lines?.length > 1 ? q.gap || q.s * 1.25 : st.size * 1.25; const wide = Math.max(...rows.map((r) => t.width(r, st))); for (const [k, r] of rows.entries()) if (r) await t.line(page, r, { ...st, x: q.mid ? u.w / 2 - t.width(r, st) / 2 : q.x, y: u.h - first.y - k * gap }); if (q.x + wide > u.w) m.over = true; }
      }
      v.destroy(); const out = await savePdf(d, rename(f, "edited", "pdf")); const over = o.list.some((m) => m.over);
      return { files: [out], stats: [["Changed", many(o.list.length, "place")], ["Pages", String(Object.keys(by).length)]], note: `${over ? "Some new words run off the edge of the page. Go back and make them shorter or smaller. " : ""}${covered ? `${many(covered, "line")} couldn’t be lifted off the page, so the old words are painted over and are still inside the file. For secrets, use PDF Blackout. ` : "The old words are gone from the page, not just covered. "}New words use the nearest standard letters, so they may look a little different from the ones around them.` };
    },
  });
})();
