/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { rename, pdf, savePdf, size, el } = Kit; const KEYS = [["title", "Title", "Title"], ["author", "Author", "Written by"], ["subject", "Subject", "About"], ["keywords", "Keywords", "Keywords"], ["creator", "Creator", "Made with"], ["producer", "Producer", "Saved by"]]; const local = (d) => (d && !Number.isNaN(+d) ? new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : "");
  Workshop.tool("pdf-details", {
    sample: "pdf",
    async stage(host, [f], _, api) {
      const d = await pdf(f); const N = PDFLib.PDFName; const get = (k) => { try { return d[`get${k}`]() || ""; } catch { return ""; } }; const v = Object.fromEntries(KEYS.map(([k, n]) => [k, get(n)])); const day = (k) => { try { return local(d[`get${k}`]()); } catch { return ""; } }; v.made = day("CreationDate"); v.changed = day("ModificationDate"); const u = Kit.upright(d.getPage(0)); let forms = 0; try { forms = d.getForm().getFields().length; } catch { /* none */ }
      const facts = [["Pages", String(d.getPageCount())], ["First page", `${Math.round((u.w / 72) * 25.4)} × ${Math.round((u.h / 72) * 25.4)} mm`], ["File", size(f.size)], ["PDF version", String.fromCharCode(...new Uint8Array(await f.slice(0, 1024).arrayBuffer())).match(/%PDF-(\d\.\d)/)?.[1] || "?"], ["Form boxes", String(forms)], ["Hidden details file", d.catalog.has(N.of("Metadata")) ? "Yes" : "No"]];
      const form = api.form([...KEYS.map(([id, , label]) => ({ id, type: "text", label, keep: false, ...(id === "keywords" ? { hint: "invoice, 2026" } : {}) })), { id: "made", type: "datetime", label: "Made on", half: true }, { id: "changed", type: "datetime", label: "Last changed", half: true }], v, () => api.changed());
      host.append(el("dl", { class: "facts" }, facts.map(([k, t]) => el("div", {}, el("dt", {}, k), el("dd", {}, t)))), form, el("div", { class: "edit-bar is-left" }, el("button", { class: "btn btn-quiet", type: "button", onclick: () => { KEYS.forEach(([k]) => { v[k] = ""; }); v.made = v.changed = ""; form.querySelectorAll("input").forEach((i) => { i.value = ""; }); api.changed(); } }, "Empty them all"))); return { v, facts, values: () => ({ v: { ...v } }) };
    },
    async run([f], o) {
      const d = await pdf(f); const L = PDFLib; const N = L.PDFName; const info = d.context.lookup(d.context.trailerInfo.Info); const dict = info instanceof L.PDFDict ? info : d.context.obj({}); if (!(info instanceof L.PDFDict)) d.context.trailerInfo.Info = d.context.register(dict); let n = 0;
      for (const [k, name] of KEYS) { const t = (o.v[k] || "").trim(); if (t) { dict.set(N.of(name), L.PDFHexString.fromText(t)); n++; } else dict.delete(N.of(name)); } for (const [k, name] of [["made", "CreationDate"], ["changed", "ModDate"]]) { const t = o.v[k] && new Date(o.v[k]); if (t && !Number.isNaN(+t)) { dict.set(N.of(name), L.PDFString.fromDate(t)); n++; } else dict.delete(N.of(name)); }
      // The second copy of these details would still say the old things, so it goes.
      const had = d.catalog.has(N.of("Metadata")); d.catalog.delete(N.of("Metadata")); const b = await d.save({ updateMetadata: false }); return { files: [{ name: rename(f, "details", "pdf"), blob: new Blob([b], { type: "application/pdf" }) }], stats: [["Details kept", String(n)]], note: `${had ? "PDFs keep a second, hidden copy of these. It’s been taken out so the two can’t disagree. " : ""}These dates are only what the file says about itself. Anyone can change them, so they don’t prove anything.` };
    },
  });
})();
