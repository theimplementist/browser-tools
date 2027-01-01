/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, keep, many, ext, borrow } = Kit; const store = keep("chain"); const byId = (id) => window.Shelf.tools.find((t) => t.id === id);
  const STEPS = ["pdf-joiner", "pdf-maker", "pdf-fixer", "pdf-splitter", "pdf-shrinker", "pdf-booklet", "pdf-recolour", "pdf-stamper", "pdf-details", "scan-reader", "pdf-locker", "pdf-to-pictures", "pdf-to-text"].map((id) => [id, byId(id)?.name || id]);
  const isPdf = (f) => ext(f.name) === "pdf"; const START = [{ id: "pdf-shrinker", o: {} }, { id: "pdf-stamper", o: {} }];
  const bare = async (steps) => Promise.all(steps.map(async (s) => { const spec = await borrow(s.id); return { id: s.id, o: Object.fromEntries((spec.options || []).filter((p) => p.id && p.type !== "secret" && s.o[p.id] !== undefined).map((p) => [p.id, s.o[p.id]])) }; }));
  Workshop.tool("pdf-chain", {
    sample: "pdf",
    async stage(host, files, _, api) {
      const kept = store.read() || {}; const saved = kept.saved && typeof kept.saved === "object" ? kept.saved : {}; const fine = (l) => (Array.isArray(l) ? l.filter((s) => STEPS.some((x) => x[0] === s?.id) && s.o && typeof s.o === "object").map((s) => ({ id: s.id, o: { ...s.o } })) : []); let steps = fine(kept.last); if (!steps.length) steps = structuredClone(START); const node = el("ol", { class: "chain" }); const btn = (t, f, hot) => el("button", { class: `btn ${hot ? "btn-hot" : "btn-quiet"}`, type: "button", onclick: f }, t);
      const write = async () => { store.write({ last: await bare(steps), saved }); };
      const paint = async () => {
        const rows = await Promise.all(steps.map(async (s, i) => {
          const spec = await borrow(s.id); const base = spec.defaults(); for (const p of spec.options || []) if (p.id && (s.o[p.id] === undefined || typeof s.o[p.id] !== typeof base[p.id] || (p.of && !p.of.some((x) => x[0] === s.o[p.id])))) s.o[p.id] = base[p.id]; const name = byId(s.id).name; const go = (to) => { if (to < 0 || to >= steps.length) return; steps.splice(i, 1); steps.splice(to, 0, s); api.changed(); write(); paint(); };
          const form = spec.options?.length ? api.form(spec.options, s.o, () => { api.changed(); write(); }) : "";
          return el("li", { class: "chain-step" }, el("details", { open: s.open ? true : null, ontoggle: (e) => { s.open = e.currentTarget.open; } }, el("summary", {}, el("img", { src: `${Kit.ROOT}tools/${s.id}/icon.webp`, width: "320", height: "320", alt: "" }), el("span", {}, el("b", {}, `${i + 1}. ${name}`), el("small", {}, byId(s.id).line))), form), el("div", { class: "page-acts" }, el("button", { type: "button", "aria-label": `Move ${name} up`, disabled: i === 0, onclick: () => go(i - 1) }, "↑"), el("button", { type: "button", "aria-label": `Move ${name} down`, disabled: i === steps.length - 1, onclick: () => go(i + 1) }, "↓"), el("button", { type: "button", "aria-label": `Take out ${name}`, onclick: () => { steps.splice(i, 1); api.changed(); write(); paint(); } }, "×")));
        }));
        node.replaceChildren(...rows);
      };
      const adder = el("select", { class: "field", "aria-label": "Next step" }, STEPS.map(([id, n]) => el("option", { value: id }, n))); const name = el("input", { class: "field", type: "text", placeholder: "Name these steps", "aria-label": "Name these steps", maxlength: "40" });
      const shelf = el("div", { class: "edit-bar is-left" }); const shelves = () => shelf.replaceChildren(...Object.keys(saved).map((k) => el("span", { class: "chain-saved" }, btn(k, () => { steps = fine(saved[k]); api.changed(); paint(); write(); }), el("button", { type: "button", class: "link", "aria-label": `Forget ${k}`, onclick: () => { delete saved[k]; shelves(); write(); } }, "Forget"))));
      host.append(el("h3", {}, "What should happen, in order?"), node, el("div", { class: "edit-bar is-left" }, adder, btn("Add this step", () => { steps.push({ id: adder.value, o: {}, open: true }); api.changed(); paint(); write(); }, true)), el("div", { class: "edit-bar is-left" }, name, btn("Keep these steps", async () => { const n = name.value.trim(); if (!n) { api.toast("Give them a name first."); name.focus(); return; } if (!steps.length) { api.toast("Add a step first."); return; } saved[n] = await bare(steps); name.value = ""; shelves(); await write(); api.toast(`Kept “${n}”.`); })), shelf, el("p", { class: "note" }, "Press the name of a step to change how it works. Steps are kept in this browser. Passwords are not.")); await paint(); shelves();
      return { steps, paint, values() { if (!steps.length) throw new Error("Add a step first."); return { steps: steps.map((s) => ({ id: s.id, o: { ...s.o } })) }; } };
    },
    async run(files, o, job) {
      let now = files; const log = []; const notes = [];
      for (const [i, s] of o.steps.entries()) {
        const t = byId(s.id); const spec = await borrow(s.id); const can = (f) => (t.takes.includes("pdf") && isPdf(f)) || (t.takes.includes("image") && /^(jpe?g|png|webp|gif|bmp|svg|avif)$/.test(ext(f.name))) || (t.takes.includes("office") && /^(docx|pptx|xlsx|epub|doc)$/.test(ext(f.name))) || (t.takes.includes("text") && /^(txt|md|html?|csv|tsv)$/.test(ext(f.name)));
        // A file that a step can't use goes past it. PDF Maker leaves PDFs alone for the same reason.
        const eat = now.filter(can); const pass = now.filter((f) => !can(f)); if (!eat.length) { if (s.id === "pdf-maker") { log.push([`${i + 1}. ${t.name}`, "Nothing to do"]); continue; } throw new Error(`Step ${i + 1}, ${t.name}, has nothing it can use. The step before it hands over ${many(now.length, `.${ext(now[0].name)} file`)}.`); }
        const sub = { check: job.check, rerun() {}, progress: (p, d) => job.progress((i + Math.min(1, p)) / o.steps.length, d || t.name), each: async (list, fn) => { const out = []; for (let k = 0; k < list.length; k++) { sub.progress(k / list.length); await Kit.pause(); out.push(await fn(list[k], k, (p) => sub.progress((k + p) / list.length))); } return out; } };
        const opts = { ...spec.defaults(), ...s.o }; let r; try { if (t.least && eat.length < t.least) r = { files: eat.map((f) => ({ name: f.name, blob: f })) }; else if (t.many) r = await spec.run(eat, opts, sub); else { r = { files: [] }; for (const f of eat) { const q = await spec.run([f], opts, sub); r.files.push(...q.files); r.note = q.note; } } } catch (e) { if (e.name !== "Error") throw e; throw new Error(`Step ${i + 1}, ${t.name}: ${e.message}`); }
        now = [...pass, ...r.files.map((f) => new File([f.blob], f.name, { type: f.blob.type }))]; log.push([`${i + 1}. ${t.name}`, many(now.length, "file")]); if (r.note) notes.push(`${t.name}: ${r.note}`);
      }
      return { files: now.map((f) => ({ name: f.name, blob: f })), stats: log, note: [...new Set(notes)].join(" ") };
    },
  });
})();
