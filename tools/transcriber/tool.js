/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, base, many, size, esc, need } = Kit;
  const GRADES = [
    ["great", "Works great", "90 or more words out of 100 come out right."],
    ["good", "Works well", "80 to 90 words out of 100 come out right. Give it a read."],
    ["rough", "Rough for now", "More than 20 words out of 100 come out wrong. Check every line."],
    ["new", "No score yet", "Its makers haven’t scored it. In our own small test, about 80 words out of 100 came out right."],
  ];
  const FINE = "The scores come from the makers of TinyASR, the free engine inside, and were measured on clear recordings. Noise, music and people talking over each other make it worse.";
  const clock = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600); const m = Math.floor(s / 60) % 60; return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(s % 60).padStart(2, "0")}`; };
  const stamp = (s, dot) => { const ms = Math.max(0, Math.round(s * 1000)); const p = (n, w = 2) => String(n).padStart(w, "0"); return `${p(Math.floor(ms / 36e5))}:${p(Math.floor(ms / 6e4) % 60)}:${p(Math.floor(ms / 1000) % 60)}${dot}${p(ms % 1000, 3)}`; };
  const glue = (ws) => ws.reduce((a, w, i) => a + (i && !w.glue ? " " : "") + w.t, "");
  const ENDS = /[.!?。？！।؟۔…]["”»’)]?$/;

  // Words into paragraphs. One that runs on far too long is split at the end of a sentence.
  const paragraphs = (words) => {
    const out = []; let p = []; let n = 0; const cut = () => { if (p.length) out.push(p); p = []; n = 0; };
    words.forEach((w, i) => { const { stop, ...x } = w; p.push(x); n += w.t.length + 1; const gap = (words[i + 1]?.s ?? 0) - w.e; if (stop || (ENDS.test(w.t) && (n > 900 || (n > 500 && gap > 0.8)))) cut(); }); cut(); return out;
  };
  // English gets English quote marks.
  const tidy = (words, lang) => (lang.id === "en" ? words.map((w) => ({ ...w, t: w.t.replace(/«/g, "“").replace(/»/g, "”") })) : words);

  /* ---- The files it makes ---- */
  // Subtitles: at most two lines and seven seconds each, changing at the end of a sentence or a pause where it can.
  const cues = (paras, lang, wide) => {
    const line = lang.tight ? Math.round(wide * 0.45) : wide; const out = []; const len = (ws) => glue(ws).length;
    const wrap = (ws) => { const rows = [[]]; for (const w of ws) { const r = rows[rows.length - 1]; if (r.length && len([...r, w]) > line) rows.push([w]); else r.push(w); } if (rows.length === 2 && len(rows[1]) < len(rows[0]) / 2) { let best = rows; for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i); const b = ws.slice(i); if (len(a) <= line && len(b) <= line && Math.abs(len(a) - len(b)) < Math.abs(len(best[0]) - len(best[1]))) best = [a, b]; } return best; } return rows; };
    for (const p of paras) { let c = []; const done = () => { if (c.length) out.push({ s: c[0].s, e: Math.max(c[c.length - 1].e, c[0].s + 0.3), lines: wrap(c).map(glue) }); c = []; }; for (const w of p) { const last = c[c.length - 1]; if (c.length && (wrap([...c, w]).length > 2 || w.e - c[0].s > 7 || w.s - last.e > 1.5 || (ENDS.test(last.t) && len(c) > line * 0.5))) done(); c.push(w); } done(); }
    out.forEach((c, i) => { const next = out[i + 1]?.s ?? Infinity; c.e = Math.min(Math.max(c.e, Math.min(c.s + 1, next)), Math.max(next, c.s + 0.1)); }); return out;
  };
  const word = async (d, times) => {
    await need("fflate"); const T = fflate.strToU8; const { rtl } = d.lang; const X = (s) => esc(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ""); const run = (s, extra = "") => `<w:r><w:rPr>${extra}${rtl ? "<w:rtl/>" : ""}</w:rPr><w:t xml:space="preserve">${X(s)}</w:t></w:r>`; const para = (inner, style) => `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ""}${rtl ? "<w:bidi/>" : ""}</w:pPr>${inner}</w:p>`; const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'; const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'; const kind = "application/vnd.openxmlformats-officedocument.wordprocessingml"; const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    const z = {
      "[Content_Types].xml": `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${kind}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${kind}.styles+xml"/></Types>`,
      "_rels/.rels": `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${rel}/officeDocument" Target="word/document.xml"/></Relationships>`,
      "word/_rels/document.xml.rels": `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
      "word/styles.xml": `${head}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/><w:sz w:val="23"/><w:szCs w:val="23"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="200" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:bCs/><w:sz w:val="40"/><w:szCs w:val="40"/></w:rPr></w:style></w:styles>`,
      "word/document.xml": `${head}<w:document ${NS}><w:body>${para(run(base(d.file.name)), "Title")}${d.paras.map((p) => para((times ? run(`${clock(p[0].s)}  `, '<w:color w:val="66707F"/>') : "") + run(glue(p)))).join("")}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1300" w:right="1300" w:bottom="1300" w:left="1300" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>`,
    };
    return new Blob([fflate.zipSync(Object.fromEntries(Object.entries(z).map(([k, v]) => [k, T(v)])))], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  };
  const plain = (d, times) => d.paras.map((p) => (times ? `[${clock(p[0].s)}] ` : "") + glue(p)).join("\n\n");
  const make = async (d, to, o) => {
    const words = (s, type) => new Blob([s], { type: `${type};charset=utf-8` });
    if (to === "docx") return word(d, o.times);
    if (to === "srt") return words(cues(d.paras, d.lang, o.wide).map((c, i) => `${i + 1}\r\n${stamp(c.s, ",")} --> ${stamp(c.e, ",")}\r\n${c.lines.join("\r\n")}\r\n`).join("\r\n"), "application/x-subrip");
    if (to === "vtt") return words(`WEBVTT\n\n${cues(d.paras, d.lang, o.wide).map((c) => `${stamp(c.s, ".")} --> ${stamp(c.e, ".")}\n${c.lines.join("\n").replace(/&/g, "&amp;").replace(/</g, "&lt;")}\n`).join("\n")}`, "text/vtt");
    if (to === "csv") { const q = (s) => `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; return words(`\ufeffStart,End,Words\r\n${cues(d.paras, d.lang, 200).map((c) => [stamp(c.s, "."), stamp(c.e, "."), q(c.lines.join(d.lang.tight ? "" : " "))].join()).join("\r\n")}\r\n`, "text/csv"); }
    return words(`${plain(d, o.times)}\n`, "text/plain");
  };

  // After someone fixes a paragraph, words they left alone keep their times, and new ones share the gap.
  const fix = (old, text, tight) => {
    const now = tight && !/\s/.test(text.trim()) ? [...text.trim()].map((t, i) => ({ t, glue: i > 0 })) : text.trim().split(/\s+/).filter(Boolean).map((t) => ({ t })); if (!now.length) return [];
    const was = tight && !/\s/.test(text.trim()) ? old.flatMap((w) => { const c = [...w.t]; const d = (w.e - w.s) / c.length; return c.map((t, i) => ({ t, s: w.s + i * d, e: w.s + (i + 1) * d })); }) : old.reduce((a, w, i) => { if (i && w.glue) { const l = a[a.length - 1]; l.t += w.t; l.e = w.e; } else a.push({ t: w.t, s: w.s, e: w.e }); return a; }, []);
    let a = 0; while (a < now.length && a < was.length && now[a].t === was[a].t) { now[a].s = was[a].s; now[a].e = was[a].e; a++; } let b = 0; while (b < now.length - a && b < was.length - a && now[now.length - 1 - b].t === was[was.length - 1 - b].t) { const w = was[was.length - 1 - b]; Object.assign(now[now.length - 1 - b], { s: w.s, e: w.e }); b++; }
    const n = now.length - a - b; if (n > 0) { const mid = was.slice(a, was.length - b); const s = mid[0]?.s ?? was[a - 1]?.e ?? was[0].s; const e = Math.max(s, mid[mid.length - 1]?.e ?? was[was.length - b]?.s ?? was[was.length - 1].e); if (mid.length === n) mid.forEach((w, i) => Object.assign(now[a + i], { s: w.s, e: w.e })); else for (let i = 0; i < n; i++) Object.assign(now[a + i], { s: s + ((e - s) * i) / n, e: s + ((e - s) * (i + 1)) / n }); }
    return now;
  };

  /* ---- What works, before and while choosing ---- */
  const table = (host) => need("asr").then(() => {
    const { LANGS, count } = Kit.asr;
    host.replaceChildren(el("h2", {}, `It knows ${count} languages`), el("p", {}, "Some better than others. The number is how many words out of 100 it gets right."), el("div", { class: "knows" }, GRADES.map(([g, name, line]) => { const l = LANGS.filter((x) => x.grade === g); return l.length ? el("section", {}, el("h3", {}, name), el("p", {}, line), el("ul", {}, l.map((x) => el("li", {}, x.name, x.right == null ? "" : el("b", {}, ` ${x.right}`))))) : ""; })), el("p", { class: "note" }, `${FINE} For Chinese, Cantonese, Japanese, Korean, Thai, Lao, Burmese and Khmer the number counts letters. We tried ${LANGS.filter((x) => x.tried).length} of the ${LANGS.length} on real recordings ourselves. We couldn’t find free recordings for ${LANGS.filter((x) => !x.tried).map((x) => x.name).join(", ").replace(/, ([^,]*)$/, " and $1")}.`));
  }).catch(() => host.remove());

  const done = new WeakMap(); let view = null; let job = null;
  const hush = () => view?.querySelectorAll("audio, video").forEach((m) => m.pause());

  // One finished file: a player, and words you can press, search and fix.
  const show = (d, changed, open) => {
    const url = URL.createObjectURL(d.file); const video = /^video\//.test(d.file.type) || /\.(mp4|mov|webm|mkv|m4v)$/i.test(d.file.name); const m = el(video ? "video" : "audio", { src: url, controls: true, preload: "metadata", playsInline: true, "aria-label": d.file.name });
    m.addEventListener("error", () => { m.hidden = true; }); let spans = []; const box = el("div", { class: "talk", lang: d.lang.id.replace(/_.*/, "") });
    const paint = () => {
      spans = []; box.replaceChildren(...d.paras.map((p) => { const text = el("p", { dir: d.lang.rtl ? "rtl" : "auto" }); p.forEach((w, i) => { if (i && !w.glue) text.append(" "); const s = el("span", {}, w.t); s.at = w; spans.push(s); text.append(s); }); const row = el("div", { class: "talk-row" }, el("button", { class: "talk-time", type: "button", "aria-label": `Play from ${clock(p[0].s)}`, onclick: () => go(p[0].s) }, clock(p[0].s)), text); row.para = p; text.addEventListener("input", () => { clearTimeout(row.late); row.late = setTimeout(() => save(row, text), 250); }); text.addEventListener("keydown", (e) => { if (e.key === "Enter" && text.isContentEditable) e.preventDefault(); }); text.addEventListener("blur", () => { if (row.late) { clearTimeout(row.late); save(row, text); } }); return row; }));
    };
    const save = (row, text) => { row.late = 0; const at = d.paras.indexOf(row.para); if (at < 0) return; const next = fix(row.para, text.innerText, d.lang.tight); if (!next.length) { row.para.length && (row.para.splice(0, Infinity, { ...row.para[0], t: "" })); } else row.para.splice(0, Infinity, ...next); changed(); };
    const go = (s) => { if (m.hidden) return; m.currentTime = s; m.play().catch(() => {}); };
    box.addEventListener("click", (e) => { if (box.classList.contains("fixing")) return; const s = e.target.closest("span"); if (s?.at && !String(getSelection())) go(s.at.s); });
    let lit = null; m.addEventListener("timeupdate", () => { if (box.classList.contains("fixing")) return; let a = 0; let z = spans.length - 1; while (a < z) { const k = (a + z + 1) >> 1; if (spans[k].at.s <= m.currentTime + 0.05) a = k; else z = k - 1; } const s = spans[a]; if (s === lit) return; lit?.classList.remove("now"); lit = s; s?.classList.add("now"); });
    const tip = el("p", { class: "note" }, "Press a word to hear it.");
    const pen = el("button", { class: "btn btn-quiet", type: "button", "aria-pressed": "false", onclick: () => { const on = !box.classList.contains("fixing"); if (!on) { box.querySelectorAll(".talk-row").forEach((r) => { if (r.late) { clearTimeout(r.late); save(r, r.querySelector("p")); } }); d.paras = d.paras.filter((p) => p.some((w) => w.t)); paint(); changed(); } box.classList.toggle("fixing", on); box.querySelectorAll("p").forEach((p) => { if (on) { p.setAttribute("contenteditable", "true"); p.setAttribute("role", "textbox"); p.setAttribute("aria-label", "Fix these words"); } }); pen.textContent = on ? "Done fixing" : "Fix the words"; tip.textContent = on ? "Type over anything that’s wrong." : "Press a word to hear it."; pen.setAttribute("aria-pressed", String(on)); if (on) { lit?.classList.remove("now"); lit = null; box.querySelector("p")?.focus(); } } }, "Fix the words");
    paint(); const notes = []; const loud = (d.guess && (d.sure < 0.6 || Kit.asr.twins(d.lang.id).length)) || d.lang.grade === "rough" || /Nynorsk/.test(d.code);
    if (d.guess) { const t = Kit.asr.twins(d.lang.id); notes.push(d.sure < 0.6 ? `Otto thinks this is ${d.lang.name}, but he isn’t sure. If that’s wrong, press “Change something” and pick the language yourself.` : `Otto heard ${d.lang.name}.${t.length ? ` It sounds a lot like ${t.join(" and ")}, so if that’s wrong, press “Change something” and pick yours.` : ""}`); }
    if (d.lang.grade === "rough" || /Nynorsk/.test(d.code)) notes.push(`${/Nynorsk/.test(d.code) ? "Nynorsk" : d.lang.name} is rough for now, so check every line before you use it.`);
    const top = el("div", { class: "talk-top" }, m, el("div", { class: "edit-bar" }, pen, tip));
    const body = [notes.length ? el("p", { class: loud ? "hiccup" : "note" }, notes.join(" ")) : "", top, box];
    return open == null ? el("div", { class: "talk-file" }, body) : el("details", { class: "talk-file", open }, el("summary", {}, d.file.name, el("small", {}, ` ${clock(d.length)}, ${d.lang.name}`)), el("div", { class: "talk-in" }, body));
  };

  Workshop.tool("transcriber", {
    sample: "talk",
    before: table,
    jobs: { "subtitle-maker": { to: "srt" }, "srt-maker": { to: "srt" }, "vtt-maker": { to: "vtt" } },
    options: [
      { id: "to", type: "pick", label: "Save as", value: "txt", of: [["txt", "Text"], ["docx", "Word"], ["srt", "Subtitles, SRT"], ["vtt", "Subtitles, VTT"], ["csv", "Table, CSV"], ["all", "All of them"]] },
      { id: "times", type: "toggle", label: "Write the times too", hint: "At the start of each paragraph", value: false, show: (o) => ["txt", "docx", "all"].includes(o.to) },
      { id: "wide", type: "range", label: "Longest subtitle line", min: 20, max: 60, value: 42, unit: " letters", show: (o) => ["srt", "vtt", "all"].includes(o.to) },
    ],
    async stage(host, files, o, api) {
      await need("asr"); const { LANGS, byId, sizes, saved, forget, stop } = Kit.asr; let pick = "auto"; let kind = ""; let have = [];
      const find = el("input", { class: "field", type: "search", placeholder: "Find a language", "aria-label": "Find a language", autocomplete: "off", spellcheck: "false" }); const list = el("div", { class: "langs", role: "radiogroup", "aria-label": "Language" }); const under = el("p", { class: "note lang-note", role: "status" }); const kinds = el("label", { class: "lang-kind" }); const kept = el("div", { class: "lang-kept" }); const name = `lang-${Math.random().toString(36).slice(2)}`;
      const row = (id, title, own, right, words) => { const i = el("input", { type: "radio", name, value: id }); i.checked = id === pick; i.addEventListener("change", () => { pick = id; kind = byId[id]?.kinds?.[0][0] || id; tell(); api.changed(); }); const e = el("label", { class: "lang" }, i, el("span", {}, el("b", {}, title), own ? el("i", { lang: id.replace(/_.*/, "") }, own) : "", el("small", {}, right))); e.words = words; return e; };
      const auto = row("auto", "Work it out for me", "", "Otto listens to the start and picks. He got about 9 in 10 right when we tested him.", ""); const groups = GRADES.map(([g, title, line]) => { const rows = LANGS.filter((l) => l.grade === g).map((l) => { const e = row(l.id, l.name, l.own === l.name ? "" : l.own, l.right == null ? "No score" : `${l.right} of 100 ${l.what} right`, `${l.name} ${l.own} ${l.id} ${(l.kinds || []).flat().join(" ")}`.toLowerCase()); e.pack = l.pack; return e; }); return el("section", {}, el("h3", {}, title), el("p", {}, line), el("div", { class: "lang-rows" }, rows)); });
      const none = el("p", { class: "note", hidden: true }, "Otto doesn’t know that one yet."); list.append(auto, ...groups, none);
      find.addEventListener("input", () => { const q = find.value.trim().toLowerCase(); auto.hidden = !!q; let n = 0; for (const g of groups) { let any = 0; for (const e of g.querySelectorAll(".lang")) { e.hidden = !!q && !e.words.includes(q); if (!e.hidden) any++; } g.hidden = !any; n += any; } none.hidden = !!n; });
      const tell = () => {
        const l = byId[pick]; const got = l && have.includes(l.pack); kinds.hidden = !l?.kinds; if (l?.kinds) { const s = el("select", { class: "field" }, l.kinds.map(([v, t]) => el("option", { value: v }, t))); s.value = kind; s.addEventListener("change", () => { kind = s.value; api.changed(); }); kinds.replaceChildren(l.id === "ar" ? "Which Arabic? " : "How should it be written? ", s); }
        under.textContent = !l ? "The first time you use a language, your browser fetches a pack of 30 to 40 MB for it from Hugging Face, the website where it’s published. Your recording stays here." : `${got ? `${l.name} is already on this computer, so this needs no internet.` : `The first time, your browser fetches a ${size(sizes[l.pack])} pack for ${l.name} from Hugging Face, the website where it’s published. Your recording stays here.`}${l.tried ? "" : ` We couldn’t find a free recording to test ${l.name} on ourselves.`}`;
        kept.hidden = !have.length; kept.replaceChildren(el("span", {}, `${many(have.length, "language pack")} on this computer, ${size(have.reduce((a, k) => a + sizes[k], 0))}. `), el("button", { class: "link", type: "button", onclick: async () => { await forget(); stop(); await look(); api.toast("Gone. Otto will fetch a language again when you need it."); } }, "Remove"));
        for (const e of list.querySelectorAll(".lang")) e.classList.toggle("got", have.includes(e.pack));
      };
      const look = async () => { have = await saved(); tell(); };
      host.append(el("div", { class: "lang-head" }, el("h2", {}, files.length > 1 ? "What language are they in?" : "What language is it in?"), find), list, kinds, under, kept, el("p", { class: "note lang-note" }, FINE)); await look();
      return { values: () => { hush(); return { pick, kind: kind || pick }; }, shown: () => { hush(); look(); }, changed: () => { if (view?.isConnected) { hush(); job?.rerun(); } }, quit: () => { hush(); view = null; job = null; stop(); } };
    },
    async run(files, o, j) {
      const { byId, guess, write } = Kit.asr; job = j; const key = `${o.pick}|${o.kind}`; const docs = []; const missed = []; const began = performance.now(); let fresh = 0;
      for (const [i, f] of files.entries()) {
        const kept = done.get(f)?.[key]; if (kept) { docs.push(kept); continue; } const at = (p) => (i + p) / files.length; const which = files.length > 1 ? `${i + 1} of ${files.length}: ` : ""; j.progress(at(0.01), `${which}Opening ${f.name}`);
        try {
          let lang = byId[o.pick]; let sure = 1; if (!lang) { j.progress(at(0.02), `${which}Working out the language`); const g = await guess(f, j.check); j.check(); if (!g) throw new Error(`Otto listened to the start of ${f.name} and heard nobody talking. If there are words in it, pick the language yourself.`); ({ lang, sure } = g); }
          const code = byId[o.pick] ? o.kind : lang.id; const r = await write(f, lang, code, (step, line, p) => j.progress(at(step ? 0.2 + p * 0.78 : 0.03 + p * 0.17), which + line)); j.check(); if (!r.words.length) throw new Error(`Otto listened to all of ${f.name} and heard nobody talking in ${lang.name}. Check the sound, or pick another language.`);
          const d = { file: f, lang, code, guess: !byId[o.pick], sure, length: r.length, paras: paragraphs(tidy(r.words, lang)) }; done.set(f, { ...done.get(f), [key]: d }); docs.push(d); fresh += r.length;
        } catch (e) { j.check(); if (files.length === 1) throw e; missed.push(e instanceof Error && !(e instanceof TypeError || e instanceof DOMException) ? e.message : `${f.name} didn’t work.`); }
      }
      if (!docs.length) throw new Error(missed.join(" ")); const took = (performance.now() - began) / 1000; const kinds = o.to === "all" ? ["txt", "docx", "srt", "vtt", "csv"] : [o.to]; const names = new Map(); const out = [];
      for (const d of docs) { let n = base(d.file.name); const k = n.toLowerCase(); names.set(k, (names.get(k) || 0) + 1); if (names.get(k) > 1) n += `-${names.get(k)}`; for (const to of kinds) out.push({ name: `${n}.${to}`, blob: await make(d, to, o), d, to }); }
      const result = { files: out, quiet: true }; const text = () => docs.map((d) => (docs.length > 1 ? `${d.file.name}\n\n` : "") + plain(d, o.times)).join("\n\n\n"); result.copy = text();
      const changed = async () => { result.copy = text(); for (const x of out) x.blob = await make({ ...x.d, paras: x.d.paras.filter((p) => p.some((w) => w.t)) }, x.to, o); };
      const secs = docs.reduce((a, d) => a + d.length, 0); const total = docs.reduce((a, d) => a + d.paras.reduce((b, p) => b + p.length, 0), 0); const tight = docs.every((d) => d.lang.tight);
      result.stats = [["Length", clock(secs)], tight ? ["Letters", docs.reduce((a, d) => a + d.paras.reduce((b, p) => b + [...glue(p)].length, 0), 0).toLocaleString("en-US")] : ["Words", total.toLocaleString("en-US")], [docs.length > 1 ? "Languages" : "Language", [...new Set(docs.map((d) => d.lang.name))].join(", ")], ...(fresh ? [["Took", took < 60 ? `${Math.max(1, Math.round(took))} s` : clock(took)]] : [])];
      hush(); view = el("div", { class: "talks" }, missed.map((m) => el("p", { class: "hiccup" }, m)), docs.map((d, i) => show(d, changed, docs.length > 1 ? i === 0 : null))); result.node = view; return result;
    },
  });
})();
