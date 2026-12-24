/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, clamp, rename, many, canvas, pen, draw, pdf, newPdf, savePdf, pdfView, pageShot, cards } = Kit;
  const blank = (c) => { const s = draw(c, 60, 80); const d = pen(s).getImageData(0, 0, 60, 80).data; for (let i = 0; i < d.length; i += 4) if (d[i] < 246 || d[i + 1] < 246 || d[i + 2] < 246) return false; return true; };
  Workshop.tool("pdf-pages", {
    sample: "pdf",
    async stage(host, [f], o, api) {
      const doc = await pdfView(f); const list = Array.from({ length: doc.numPages }, (_, i) => ({ n: i, turn: 0 })); const thumbs = []; const count = el("p", { class: "note", role: "status" });
      for (let i = 0; i < doc.numPages; i++) { thumbs.push(await pageShot(doc, i + 1, 0.4, 420)); if (!api.alive()) return; }
      // Open a page big. Arrow keys move, and the same view works full screen for showing people.
      const big = async (at, full) => {
        const c = el("div", { class: "big-page" }); const d = el("dialog", { class: "viewer", "aria-label": "Page viewer" }, c, el("div", { class: "edit-bar" }, el("button", { class: "btn btn-quiet", type: "button", onclick: () => go(-1) }, "Back"), el("span", {}), el("button", { class: "btn btn-quiet", type: "button", onclick: () => go(1) }, "Next"), el("button", { class: "btn", type: "button", onclick: () => d.close() }, "Close"))); let turn = 0;
        const go = async (by) => { at = clamp(at + by, 0, list.length - 1); const mine = ++turn; const p = await pageShot(doc, list[at].n + 1, 3, 1800); if (mine !== turn) return; let v = p; if (list[at].turn) { const odd = list[at].turn % 180; v = canvas(odd ? p.height : p.width, odd ? p.width : p.height); const x = pen(v); x.translate(v.width / 2, v.height / 2); x.rotate((list[at].turn * Math.PI) / 180); x.drawImage(p, -p.width / 2, -p.height / 2); } v.setAttribute("role", "img"); v.setAttribute("aria-label", `Page ${at + 1}`); c.replaceChildren(v); d.querySelector("span").textContent = `${at + 1} of ${list.length}`; };
        d.addEventListener("keydown", (e) => { if (["ArrowRight", "PageDown", " "].includes(e.key) && e.target.tagName !== "BUTTON") { e.preventDefault(); go(1); } if (e.key === "ArrowRight") go(1); if (["ArrowLeft", "PageUp"].includes(e.key)) go(-1); }); d.addEventListener("close", () => { if (document.fullscreenElement) document.exitFullscreen(); d.remove(); });
        document.body.append(d); d.showModal(); d.tabIndex = -1; d.focus(); if (full) d.requestFullscreen?.().catch(() => {}); go(0);
      };
      const tell = () => { count.textContent = `${many(list.length, "page")}. Drag to move them, or use the buttons.`; };
      const box = cards(list, {
        face: (p, i) => { const c = draw(thumbs[p.n]); c.style.transform = `rotate(${p.turn}deg)${p.turn % 180 ? " scale(.74)" : ""}`; return el("button", { class: "page-open", type: "button", "aria-label": `Open page ${i + 1}`, onclick: () => big(i) }, c); },
        label: (p, i) => String(i + 1), onchange: tell,
        acts: (p, i, paint) => [el("button", { type: "button", "aria-label": `Turn page ${i + 1}`, title: "Turn", onclick: (e) => { p.turn = (p.turn + 90) % 360; const c = e.target.closest(".page").querySelector("canvas"); c.style.transform = `rotate(${p.turn || 360}deg)${p.turn % 180 ? " scale(.74)" : ""}`; } }, "↻"), el("button", { type: "button", "aria-label": `Copy page ${i + 1}`, title: "Copy", onclick: () => { list.splice(i + 1, 0, { ...p }); paint(); tell(); } }, "+"), el("button", { type: "button", "aria-label": `Delete page ${i + 1}`, title: "Delete", onclick: () => { if (list.length === 1) return api.toast("A PDF needs at least one page."); list.splice(i, 1); paint(); tell(); } }, "×")],
      });
      const redo = (fn) => () => { fn(); box.paint(); tell(); }; const b = (t, fn) => el("button", { class: "btn btn-quiet", type: "button", onclick: fn }, t);
      host.append(el("div", { class: "edit-bar" }, b("Turn all", redo(() => list.forEach((p) => { p.turn = (p.turn + 90) % 360; }))), b("Reverse", redo(() => list.reverse())), b("Drop blank pages", redo(() => { const full = list.filter((p) => !blank(thumbs[p.n])); const gone = list.length - full.length; if (!full.length) return api.toast("Every page is blank, so none were dropped."); list.splice(0, list.length, ...full); api.toast(gone ? `${many(gone, "blank page")} dropped.` : "No blank pages in here."); })), b("Start again", redo(() => list.splice(0, list.length, ...thumbs.map((_, n) => ({ n, turn: 0 }))))), b("Present", () => big(0, true))), count, box.node); tell();
      return { values: () => ({ list: list.map((p) => ({ ...p })) }) };
    },
    async run([f], o, job) {
      const src = await pdf(f); const out = await newPdf(); const got = await out.copyPages(src, o.list.map((p) => p.n));
      got.forEach((p, i) => { out.addPage(p); if (o.list[i].turn) p.setRotation(PDFLib.degrees((p.getRotation().angle + o.list[i].turn) % 360)); job.progress((i + 1) / got.length); });
      return { files: [await savePdf(out, rename(f, "pages", "pdf"))], stats: [["Pages", String(got.length)]] };
    },
  });
})();
