/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, many } = Kit;
  const diff = (a, b) => { // the shortest list of changes, after cutting off the parts that match at each end
    let s = 0; while (s < a.length && s < b.length && a[s] === b[s]) s++; let e = 0; while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++; const x = a.slice(s, a.length - e); const y = b.slice(s, b.length - e); const N = x.length; const M = y.length; const out = []; const put = (k, v) => { const l = out[out.length - 1]; if (l && l[0] === k) l[1].push(v); else out.push([k, [v]]); };
    a.slice(0, s).forEach((v) => put("same", v)); const max = Math.min(N + M, 3000); let v = { 1: 0 }; const trail = []; let done = !N && !M;
    for (let d = 0; d <= max && !done; d++) { trail.push({ ...v }); for (let k = -d; k <= d; k += 2) { let i = k === -d || (k !== d && v[k - 1] < v[k + 1]) ? v[k + 1] : v[k - 1] + 1; let j = i - k; while (i < N && j < M && x[i] === y[j]) { i++; j++; } v[k] = i; if (i >= N && j >= M) { done = true; break; } } }
    if (!done) { x.forEach((q) => put("gone", q)); y.forEach((q) => put("new", q)); } else { const steps = []; let i = N; let j = M; for (let d = trail.length - 1; d >= 0 && (i > 0 || j > 0); d--) { const w = trail[d]; const k = i - j; const p = k === -d || (k !== d && w[k - 1] < w[k + 1]) ? k + 1 : k - 1; const pi = w[p] ?? 0; const pj = pi - p; while (i > pi && j > pj && i > 0 && j > 0) { steps.push(["same", x[i - 1]]); i--; j--; } if (d > 0) { if (i === pi) { steps.push(["new", y[j - 1]]); j--; } else { steps.push(["gone", x[i - 1]]); i--; } } } steps.reverse().forEach(([k, q]) => put(k, q)); }
    a.slice(a.length - e).forEach((q) => put("same", q)); return out;
  };
  const tidy = (t) => { try { const sort = (v) => (Array.isArray(v) ? v.map(sort) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort(v[k])])) : v); return JSON.stringify(sort(JSON.parse(t)), null, 2); } catch { return null; } };
  Workshop.tool("text-compare", {
    mount(host, api) {
      const o = { by: "words", spaces: false, caps: false }; const box = (n, text) => { const a = el("textarea", { class: "text-in", rows: "9", spellcheck: "false", "aria-label": n, placeholder: n }); a.value = text; a.addEventListener("input", later); return a; }; let timer; const later = () => { clearTimeout(timer); timer = setTimeout(go, 160); }; const file = (a) => el("button", { class: "link", type: "button", onclick: () => { const i = el("input", { type: "file" }); i.onchange = async () => { a.value = await i.files[0].text(); go(); }; i.click(); } }, "Open a file");
      const held = Workshop.held().filter((f) => f.size < 5e6 && (/^text|json/.test(f.type) || /\.(txt|md|json|csv|js|css|html?|xml|sql|ya?ml|log|py|ts)$/i.test(f.name))); const a = box("The old version", held.length ? "" : "Otto had one job.\nEvery morning he opened his lid.\nHe never complained."); const b = box("The new version", held.length ? "" : "Otto had two jobs.\nEvery morning he opened his lid.\nHe never complained, except on Mondays."); const out = el("div", { class: "edit" });
      const go = () => {
        const json = o.by === "json"; let A = a.value.replace(/\r\n?/g, "\n"); let B = b.value.replace(/\r\n?/g, "\n"); if (json) { const p = tidy(A); const q = tidy(B); if (!p || !q) { out.replaceChildren(el("div", { class: "hiccup" }, el("p", {}, `The ${!p ? "old" : "new"} version isn’t valid JSON. JSON Tidier can show you where it breaks.`))); return; } A = p; B = q; }
        const cut = (t) => (o.by === "words" ? t.match(/\s+|[\p{L}\p{N}_'’]+|[^\s\p{L}\p{N}_]/gu) || [] : t.split(/(?<=\n)/)); const p = cut(A); const q = cut(B); const key = (s) => { if (o.caps) s = s.toLowerCase(); if (o.spaces) s = s.trim() ? s.replace(/\s+/g, " ").trim() : " "; return s; }; const d = diff(p.map(key), q.map(key)); let i = 0; let j = 0; let gone = 0; let fresh = 0; const view = el("div", { class: `diff ${o.by === "words" ? "" : "mono"}` });
        const add = (k, t) => { if (t) view.append(k === "same" ? t : el(k === "gone" ? "del" : "ins", {}, t)); };
        for (const [k, list] of d) { const n = list.length; if (k === "new") { add(k, q.slice(j, j + n).join("")); j += n; fresh += list.filter((x) => x.trim()).length; } else { add(k, p.slice(i, i + n).join("")); i += n; if (k === "gone") gone += list.filter((x) => x.trim()).length; else j += n; } }
        const unit = o.by === "words" ? "word" : "line"; out.replaceChildren(el("dl", { class: "stats" }, [["Taken out", many(gone, unit)], ["Put in", many(fresh, unit)]].map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", {}, v)))), gone || fresh ? view : el("p", { class: "note" }, "They’re exactly the same."));
      };
      const form = api.form([{ id: "by", type: "pick", label: "Compare", of: [["words", "Word by word"], ["lines", "Line by line"], ["json", "As JSON"]] }, { id: "spaces", type: "toggle", label: "Ignore spaces" }, { id: "caps", type: "toggle", label: "Ignore capitals" }], o, go); host.append(el("div", { class: "edit" }, el("div", { class: "pair" }, el("div", { class: "pane" }, a, el("div", { class: "text-bar" }, file(a))), el("div", { class: "pane" }, b, el("div", { class: "text-bar" }, file(b), el("button", { class: "link", type: "button", onclick: () => { [a.value, b.value] = [b.value, a.value]; go(); } }, "Swap them")))), form, out)); go();
      const quit = () => clearTimeout(timer); quit.feed = async (f) => { if (f.length > 1) { a.value = await f[0].text(); b.value = await f[1].text(); } else if (!a.value) a.value = await f[0].text(); else b.value = await f[0].text(); go(); }; if (held.length) quit.feed(held); return quit;
    },
  });
})();
