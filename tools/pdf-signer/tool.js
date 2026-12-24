/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, clamp, rename, many, canvas, pen, picture, draw, blob, bytes, pdf, savePdf, pdfView, pageShot, boxes, upright, ink, typist, pager } = Kit;
  // A pad to draw on. Hands back a picture with a see-through background, trimmed to the ink.
  const pad = (o) => new Promise((ok) => {
    const c = canvas(1200, 480); const x = pen(c); let down = null; let inked = false; x.lineCap = x.lineJoin = "round"; x.strokeStyle = o.ink; c.className = "sign-pad"; c.setAttribute("aria-label", "Draw your signature here"); c.setAttribute("role", "img");
    const at = (e) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 1200, ((e.clientY - r.top) / r.height) * 480]; };
    c.addEventListener("pointerdown", (e) => { c.setPointerCapture(e.pointerId); down = { p: at(e), m: at(e), w: 9 }; x.beginPath(); x.arc(...down.p, 4, 0, 7); x.fillStyle = o.ink; x.fill(); inked = true; });
    c.addEventListener("pointermove", (e) => { if (!down) return; const p = at(e); const far = Math.hypot(p[0] - down.p[0], p[1] - down.p[1]); if (far < 3) return; const w = down.w + (clamp(14 - far * 0.16, 4, 12) - down.w) * 0.3; const m = [(p[0] + down.p[0]) / 2, (p[1] + down.p[1]) / 2]; x.lineWidth = w; x.beginPath(); x.moveTo(...down.m); x.quadraticCurveTo(...down.p, ...m); x.stroke(); down = { p, m, w }; });
    const up = () => { down = null; }; c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    const name = el("input", { class: "field", type: "text", placeholder: "Or type your name", "aria-label": "Or type your name", autocomplete: "off" }); name.addEventListener("input", () => { x.clearRect(0, 0, 1200, 480); inked = !!name.value.trim(); let s = 230; const font = () => `${s}px "Segoe Script", "Brush Script MT", "Snell Roundhand", cursive`; x.font = font(); s *= Math.min(1, 1080 / x.measureText(name.value || " ").width); x.font = font(); x.fillStyle = o.ink; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(name.value, 600, 240); });
    const d = el("dialog", { class: "pad-box", "aria-label": "Your signature" }, el("h2", {}, "Sign here"), c, name, el("div", { class: "edit-bar" }, el("button", { class: "btn btn-quiet", type: "button", onclick: () => { x.clearRect(0, 0, 1200, 480); name.value = ""; inked = false; } }, "Clear"), el("button", { class: "btn btn-quiet", type: "button", onclick: () => d.close() }, "Never mind"), el("button", { class: "btn", type: "button", onclick: () => { d.good = inked; d.close(); } }, "Use this")));
    d.addEventListener("close", () => { d.remove(); if (!d.good) return ok(null); const p = x.getImageData(0, 0, 1200, 480).data; let l = 1200; let t = 480; let r = 0; let b = 0; for (let i = 3, k = 0; i < p.length; i += 4, k++) if (p[i] > 8) { const a = k % 1200; const y = (k / 1200) | 0; l = Math.min(l, a); r = Math.max(r, a); t = Math.min(t, y); b = Math.max(b, y); } const n = canvas(r - l + 9, b - t + 9); pen(n).drawImage(c, 4 - l, 4 - t); ok(n); });
    document.body.append(d); d.showModal();
  });
  const mark = (kind, ink) => { const c = canvas(200, 200); const x = pen(c); x.strokeStyle = ink; x.lineWidth = 26; x.lineCap = x.lineJoin = "round"; x.beginPath(); if (kind === "tick") { x.moveTo(26, 108); x.lineTo(78, 160); x.lineTo(174, 42); } else { x.moveTo(34, 34); x.lineTo(166, 166); x.moveTo(166, 34); x.lineTo(34, 166); } x.stroke(); return c; };
  Workshop.tool("pdf-signer", {
    sample: "pdf",
    jobs: { "pdf-editor": {}, "pdf-sign": {}, "pdf-annotate": {}, "pdf-flatten": { flat: true } },
    options: [{ id: "ink", type: "colour", label: "Ink", value: "#14307a" }, { id: "words", type: "text", label: "Words to add", value: "", hint: "Signed by Otto" }, { id: "cover", type: "colour", label: "Cover-up colour", value: "#ffffff" }, { id: "flat", type: "toggle", label: "Lock any form fields", hint: "So the answers can’t be changed", value: false }],
    async stage(host, [f], o, api) {
      const doc = await pdfView(f); const marks = {}; const view = el("div", { class: "edit" }); let tool; let shape = 1; let turn = 0;
      const face = (b) => { if (b.kind === "words") { const s = el("span", { class: "typed", style: `color:${b.ink}` }, b.text); requestAnimationFrame(() => { s.style.fontSize = `${s.parentElement?.offsetHeight * 0.72}px`; }); return s; } if (b.kind === "glow") return el("span", { class: "glow" }); if (b.kind === "cover") return el("span", { style: `display:block;width:100%;height:100%;pointer-events:none;background:${b.ink}` }); const c = draw(b.pic); c.style.cssText = "width:100%;height:100%;display:block;pointer-events:none"; return c; };
      let ready; const nav = pager(doc.numPages, (n) => (ready = (async () => { const mine = ++turn; const c = await pageShot(doc, n, 2, 1400); if (mine !== turn || !api.alive()) return; shape = c.width / c.height; view.replaceChildren(); tool = boxes(view, c, { list: (marks[n] ||= []), fixed: true, look: "place", content: face, onchange: (_, moving) => { if (!moving) tool.paint(); } }); })()));
      const add = async (b, w, ratio) => { await ready; const list = marks[nav.n]; const h = Math.min(0.9, (w / ratio) * shape); list.push({ x: 0.5 - w / 2, y: Math.min(0.94 - h, 0.42 + (list.length % 6) * 0.05), w, h, ...b }); tool.paint(); const e = tool.wrap.lastElementChild; e.focus({ preventScroll: true }); if (!api.still.matches) e.animate([{ transform: "scale(1.7) rotate(-8deg)", opacity: 0 }, { transform: "scale(.94)", opacity: 1, offset: 0.7 }, { transform: "none" }], { duration: 320, easing: "ease-out" }); };
      const words = (text) => { const p = pen(canvas(1, 1)); p.font = "100px Arial"; const w = Math.min(0.8, p.measureText(text).width / 4200 + 0.02); add({ kind: "words", text, ink: o.ink }, w, (p.measureText(text).width + 12) / 138); };
      const b = (t, fn) => el("button", { class: "btn btn-quiet", type: "button", onclick: fn }, t);
      host.append(el("div", { class: "edit-bar" }, el("button", { class: "btn", type: "button", onclick: async () => { const c = await pad(o); if (c) add({ kind: "pic", pic: c }, 0.32, c.width / c.height); } }, "Draw a signature"), b("Words", () => { if (!o.words.trim()) { api.toast("Type the words in “Words to add” first."); return; } words(o.words.trim()); }), b("Today’s date", () => words(new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }))), b("Tick", () => add({ kind: "pic", pic: mark("tick", o.ink) }, 0.04, 1)), b("Cross", () => add({ kind: "pic", pic: mark("cross", o.ink) }, 0.04, 1)), b("Highlight", () => add({ kind: "glow" }, 0.3, 9)), b("Cover something up", () => add({ kind: "cover", ink: o.cover }, 0.3, 8)), b("A picture", () => { const i = el("input", { type: "file", accept: "image/*" }); i.onchange = async () => { try { const p = await picture(i.files[0]); add({ kind: "pic", pic: draw(p, p.w * Math.min(1, 1500 / p.w), p.h * Math.min(1, 1500 / p.w)) }, 0.3, p.w / p.h); } catch (e) { api.toast(e.message); } }; i.click(); })), view, nav.node); nav.go(1);
      const count = () => Object.values(marks).flat().length;
      return { values() { if (!count() && !o.flat) throw new Error("Add a signature or some words first."); return { marks }; } };
    },
    async run([f], o, job) {
      const d = await pdf(f); const t = await typist(d).ready(); const list = d.getPages(); const deg = PDFLib.degrees; if (o.flat) { try { d.getForm().flatten(); } catch { throw new Error("The form in this PDF is built in an unusual way, so it can’t be locked. Switch that off and try again."); } }
      let n = 0;
      for (const [k, marks] of Object.entries(o.marks)) {
        const p = list[k - 1]; const u = upright(p);
        for (const b of marks) {
          const x = b.x * u.w; const w = b.w * u.w; const h = b.h * u.h; const y = u.h - b.y * u.h - h; const at = u.at(x, y); n++;
          if (b.kind === "glow") p.drawRectangle({ ...at, width: w, height: h, rotate: deg(u.turn), color: ink("#ffe94d"), blendMode: "Multiply" });
          else if (b.kind === "cover") p.drawRectangle({ ...at, width: w, height: h, rotate: deg(u.turn), color: ink(b.ink) });
          else if (b.kind === "words") { const s = Math.min(h * 0.72, (w / t.width(b.text, { size: 100 })) * 100); await t.line(p, b.text, { x, y: y + h * 0.26, size: s, colour: b.ink }); }
          else p.drawImage(await d.embedPng(await bytes(await blob(b.pic))), { ...at, width: w, height: h, rotate: deg(u.turn) });
          job.progress(0.5);
        }
      }
      return { files: [await savePdf(d, rename(f, "signed", "pdf"))], stats: [["Added", many(n, "thing")]], note: Object.values(o.marks).flat().some((b) => b.kind === "cover") ? "A cover-up only hides what’s under it. The old words are still inside the file and can be copied out. To remove something for good, use PDF Blackout." : "This puts your signature on the page as a picture, like signing a printout. It isn’t a certified digital signature." };
    },
  });
})();
