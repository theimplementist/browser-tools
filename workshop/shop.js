/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
// The workshop: feed Otto a file, pick a tool, watch it work, take the result.
// Each tool lives in tools/<name>/tool.js and only says what it does. This file does the rest.
(() => {
  const { el, pause, clamp, size, many, esc, ROOT } = Kit;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const only = document.body.dataset.only; // set in a downloaded copy of one tool
  const all = window.Shelf.tools;
  const byId = Object.fromEntries(all.map((t) => [t.id, t]));
  const icon = (t) => `${ROOT}tools/${t.id}/icon.webp`;
  const OUT = "cubic-bezier(.23, 1, .32, 1)";
  const move = (e, frames, o) => (still.matches || !e ? null : e.animate(frames, typeof o === "number" ? { duration: o, easing: "ease-in-out" } : o));
  // Browsers pause animations in a covered window. The show may stop, but the work must not wait for it.
  const over = (e, frames, o) => Promise.race([e.animate(frames, o).finished.catch(() => {}), pause((o.delay || 0) + o.duration + 250)]);
  const say = (t) => { $("#say").textContent = ""; setTimeout(() => { $("#say").textContent = t; }, 60); };
  const store = {
    read: (k, d) => { try { return JSON.parse(localStorage.getItem(`workshop:${k}`)) ?? d; } catch { return d; } },
    write: (k, v) => { try { localStorage.setItem(`workshop:${k}`, JSON.stringify(v)); } catch { /* private window: nothing is remembered, and that is fine */ } },
  };

  /* ---------- How each icon behaves when it works ---------- */
  const T = (...f) => f.map((x) => (typeof x === "string" ? { transform: x } : { transform: x[0], offset: x[1] }));
  const MOVES = {
    squeeze: [T("none", ["scale(1.16, .8)", 0.25], ["scale(.8, 1.2)", 0.5], ["scale(1.08, .93)", 0.75], "none"), 620],
    spin: [T("none", ["rotate(-14deg)", 0.15], ["rotate(372deg)", 0.8], "rotate(360deg)"), 900],
    stretch: [T("none", ["scaleX(1.4) scaleY(.85)", 0.4], ["scaleX(.86) scaleY(1.1)", 0.7], "none"), 700],
    snip: [T("none", ["rotate(-16deg) scale(1.05)", 0.2], ["rotate(12deg)", 0.4], ["rotate(-10deg)", 0.6], ["rotate(6deg)", 0.8], "none"), 560],
    wiggle: [T("none", ["rotate(-9deg)", 0.25], ["rotate(9deg)", 0.5], ["rotate(-5deg)", 0.75], "none"), 620],
    rub: [T("none", ["translateX(-18%) rotate(-10deg)", 0.2], ["translateX(18%) rotate(6deg)", 0.4], ["translateX(-14%) rotate(-8deg)", 0.6], ["translateX(12%) rotate(4deg)", 0.8], "none"), 720],
    scribble: [T("none", ["translate(-12%, 6%) rotate(-8deg)", 0.17], ["translate(8%, -4%) rotate(8deg)", 0.34], ["translate(-8%, 6%) rotate(-6deg)", 0.5], ["translate(12%, -2%) rotate(8deg)", 0.67], ["translate(4%, 6%) rotate(-3deg)", 0.84], "none"), 800],
    swing: [T("none", ["rotate(18deg)", 0.2], ["rotate(-14deg)", 0.45], ["rotate(8deg)", 0.7], "none"), 900],
    bounce: [T("none", ["scale(1.12, .84)", 0.18], ["translateY(-26%) scale(.94, 1.08)", 0.45], ["scale(1.1, .88)", 0.75], "none"), 620],
    clap: [T("none", ["scaleX(1.25)", 0.3], ["scaleX(.76) scaleY(1.08)", 0.5], ["scaleX(1.08)", 0.7], "none"), 560],
    chop: [T("none", ["rotate(-34deg) translateY(-12%)", 0.45], ["rotate(24deg) translateY(6%)", 0.62], ["rotate(18deg)", 0.76], "none"), 700],
    shout: [T("none", ["scale(1.2) rotate(-6deg)", 0.2], ["scale(1.06) rotate(4deg)", 0.35], ["scale(1.24) rotate(-6deg)", 0.5], ["scale(1.04)", 0.75], "none"), 640],
    drip: [T("none", ["translateY(-10%) scaleY(1.1)", 0.4], ["translateY(8%) scaleY(.9)", 0.6], "none"), 700],
    pop: [T("none", ["scale(.72)", 0.3], ["scale(1.2)", 0.55], ["scale(.95)", 0.78], "none"), 560],
    tap: [T("none", ["translateY(7%)", 0.12], ["none", 0.25], ["translateY(7%)", 0.37], ["none", 0.5], ["translateY(9%) rotate(-3deg)", 0.66], "none"), 520],
    stomp: [T("none", ["translateY(-30%) rotate(-10deg)", 0.42], ["translateY(6%) scale(1.14, .82)", 0.6], ["scale(.97, 1.04)", 0.8], "none"), 640],
    flip: [T("none", ["perspective(600px) rotateY(180deg)", 0.5], "perspective(600px) rotateY(360deg)"), 800],
    smash: [T("none", ["translateY(-55%)", 0.45], ["translateY(8%) scale(1.22, .72)", 0.6], ["translateY(-6%) scale(.97, 1.04)", 0.78], "none"), 760],
    flash: [T("none", ["scale(1.08)", 0.3], ["scale(.94)", 0.42], "none"), 560],
    jiggle: [T("none", ["rotate(7deg)", 0.14], ["rotate(-7deg)", 0.28], ["rotate(7deg)", 0.42], ["rotate(-7deg)", 0.56], ["scale(1.1)", 0.8], "none"), 600],
    pour: [T("none", ["rotate(-26deg) translateY(-8%)", 0.4], ["rotate(-20deg)", 0.7], "none"), 900],
    print: [T("none", ["translateX(3%)", 0.12], ["translateX(-3%)", 0.24], ["translateX(3%)", 0.36], ["translateX(-3%)", 0.48], ["translateY(-8%) scale(1.05)", 0.75], "none"), 620],
    reel: [T("none", ["rotate(-5deg) translateY(-3%)", 0.25], ["rotate(5deg)", 0.5], ["rotate(-5deg) translateY(-3%)", 0.75], "none"), 640],
    twist: [T("none", ["rotate(120deg)", 0.5], ["rotate(100deg)", 0.65], "none"), 900],
    clapper: [T("none", ["rotate(-12deg) scale(1.05)", 0.4], ["rotate(3deg) scale(1.02, .94)", 0.52], "none"), 560],
    drum: [T("none", ["scale(1.08, .9)", 0.15], ["none", 0.3], ["scale(1.08, .9)", 0.45], ["translateY(-8%)", 0.7], "none"), 560],
    sweep: [T("none", ["rotate(-20deg) translateX(-10%)", 0.3], ["rotate(20deg) translateX(10%)", 0.6], "none"), 720],
    pull: [T("none", ["translateY(-14%)", 0.35], ["translateY(-10%) rotate(5deg)", 0.5], ["translateY(4%) scale(1.06, .95)", 0.75], "none"), 700],
    tip: [T("none", ["translateY(-30%) rotate(-24deg)", 0.4], ["translateY(-26%) rotate(-18deg)", 0.6], "none"), 900],
    tilt: [T("none", ["rotate(-11deg)", 0.3], ["rotate(9deg)", 0.6], ["rotate(-3deg)", 0.82], "none"), 900],
    spring: [T("none", ["scaleX(1.32) scaleY(.9)", 0.25], ["scaleX(.8) scaleY(1.06)", 0.45], ["scaleX(1.12)", 0.65], ["scaleX(.95)", 0.82], "none"), 760],
    swoop: [T("none", ["translate(-14%, -18%) rotate(-28deg)", 0.35], ["translate(12%, 10%) rotate(26deg)", 0.65], "none"), 760],
    iron: [T("none", ["translateX(-20%)", 0.3], ["translateX(20%)", 0.7], "none"), 900],
    paint: [T("none", ["translateY(-16%)", 0.25], ["translateY(14%)", 0.5], ["translateY(-10%)", 0.75], "none"), 800],
    beam: [T("none", ["rotate(-22deg)", 0.3], ["rotate(14deg)", 0.7], "none"), 1000],
    ring: [T("none", ["rotate(-8deg)", 0.1], ["rotate(8deg)", 0.2], ["rotate(-8deg)", 0.3], ["rotate(8deg)", 0.4], ["rotate(-8deg)", 0.5], ["rotate(8deg)", 0.6], ["translateY(-10%)", 0.8], "none"), 620],
    roll: [T("none", ["translateX(16%) rotate(24deg)", 0.35], ["translateX(-12%) rotate(-18deg)", 0.7], "none"), 900],
    tumble: [T("none", ["translateY(-40%) rotate(200deg)", 0.45], ["translateY(4%) rotate(350deg) scale(1.08, .9)", 0.75], "rotate(360deg)"), 800],
  };
  const act = (img, t, loop) => { const [f, d] = MOVES[t.move] || MOVES.bounce; return move(img, f, { duration: d, easing: "ease-in-out", iterations: loop ? Infinity : 1 }); };

  /* ---------- Otto ---------- */
  const otto = (extra = "") => {
    const img = (n) => el("img", { class: `otto-${n}`, src: `${ROOT}assets/img/otto-${n}.webp`, width: "784", height: "870", alt: "" });
    return el("span", { class: `otto-in ${extra}`, "aria-hidden": "true" }, img("lid"), img("body"), img("closed"));
  };
  const chomp = async (o) => {
    if (still.matches || document.hidden) return; // nobody is watching, so skip the show
    const lid = $(".otto-lid", o);
    lid.getAnimations().forEach((a) => a.cancel());
    await over(lid, [{ transform: "none" }, { transform: "translateY(21%) scale(1, .9)" }], { duration: 130, easing: "ease-in" });
    o.classList.add("shut");
    await over(o, [{ transform: "none" }, { transform: "scale(1.08, .88)" }, { transform: "scale(.96, 1.05)" }, { transform: "scale(1.05, .93)" }, { transform: "scale(.98, 1.03)" }, { transform: "none" }], { duration: 620, easing: "ease-in-out" });
    o.classList.remove("shut");
    lid.animate([{ transform: "translateY(21%) scale(1, .9)" }, { transform: "translateY(-9%)", offset: 0.45 }, { transform: "translateY(2%)", offset: 0.75 }, { transform: "none" }], { duration: 460, easing: OUT });
  };

  /* ---------- What kind of file is it? ---------- */
  const kinds = (f) => {
    const e = Kit.ext(f.name); const t = f.type || ""; const k = [];
    if (/^(dxf|dwg)$/.test(e)) k.push("drawing"); if (/^(db|db3|sqlite|sqlite3|s3db)$/.test(e)) k.push("database");
    if ((/^image\//.test(t) && !/dxf|dwg|autocad/.test(t + e)) || /^(jpe?g|png|webp|gif|bmp|svg|avif|ico|hei[cf])$/.test(e)) k.push("image");
    if (t === "application/pdf" || e === "pdf") k.push("pdf");
    if (/^audio\//.test(t) || /^(mp3|wav|m4a|aac|ogg|flac|opus)$/.test(e)) k.push("audio");
    if (/^video\//.test(t) || /^(mp4|webm|mov|m4v|mkv|avi)$/.test(e)) k.push("video");
    if (/^(csv|tsv)$/.test(e) || t === "text/csv") k.push("csv", "text");
    if (e === "json" || t === "application/json") k.push("json", "text");
    if (/^text\//.test(t) || /^(txt|md|markdown|html?|css|js|ts|jsx|tsx|xml|svg|sql|py|log|ya?ml|ini|srt|vtt|rtf)$/.test(e)) k.push("text");
    if (/^(docx|pptx)$/.test(e)) k.push("office");
    k.push("file");
    return [...new Set(k)];
  };
  const eats = (t, f) => { const k = kinds(f); return t.takes.some((x) => k.includes(x)); };
  const nouns = { image: ["a picture", "pictures"], pdf: ["a PDF", "PDFs"], audio: ["a sound", "sounds"], video: ["a video", "videos"], csv: ["a table", "tables"], json: ["some JSON", "JSON files"], text: ["some text", "text files"], drawing: ["a DXF drawing", "DXF drawings"], database: ["a SQLite database", "SQLite databases"], office: ["a Word or PowerPoint file", "Word or PowerPoint files"], file: ["a file", "files"] };
  const accept = (t) => (t.takes.includes("file") ? "" : t.takes.map((k) => ({ image: "image/*", office: ".docx,.pptx", drawing: ".dxf,.dwg", database: ".db,.sqlite,.sqlite3,.db3", pdf: ".pdf,application/pdf", audio: "audio/*", video: "video/*", csv: ".csv,.tsv,.txt,text/csv", json: ".json,.txt,application/json", text: "text/*,.md,.json,.csv,.js,.ts,.sql,.svg,.xml,.log,.yml,.yaml,.srt" })[k]).join(","));

  let held = [];      // files Otto is holding
  let now = null;     // the tool on the bench
  const spec = {};    // what each tool.js told us
  window.Workshop = { get now() { return now; }, tool: (id, s) => { spec[id] = s; }, held: () => held, open: (id) => go(id), specs: spec };

  const pick = (acceptText, multiple = true) => new Promise((ok) => {
    const i = $("#file"); i.value = ""; i.accept = acceptText || ""; i.multiple = multiple;
    i.onchange = () => ok([...i.files]); i.oncancel = () => ok([]);
    i.click();
  });

  /* ---------- Home ---------- */
  const home = $("#home"); const bench = $("#bench");
  const homeOtto = $("#otto");
  const rank = (t, files) => { const main = kinds(files[0])[0]; const at = t.takes.indexOf(main); return (at < 0 ? 9 : at) + (t.least && files.length < t.least ? 5 : 0) + (t.takes.includes("file") ? 4 : 0); };
  const matches = (files) => all.filter((t) => !t.own && files.some((f) => eats(t, f))).map((t, i) => [rank(t, files), i, t]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);

  const describe = (files) => {
    const k = kinds(files[0])[0]; const same = files.every((f) => kinds(f)[0] === k);
    return files.length === 1 ? nouns[k][0] : `${files.length} ${same ? nouns[k][1] : "files"}`;
  };
  const flyIn = async (files, x, y) => {
    if (still.matches || document.hidden || !homeOtto) return;
    const r = homeOtto.getBoundingClientRect(); const tx = r.left + r.width / 2; const ty = r.top + r.height * 0.42;
    const flights = files.slice(0, 7).map((f, i) => {
      const isPic = kinds(f)[0] === "image" && f.size < 2e7;
      const c = el("div", { class: "morsel" }, isPic ? el("img", { src: URL.createObjectURL(f), alt: "" }) : el("b", {}, (Kit.ext(f.name) || "txt").slice(0, 4)));
      c.style.left = `${x + (i - Math.min(files.length, 7) / 2) * 26}px`; c.style.top = `${y}px`;
      document.body.append(c);
      const dx = tx - x - (i - Math.min(files.length, 7) / 2) * 26; const dy = ty - y;
      return over(c, [
        { transform: "translate(-50%, -50%) scale(.6) rotate(0deg)", opacity: 0, easing: OUT },
        { transform: "translate(-50%, -50%) scale(1) rotate(-6deg)", opacity: 1, offset: 0.25, easing: "cubic-bezier(.4, 0, .9, .6)" },
        { transform: `translate(calc(-50% + ${dx * 0.7}px), calc(-50% + ${dy - 190}px)) scale(.9) rotate(${i % 2 ? 40 : -40}deg)`, opacity: 1, offset: 0.65, easing: "cubic-bezier(.4, 0, 1, .7)" },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.2) rotate(${i % 2 ? 160 : -160}deg)`, opacity: 1 },
      ], { duration: 780, delay: i * 90, fill: "both" }).then(() => c.remove());
    });
    await Promise.all(flights);
    await chomp(homeOtto);
  };
  const showPicks = (burst) => {
    const list = matches(held);
    home.dataset.state = "full";
    $("#home-title").textContent = held.length > 1 ? `Yum. ${describe(held)}.` : `Yum, ${describe(held)}.`;
    $("#home-line").textContent = "Now pick a tool. Otto starts straight away.";
    $("#holding").replaceChildren(...held.slice(0, 4).map((f) => el("span", {}, f.name.length > 34 ? `${f.name.slice(0, 22)}…${f.name.slice(-9)}` : f.name, " ", el("small", {}, size(f.size)))), held.length > 4 ? el("span", {}, `and ${held.length - 4} more`) : "");
    const picks = $("#picks");
    picks.replaceChildren(...list.map((t) => el("li", {}, el("a", { href: `#${t.id}`, "data-tool": t.id }, el("img", { src: icon(t), width: "320", height: "320", alt: "" }), el("strong", {}, t.name), el("span", {}, t.line)))));
    if (burst && !still.matches) {
      const o = homeOtto.getBoundingClientRect(); const ox = o.left + o.width / 2; const oy = o.top + o.height * 0.4;
      $$("img", picks).forEach((im, i) => {
        const r = im.getBoundingClientRect(); const dx = ox - r.left - r.width / 2; const dy = oy - r.top - r.height / 2;
        im.animate([
          { transform: `translate(${dx}px, ${dy}px) scale(.1) rotate(${i % 2 ? 200 : -200}deg)`, easing: "cubic-bezier(.1, .7, .4, 1)" },
          { transform: `translate(${dx * 0.45}px, ${dy * 0.5 - 150}px) scale(1.1) rotate(${i % 2 ? 70 : -70}deg)`, offset: 0.45, easing: "cubic-bezier(.5, 0, .8, .6)" },
          { transform: "scale(1.12, .86)", offset: 0.82, easing: "ease-out" },
          { transform: "none" },
        ], { duration: 760, delay: Math.min(i * 38, 700), fill: "backwards" });
      });
      $$("strong, span", picks).forEach((s) => s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 620, fill: "backwards" }));
    }
    say(`Otto has ${describe(held)}. ${many(list.length, "tool")} can use it.`);
  };
  const feed = async (files, x = innerWidth / 2, y = innerHeight * 0.8) => {
    files = files.filter((f) => f && (f.size || f.type || Kit.ext(f.name)));
    if (!files.length) return;
    if (files.some((f) => !f.size)) { toast(`${files.find((f) => !f.size).name} is empty, so there’s nothing to work on.`); files = files.filter((f) => f.size); if (!files.length) return; }
    if (now) return benchFeed(files);
    held = files;
    if (home.dataset.state !== "full") scrollTo({ top: 0, behavior: still.matches ? "auto" : "smooth" });
    await flyIn(files, x, y);
    showPicks(true);
    if (!still.matches) await pause(300);
    $("#home-title").focus({ preventScroll: true });
  };
  const empty = () => {
    held = []; home.dataset.state = "";
    $("#home-title").textContent = "Feed Otto a file."; $("#home-line").textContent = "Then pick a tool. No account, no subscription, and your files never leave your computer.";
    $("#holding").replaceChildren(); $("#picks").replaceChildren();
  };

  /* ---------- Drop, paste, keyboard ---------- */
  let depth = 0;
  addEventListener("dragenter", (e) => { if (![...(e.dataTransfer?.types || [])].includes("Files")) return; depth++; document.body.classList.add("dragging"); });
  addEventListener("dragleave", () => { if (--depth <= 0) { depth = 0; document.body.classList.remove("dragging"); } });
  addEventListener("dragover", (e) => { if ([...(e.dataTransfer?.types || [])].includes("Files")) e.preventDefault(); });
  addEventListener("drop", (e) => {
    depth = 0; document.body.classList.remove("dragging");
    const files = [...(e.dataTransfer?.files || [])]; if (!files.length) return;
    e.preventDefault(); feed(files, e.clientX, e.clientY);
  });
  const textFile = (t) => {
    const s = t.trim(); let name = "pasted.txt"; let type = "text/plain";
    if (/^[[{]/.test(s)) { try { JSON.parse(s); name = "pasted.json"; type = "application/json"; } catch { /* just text */ } }
    return new File([t], name, { type });
  };
  addEventListener("paste", (e) => {
    if (e.target.closest?.("input, textarea, [contenteditable]")) { if (![...(e.clipboardData?.files || [])].length) return; }
    const files = [...(e.clipboardData?.files || [])]; const text = e.clipboardData?.getData("text");
    if (files.length) { e.preventDefault(); feed(files); } else if (text?.trim()) feed([textFile(text)]);
  });

  /* ---------- Search ---------- */
  const words = (s) => s.toLowerCase().replace(/colour/g, "color").split(/[^a-z0-9]+/).filter(Boolean);
  const near = (a, b) => { // one small slip is fine: "comprss", "invocie"
    if (b.startsWith(a) || (a.length > 3 && b.includes(a))) return true;
    if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (a[i] && a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  };
  const search = (q) => {
    const want = words(q).filter((w) => !/^(a|an|the|to|my|into|from|for|of|in|and)$/.test(w));
    if (!want.length) return all.map((t) => ({ t }));
    return all.map((t) => {
      const nameHit = want.every((w) => words(t.name).some((x) => near(w, x)));
      const alias = t.covers.map((c) => ({ c, n: want.filter((w) => words(c).some((x) => near(w, x))).length, extra: words(c).length })).sort((a, b) => b.n - a.n || a.extra - b.extra)[0];
      const full = alias && alias.n === want.length; const hay = words(`${t.name} ${t.line} ${t.covers.join(" ")}`);
      const loose = want.every((w) => hay.some((x) => near(w, x)));
      return { t, as: full && !nameHit ? alias.c : "", score: nameHit ? 3 : full ? 2 + 1 / (alias.extra + 1) : loose ? 1 : 0 };
    }).filter((r) => r.score).sort((a, b) => b.score - a.score);
  };
  const nice = (slug) => slug.split("-").map((w) => (/^(jpg|png|webp|avif|bmp|gif|ico|pdf|csv|json|css|html|svg|qr|sql|xml|url|vat|roi|emi|uuid|jwt|exif|ascii|tsv|ean|upc|pin|iso|px|bmi|cagr|sip|roas|ctr|cpm|cpc|gcd|lcm|dpi|rem|toc)$/.test(w) ? w.toUpperCase() : w === "webp" ? "WebP" : w)).join(" ").replace(/color/g, "colour").replace(/grayscale/g, "greyscale");
  const finder = $("#finder"); const q = $("#q"); let results = [];
  const spot = ({ t, as }) => (as && !t.own ? `${t.id}/${as}` : t.id);
  const paintSearch = () => {
    results = search(q.value).slice(0, 40);
    $("#found").replaceChildren(...(results.length ? results.map(({ t, as }) => el("li", {}, el("a", { href: `#${spot({ t, as })}`, "data-tool": t.id }, el("img", { src: icon(t), width: "320", height: "320", alt: "", loading: "lazy" }), el("span", {}, el("strong", {}, t.name), as ? `Does ${nice(as)}` : t.line)))) : [el("li", { class: "none" }, "Otto looked everywhere. Try a plainer word, like “smaller” or “PDF”.")]));
    $("#found-count").textContent = q.value.trim() ? many(results.length, "tool") : `All ${all.length} tools`;
  };
  const find = () => { if (only) return; q.value = ""; paintSearch(); finder.showModal(); q.focus(); };
  if (!only) {
    q.addEventListener("input", paintSearch);
    q.addEventListener("keydown", (e) => { if (e.key === "Enter" && results[0]) { e.preventDefault(); finder.close(); go(spot(results[0])); } if (e.key === "ArrowDown") { e.preventDefault(); $("#found a")?.focus(); } });
    $("#found").addEventListener("keydown", (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const l = $$("#found a"); const i = l.indexOf(document.activeElement) + d; i < 0 ? q.focus() : l[i]?.focus(); });
    finder.addEventListener("click", (e) => { if (e.target === finder) finder.close(); });
  }
  addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && finder) { e.preventDefault(); finder.open ? finder.close() : find(); } });

  /* ---------- Little notes at the bottom ---------- */
  let toastTimer;
  const toast = (text) => {
    const t = $("#toast"); t.textContent = text; t.classList.add("up"); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("up"), 4200);
  };
  const copy = async (text, btn, label = "Copied") => {
    try { await navigator.clipboard.writeText(text); } catch {
      const a = el("textarea", { style: "position:fixed;opacity:0" }); a.value = text; document.body.append(a); a.select(); document.execCommand("copy"); a.remove();
    }
    say(label);
    if (!btn) return toast(label);
    btn.dataset.was ||= btn.textContent; btn.textContent = label; clearTimeout(btn.t); btn.t = setTimeout(() => { btn.textContent = btn.dataset.was; }, 1600);
    move(btn, [{ transform: "scale(.94)" }, { transform: "scale(1.05)" }, { transform: "none" }], 260);
  };

  /* ---------- Settings for a tool ---------- */
  // Each option: { id, type, label, value, ... , show: (o) => true }
  const form = (options, o, changed) => {
    const rows = [];
    const node = el("div", { class: "opts" }, options.map((p, n) => {
      const id = `o-${p.id}-${n}`; const set = (v, soft) => { o[p.id] = v; sync(); changed(p, soft); };
      let field; let row;
      if (p.type === "range") {
        const out = el("output", { for: id }); const f = el("input", { type: "range", id, min: String(p.min), max: String(p.max), step: String(p.step || 1) });
        const paint = () => { f.value = o[p.id]; out.textContent = p.say ? p.say(+o[p.id]) : `${o[p.id]}${p.unit || ""}`; f.style.setProperty("--at", `${((o[p.id] - p.min) / (p.max - p.min)) * 100}%`); };
        f.addEventListener("input", () => { o[p.id] = +f.value; paint(); set(+f.value, true); }); paint();
        row = el("div", { class: "opt" }, el("label", { for: id }, p.label, out), f); row.paint = paint;
      } else if (p.type === "pick") {
        const name = `${id}-g`;
        field = el("div", { class: "chips" }, p.of.map(([v, l]) => { const i = el("input", { type: "radio", name, value: String(v) }); i.checked = v === o[p.id]; i.addEventListener("change", () => set(v)); i.v = v; return el("label", { class: "chip" }, i, el("span", {}, l)); }));
        row = el("fieldset", { class: "opt" }, el("legend", {}, p.label), field); row.paint = () => $$("input", field).forEach((i) => { i.checked = i.v === o[p.id]; });
      } else if (p.type === "select") {
        const s = el("select", { id }, (p.of[0]?.[2] ? [...new Set(p.of.map((x) => x[2]))].map((g) => el("optgroup", { label: g }, p.of.filter((x) => x[2] === g).map(([v, l]) => el("option", { value: String(v) }, l)))) : p.of.map(([v, l]) => el("option", { value: String(v) }, l)))); s.value = String(o[p.id]);
        s.addEventListener("change", () => set(p.of.find((x) => String(x[0]) === s.value)[0]));
        row = el("div", { class: "opt" }, el("label", { for: id }, p.label), s); row.paint = () => { s.value = String(o[p.id]); };
      } else if (p.type === "toggle") {
        const c = el("input", { type: "checkbox", role: "switch", id }); c.checked = !!o[p.id]; c.addEventListener("change", () => set(c.checked));
        row = el("div", { class: "opt opt-toggle" }, el("label", { for: id }, el("span", {}, p.label, p.hint ? el("small", {}, p.hint) : ""), c)); row.paint = () => { c.checked = !!o[p.id]; };
      } else if (p.type === "button") {
        row = el("div", { class: "opt" }, el("button", { type: "button", class: "btn btn-quiet wide", onclick: () => { p.press?.(o); rows.forEach((r) => r[1].paint?.()); sync(); changed(p); } }, p.label));
      } else if (p.type === "area") {
        const a = el("textarea", { id, rows: String(p.rows || 4), placeholder: p.hint || "", spellcheck: "false" }); a.value = o[p.id] ?? ""; a.addEventListener("input", () => set(a.value, true));
        row = el("div", { class: "opt" }, el("label", { for: id }, p.label), a); row.paint = () => { a.value = o[p.id]; };
      } else {
        const i = el("input", { type: { colour: "color", number: "number", date: "date", time: "time", datetime: "datetime-local", secret: "password" }[p.type] || "text", id, placeholder: p.hint || "", min: p.min != null ? String(p.min) : null, max: p.max != null ? String(p.max) : null, step: p.type === "number" ? String(p.step || "any") : null, autocomplete: p.type === "secret" ? "new-password" : "off", spellcheck: "false", inputmode: p.type === "number" ? "decimal" : null });
        i.value = o[p.id] ?? ""; i.addEventListener("input", () => set(p.type === "number" ? (i.value === "" ? null : +i.value) : i.value, true));
        const box = p.unit ? el("span", { class: "with-unit" }, i, el("span", {}, p.unit)) : i;
        row = el("div", { class: `opt ${p.type === "colour" ? "opt-colour" : ""}` }, el("label", { for: id }, p.label), box); row.paint = () => { if (document.activeElement !== i) i.value = o[p.id] ?? ""; };
      }
      if (p.half) row.classList.add("half");
      rows.push([p, row]); return row;
    }));
    const sync = () => rows.forEach(([p, r]) => { r.hidden = !!p.show && !p.show(o); });
    sync();
    node.refresh = () => { rows.forEach(([, r]) => r.paint?.()); sync(); };
    return node;
  };

  /* ---------- The bench ---------- */
  let session = 0; // goes up whenever old work should be ignored
  let urls = [];
  const link = (b) => { const u = URL.createObjectURL(b); urls.push(u); return u; };
  const clearUrls = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; };
  class Stop extends Error {}

  const samples = async (name) => {
    await Kit.script(`${ROOT}workshop/samples.js`);
    return Promise.all([name].flat().map((n) => window.Samples[n]()));
  };

  // "#calculator/bmi-calculator" opens a tool with one of its jobs already picked.
  const go = (id) => { if (location.hash === `#${id}`) route(); else location.hash = id; };
  const route = async () => {
    const [id, job] = decodeURIComponent(location.hash.slice(1)).split("/"); const start = document.body.dataset.tool || "";
    const want = byId[id] ? id : id === "home" || id === "shelves" || !start ? "" : start;
    if (finder?.open) finder.close();
    if (!want) {
      if (now) { leave(); }
      home.hidden = false; $$(".home-only").forEach((s) => { s.hidden = false; }); bench.hidden = true; document.title = document.body.dataset.title;
      document.body.style.removeProperty("--room");
      if (held.length) showPicks(false);
      if (id === "shelves" || id.startsWith("room-")) { await pause(); document.getElementById(id)?.scrollIntoView(); }
      return;
    }
    if (byId[want].own) { location.href = `${ROOT}tools/${want}/index.html`; return; }
    if (now?.id === want && (!job || now.job === job)) return;
    if (now) leave();
    await put(byId[want], job);
  };
  const leave = () => { session++; now?.quit?.(); now?.edit?.quit?.(); now = null; clearUrls(); };

  const put = async (t, job) => {
    const mine = ++session;
    home.hidden = true; $$(".home-only").forEach((s) => { s.hidden = true; }); bench.hidden = false;
    now = { id: t.id, t, job };
    document.title = `${t.name}: free, in your browser`;
    bench.dataset.room = t.room;
    const recent = [t.id, ...store.read("recent", []).filter((x) => x !== t.id)].slice(0, 6); store.write("recent", recent);
    const img = el("img", { class: "bench-icon", src: icon(t), width: "320", height: "320", alt: "" });
    const title = el("h1", { tabindex: "-1", id: "bench-title" }, t.name);
    const stage = el("div", { class: "stage", id: "stage" }); const panel = el("div", { class: "panel", id: "panel" });
    bench.replaceChildren(el("div", { class: "wrap" },
      el("div", { class: "bench-top" },
        el("button", { class: "icon-btn", type: "button", "aria-label": `Poke the ${t.name}`, onclick: () => act(img, t) }, img),
        el("div", { class: "bench-name" }, title, el("p", { class: "lede" }, t.line)),
        only ? "" : el("a", { class: "btn btn-quiet", href: "#home" }, held.length ? "Pick another tool" : "All tools")),
      el("div", { class: "work" }, stage, panel),
      home3(t)));
    scrollTo(0, 0); act(img, t); title.focus({ preventScroll: true });
    try { if (!spec[t.id]) await Kit.script(`${ROOT}tools/${t.id}/tool.js`); } catch (e) { return trouble(stage, e); }
    if (mine !== session) return;
    const s = spec[t.id]; now.s = s; now.stage = stage; now.panel = panel; now.img = img;
    // Remember settings, but never anything secret or typed in private.
    const o = {}; const kept = store.read(`set:${t.id}`, {});
    for (const p of s.options || []) if (p.id) { const v = typeof p.value === "function" ? p.value() : p.value; const k = kept[p.id]; o[p.id] = k !== undefined && typeof k === typeof v && p.keep !== false && !["secret", "area", "text", "date", "datetime"].includes(p.type) && (!p.of || p.of.some((x) => x[0] === k)) ? k : v; }
    if (job && s.jobs && Object.hasOwn(s.jobs, job)) Object.assign(o, s.jobs[job]);
    now.o = o; now.remember = () => { const save = {}; for (const p of s.options || []) if (p.id && p.keep !== false && !["secret", "area", "text", "date", "datetime"].includes(p.type)) save[p.id] = o[p.id]; store.write(`set:${t.id}`, save); };
    if (s.mount) { panel.hidden = true; bench.querySelector(".work").classList.add("solo"); now.quit = s.mount(stage, api(t)); if (now.quit?.feed) now.setFiles = now.quit.feed; return; }
    if (t.live) return live(t, s, o);
    const files = held.filter((f) => eats(t, f));
    if (files.length || t.optional) return withFiles(files);
    askFile();
  };
  const api = (t) => ({ el, act: () => act(now?.img, t), toast, copy, say, still, form, link, take: (b, n) => take([{ name: n, blob: b }]), pass: (files) => { held = files.map((f) => new File([f.blob], f.name, { type: f.blob.type })); location.hash = "home"; } });

  // Empty bench: ask for a file, or offer a sample.
  const askFile = () => {
    const { t, s, stage, panel } = now; panel.hidden = true; $(".work", bench).classList.add("solo");
    const what = t.takes.includes("file") ? "any file" : [...t.takes].map((k) => nouns[k][t.many ? 1 : 0]).join(" or ");
    const o = otto(); const drop = el("button", { class: "drop", type: "button", onclick: async () => benchFeed(await pick(accept(t), !!t.many)) }, el("span", { class: "drop-otto" }, o), el("span", { class: "drop-words" }, el("strong", {}, `Drop ${what} here`), el("span", {}, "or click to choose. It stays on your computer.")));
    stage.replaceChildren(drop, el("div", { class: "drop-more" }, s.sample ? el("button", { class: "link", type: "button", onclick: async (e) => { e.target.disabled = true; try { benchFeed(await samples(s.sample)); } catch (x) { trouble(stage, x); } } }, "No file handy? Use ours") : "", s.folder ? el("button", { class: "link", type: "button", onclick: () => { const i = el("input", { type: "file" }); i.webkitdirectory = true; i.onchange = () => { const f = [...i.files].filter((x) => x.size); f.length ? benchFeed(f) : toast("There are no files in that folder, or they’re all empty."); }; i.click(); } }, "Choose a whole folder") : ""));
    const lid = $(".otto-lid", o); move(lid, [{ transform: "translateY(21%) scale(1, .9)" }, { transform: "translateY(-8%)", offset: 0.5 }, { transform: "none" }], { duration: 560, easing: OUT, delay: 200, fill: "backwards" });
  };
  const benchFeed = (files) => {
    if (!files.length) return;
    if (now.setFiles) return benchFeedLive(files);
    const { t, s } = now; const ok = files.filter((f) => eats(t, f));
    if (!ok.length) return toast(t.takes.length ? `${t.name} can’t use ${files[0].name}. It takes ${t.takes.map((k) => nouns[k][1]).join(" or ")}.` : `${t.name} doesn’t need a file.`);
    if (t.live && s.input) return now.fill(ok[0]);
    held = t.many && now.files?.length && !now.done ? [...now.files, ...ok] : ok;
    withFiles(held);
  };

  const withFiles = async (files) => {
    const mine = ++session; const { t, s, o, stage, panel } = now;
    if (!t.many && files.length > 1) { toast(`${t.name} takes one at a time, so it’s using ${files[0].name}.`); files = files.slice(0, 1); }
    now.files = files; now.done = false; now.edit = null; held = files.length ? files : held;
    panel.hidden = false; $(".work", bench).classList.remove("solo");
    const button = el("button", { class: "btn btn-lg wide", type: "button", id: "go", onclick: () => work(true) }, t.verb);
    const auto = !s.stage && !s.wait;
    const optionForm = form(s.options || [], o, (p, soft) => {
      now.remember();
      if (now.edit?.changed) now.edit.changed(o, p);
      if (now.done || (auto && !now.busy)) { clearTimeout(now.later); now.later = setTimeout(() => work(false), soft ? 380 : 60); }
      else if (now.busy && auto) { clearTimeout(now.later); now.later = setTimeout(() => work(false), 380); }
    });
    now.form = optionForm;
    panel.replaceChildren(
      files.length ? el("div", { class: "in" }, el("p", {}, files.length === 1 ? files[0].name : many(files.length, "file"), " ", el("small", {}, size(files.reduce((a, f) => a + f.size, 0)))), el("button", { class: "link", type: "button", onclick: async () => { const f = await pick(accept(t), !!t.many); if (f.length) { now.done = true; benchFeed(f); } } }, "Change"), t.many ? el("button", { class: "link", type: "button", onclick: async () => { const f = (await pick(accept(t), true)).filter((x) => eats(t, x)); if (f.length) withFiles([...now.files, ...f]); } }, "Add more") : "") : "",
      optionForm, el("div", { class: "take", id: "take" }, button));
    if (t.optional && !files.length) panel.prepend(el("div", { class: "in" }, el("p", {}, s.noFile || "No picture yet"), el("button", { class: "link", type: "button", onclick: async () => benchFeed(await pick(accept(t), !!t.many)) }, "Add one"), s.sample ? el("button", { class: "link", type: "button", onclick: async () => benchFeed(await samples(s.sample)) }, "Use ours") : ""));
    if (t.least && files.length < t.least) {
      stage.replaceChildren(el("div", { class: "note-card" }, el("h2", {}, `That’s one. It needs ${t.least === 2 ? "a friend" : t.least}.`), el("p", {}, `${t.name} works on ${t.least} files or more.`), el("button", { class: "btn", type: "button", onclick: async () => { const f = (await pick(accept(t), true)).filter((x) => eats(t, x)); if (f.length) withFiles([...now.files, ...f]); } }, "Add more")));
      button.hidden = true; return;
    }
    if (s.stage) {
      stage.replaceChildren(el("p", { class: "wait" }, "Opening…"));
      try {
        const host = el("div", { class: "edit" }); const e = await s.stage(host, files, o, { ...api(t), changed: () => { now.done = false; }, refresh: () => optionForm.refresh(), alive: () => mine === session });
        if (mine !== session) return; now.edit = e || {}; now.editor = host; stage.replaceChildren(host); now.edit.shown?.();
      } catch (x) { if (mine === session) trouble(stage, x); }
      return;
    }
    if (s.wait) { stage.replaceChildren(el("div", { class: "note-card" }, el("h2", {}, s.wait), s.waitLine ? el("p", {}, s.waitLine) : "")); return; }
    work(true);
  };

  /* ---------- The working scene: a belt, the tool, and Otto catching ---------- */
  const scene = (t, files, cancel) => {
    const card = (f) => { const pic = f && kinds(f)[0] === "image" && f.size < 1.5e7; return el("i", { class: "parcel" }, pic ? el("img", { src: link(f), alt: "" }) : el("b", {}, (f ? Kit.ext(f.name) || "txt" : "new").slice(0, 4))); };
    const tool = el("img", { class: "scene-tool", src: icon(t), width: "320", height: "320", alt: "" }); const o = otto();
    const fill = el("i", { class: "belt-fill" }); const num = el("b", { class: "scene-num" }, "0%"); const line = el("span", { class: "scene-line" }, t.jokes[0] || "Working"); const detail = el("small", {});
    const belt = el("div", { class: "belt", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": "0", "aria-label": "Progress" }, fill);
    const floor = el("div", { class: "scene-floor", "aria-hidden": "true" }, tool, el("div", { class: "scene-otto" }, o));
    const node = el("div", { class: "scene" }, floor, belt, el("div", { class: "scene-info" }, num, el("div", {}, line, detail), el("button", { class: "btn btn-quiet", type: "button", onclick: cancel }, "Stop")));
    let shown = 0; let goal = 0; let on = true; const loop = act(tool, t, true); let joke = 0;
    const jokes = setInterval(() => { if (t.jokes.length > 1) { line.textContent = t.jokes[++joke % t.jokes.length]; move(line, [{ transform: "translateY(60%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 240, easing: OUT }); } }, 1900);
    const list = files.length ? files : [null]; let n = 0;
    const send = () => {
      if (!on || still.matches || !floor.isConnected) return;
      const f = list[n++ % list.length]; const w = floor.offsetWidth; const mid = tool.offsetLeft + tool.offsetWidth / 2; const end = $(".scene-otto", node).offsetLeft + $(".scene-otto", node).offsetWidth / 2;
      const a = card(f); a.classList.add("on-belt"); floor.prepend(a);
      a.animate([{ transform: "translateX(-120%) rotate(-3deg)" }, { transform: `translateX(${mid - 34}px) rotate(3deg)`, offset: 0.9 }, { transform: `translateX(${mid - 34}px) scale(.2)` }], { duration: 900, easing: "linear" }).finished.then(() => {
        a.remove(); if (!on || !floor.isConnected) return;
        const b = card(f); b.classList.add("on-belt", "is-done"); floor.prepend(b); const d = end - mid;
        b.animate([{ transform: `translateX(${mid - 34}px) scale(.2)`, easing: OUT }, { transform: `translateX(${mid + d * 0.35}px) translateY(-6px) scale(1.05)`, offset: 0.4 }, { transform: `translateX(${mid + d * 0.62}px) translateY(-120px) rotate(60deg)`, offset: 0.72, easing: "ease-in" }, { transform: `translateX(${end - 34}px) translateY(-70px) scale(.35) rotate(150deg)` }], { duration: 760, easing: "ease-out" }).finished.then(() => { b.remove(); move(o, [{ transform: "none" }, { transform: "scale(1.06, .92)" }, { transform: "none" }], 220); }, () => {});
      }, () => {});
    };
    setTimeout(send, 30); const sends = setInterval(send, 620);
    const tick = () => { if (!on) return; shown += (goal - shown) * 0.14; if (goal - shown < 0.004) shown = goal; fill.style.transform = `scaleX(${shown})`; const p = Math.round(shown * 100); num.textContent = `${p}%`; belt.setAttribute("aria-valuenow", p); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    return {
      node, set: (p, d) => { goal = clamp(p, goal, 1); if (d) detail.textContent = d; },
      end: async (good) => { if (good && !still.matches) { goal = 1; await pause(260); } on = false; loop?.cancel(); clearInterval(jokes); clearInterval(sends); if (good && node.isConnected) await chomp(o); },
      stop: () => { on = false; loop?.cancel(); clearInterval(jokes); clearInterval(sends); },
    };
  };

  const trouble = (host, e, again) => {
    console.warn(e);
    const known = e instanceof Error && !(e instanceof TypeError || e instanceof ReferenceError || e instanceof RangeError || e instanceof DOMException);
    const o = otto(); o.classList.add("shut");
    host.replaceChildren(el("div", { class: "oops", role: "alert" }, el("span", { class: "oops-otto" }, o), el("div", {}, el("h2", {}, "That didn’t work."), el("p", {}, known ? e.message : "Something in this tool tripped over that file. Your file is fine, and nothing left your computer. Try another file or different settings."), again ? el("button", { class: "btn", type: "button", onclick: again }, "Try again") : "")));
    move(o, [{ transform: "none" }, { transform: "rotate(-5deg)" }, { transform: "rotate(5deg)" }, { transform: "rotate(-3deg)" }, { transform: "none" }], 460);
  };

  const work = async (show) => {
    clearTimeout(now.later);
    const mine = ++session; const { t, s, o, stage, files } = now; const button = $("#go");
    let values = {};
    try { values = (await now.edit?.values?.()) || {}; } catch (e) { return toast(e.message); }
    now.busy = true; const started = performance.now();
    const back = () => { session++; now.busy = false; if (now.editor) { stage.replaceChildren(now.editor); now.edit?.shown?.(); $("#take").replaceChildren(button || goButton()); } else stage.replaceChildren(el("div", { class: "note-card" }, el("h2", {}, "Stopped."), el("p", {}, "Nothing was saved."), el("button", { class: "btn", type: "button", onclick: () => work(true) }, t.verb))); };
    const sc = show ? scene(t, files, back) : null;
    if (sc) { stage.replaceChildren(sc.node); $("#take").replaceChildren(); if (innerWidth < 900) stage.scrollIntoView({ block: "start", behavior: still.matches ? "auto" : "smooth" }); } else stage.classList.add("again");
    const check = () => { if (mine !== session) throw new Stop(); };
    const job = { check, rerun: () => { if (t.least && files.length < t.least) withFiles(files); else work(false); }, progress: (p, d) => { check(); sc?.set(p, d); }, each: async (list, fn) => { const out = []; for (let i = 0; i < list.length; i++) { check(); sc?.set(i / list.length, list.length > 1 ? `${i + 1} of ${list.length}` : ""); await pause(); out.push(await fn(list[i], i, (p) => { check(); sc?.set((i + p) / list.length); })); } return out; } };
    try {
      await pause(20);
      const r = await s.run(files, { ...o, ...values }, job); check();
      if (sc) { sc.set(0.96); if (!still.matches && !document.hidden) { const left = 1500 - (performance.now() - started); if (left > 0) await pause(left); } check(); await sc.end(true); check(); }
      stage.classList.remove("again"); now.busy = false; now.done = !now.editor; now.result = r;
      const node = await outcome(r, files, s); check();
      stage.replaceChildren(node); if (sc) arrive(node);
      takeBar(r); if (sc) say(`Done. ${(r.files || []).length ? many(r.files.length, "file") : ""} ready.`);
    } catch (e) {
      sc?.stop(); if (mine !== session || e instanceof Stop) return;
      stage.classList.remove("again"); now.busy = false; now.done = !now.editor;
      trouble(stage, e, now.editor ? back : null); if (now.editor) $("#take").replaceChildren(); else $("#take").replaceChildren(goButton());
    }
  };
  const goButton = () => el("button", { class: "btn btn-lg wide", type: "button", id: "go", onclick: () => work(true) }, now.t.verb);
  const arrive = (node) => {
    $$(".pop", node).slice(0, 24).forEach((e, i) => move(e, [{ transform: "translateY(40px) scale(.7) rotate(-4deg)", opacity: 0, easing: OUT }, { transform: "translateY(-8px) scale(1.03)", opacity: 1, offset: 0.6, easing: "ease-in-out" }, { transform: "none", opacity: 1 }], { duration: 520, delay: i * 45, fill: "backwards" }));
    if (still.matches) return;
    const bits = el("div", { class: "scraps", "aria-hidden": "true" }); node.append(bits); const c = ["#ff6b1a", "#ffcf33", "#8fc6f8", "#0e1626", "#fdfeff"];
    Promise.all(Array.from({ length: 26 }, (_, i) => { const b = el("i", { style: `background:${c[i % 5]};width:${8 + Math.random() * 10}px;height:${10 + Math.random() * 14}px` }); bits.append(b); const x = (Math.random() - 0.5) * node.offsetWidth; const u = -120 - Math.random() * 220; const r = (Math.random() - 0.5) * 900; return b.animate([{ transform: "scale(.3)", easing: "cubic-bezier(.1, .7, .4, 1)" }, { transform: `translate(${x * 0.7}px, ${u}px) rotate(${r / 2}deg)`, offset: 0.35, easing: "cubic-bezier(.5, 0, .8, .6)" }, { transform: `translate(${x}px, 320px) rotate(${r}deg)`, opacity: 0 }], { duration: 1200 + Math.random() * 700, fill: "both" }).finished; })).then(() => bits.remove(), () => bits.remove());
  };

  /* ---------- Showing what came out ---------- */
  const thumb = async (f) => {
    const type = f.blob.type; const name = f.name;
    if (/^image\//.test(type)) return el("img", { class: /png|webp|gif|icon|svg/.test(type) ? "clear" : null, src: link(f.blob), alt: `Result: ${name}` });
    if (/^audio\//.test(type)) return el("audio", { src: link(f.blob), controls: true });
    if (/^video\//.test(type)) return el("video", { src: link(f.blob), controls: true, playsInline: true });
    return el("span", { class: "sheet" }, Kit.ext(name) || "file");
  };
  const compare = (before, after) => {
    const range = el("input", { type: "range", min: "0", max: "100", value: "50", "aria-label": "Slide between before and after" });
    const box = el("div", { class: "compare pop", style: "--cut:50%" }, el("img", { src: after, alt: "After" }), el("img", { class: "was", src: before, alt: "Before" }), el("i", { class: "cut" }), el("span", { class: "tag tag-a" }, "Before"), el("span", { class: "tag tag-b" }, "After"), range);
    range.addEventListener("input", () => box.style.setProperty("--cut", `${range.value}%`));
    if (!still.matches) { let i = 0; const seq = [50, 78, 24, 50]; const from = performance.now() + 500; const run = (n) => { if (!box.isConnected && n > from + 900) return; const k = clamp((n - from) / 1500, 0, 1) * 3; i = Math.min(2, Math.floor(k)); const f = k - i; const e = f * f * (3 - 2 * f); if (document.activeElement !== range) { const v = seq[i] + (seq[i + 1] - seq[i]) * e; range.value = v; box.style.setProperty("--cut", `${v}%`); if (n < from + 1500) requestAnimationFrame(run); } }; requestAnimationFrame(run); }
    return box;
  };
  const outcome = async (r, files, s) => {
    const node = el("div", { class: "out" }); const list = r.files || [];
    if (r.stats) node.append(el("dl", { class: "stats" }, r.stats.map(([k, v]) => el("div", { class: "pop" }, el("dt", {}, k), el("dd", {}, v)))));
    if (r.node) node.append(r.node);
    if (r.text != null) { const a = el("textarea", { class: "text-out pop", readonly: true, rows: "14", "aria-label": "Result", spellcheck: "false" }); a.value = r.text; if (r.mono) a.classList.add("mono"); node.append(a); }
    if (!r.quiet) {
      const pic = list.length === 1 && /^image\//.test(list[0].blob.type);
      if (pic && s.compare && files.length === 1 && kinds(files[0])[0] === "image") node.append(compare(link(files[0]), link(list[0].blob)));
      else if (pic) node.append(el("figure", { class: "one pop" }, await thumb(list[0])));
      else if (list.length === 1 && list[0].blob.type === "application/pdf") node.append(await pdfPeek(list[0]));
      else if (list.length === 1) node.append(el("figure", { class: "one pop" }, await thumb(list[0]), el("figcaption", {}, list[0].name, " ", el("small", {}, size(list[0].blob.size)))));
      else if (list.length) {
        const shown = list.slice(0, 60);
        node.append(el("ul", { class: "many" }, await Promise.all(shown.map(async (f) => el("li", { class: "pop" }, await thumb(f), el("p", {}, f.name, " ", el("small", {}, f.note || size(f.blob.size))), el("button", { class: "link", type: "button", "aria-label": `Download ${f.name}`, onclick: () => take([f]) }, "Take this one"))))));
        if (list.length > shown.length) node.append(el("p", { class: "note" }, `And ${list.length - shown.length} more. They’re all in the download.`));
      }
    }
    if (r.note) node.append(el("p", { class: "note" }, r.note));
    return node;
  };
  const pdfPeek = async (f) => {
    const box = el("div", { class: "peek" });
    try {
      const d = await Kit.pdfView(new File([f.blob], f.name), f.password); const n = Math.min(6, d.numPages);
      for (let i = 1; i <= n; i++) { const c = await Kit.pageShot(d, i, 1.5, 900); c.setAttribute("role", "img"); c.setAttribute("aria-label", `Page ${i}`); box.append(el("figure", { class: "pop" }, c)); }
      if (d.numPages > n) box.append(el("p", { class: "note" }, `and ${d.numPages - n} more pages`)); d.destroy();
    } catch { box.append(el("span", { class: "sheet pop" }, "pdf")); }
    return box;
  };
  const take = async (files, btn) => {
    try { if (files.length === 1) Kit.get(files[0].blob, files[0].name); else Kit.get(await Kit.zip(files), `${now?.id || "otto"}.zip`); } catch (e) { return toast(e.message); }
    move(btn, [{ transform: "scale(.95)" }, { transform: "scale(1.04)" }, { transform: "none" }], 280); say("Downloaded");
  };
  const takeBar = (r) => {
    const list = r.files || []; const box = $("#take"); if (!box) return; const kids = [];
    if (list.length) { const total = list.reduce((a, f) => a + f.blob.size, 0); const b = el("button", { class: "btn btn-lg btn-hot wide", type: "button", id: "download", onclick: () => take(list, b) }, list.length > 1 ? `Take all ${list.length}` : "Take it", el("small", {}, size(total))); kids.push(b); }
    if (r.text != null || r.copy) { const c = el("button", { class: `btn ${list.length ? "btn-quiet" : "btn-lg btn-hot"} wide`, type: "button", id: "copy", onclick: () => copy(r.copy ?? r.text, c) }, "Copy"); kids.push(c); }
    if (list.length === 1 && list[0].blob.type === "image/png" && window.ClipboardItem) { const c = el("button", { class: "btn btn-quiet wide", type: "button", onclick: async () => { try { await navigator.clipboard.write([new ClipboardItem({ "image/png": list[0].blob })]); c.textContent = "Copied"; setTimeout(() => { c.textContent = "Copy picture"; }, 1600); } catch { toast("Your browser didn’t allow copying. Use “Take it” instead."); } } }, "Copy picture"); kids.push(c); }
    if (now.editor) kids.push(el("button", { class: "btn btn-quiet wide", type: "button", onclick: () => { session++; now.done = false; now.stage.replaceChildren(now.editor); now.edit?.shown?.(); $("#take").replaceChildren(goButton()); } }, "Change something"));
    if (list.length && !only) kids.push(el("button", { class: "btn btn-quiet wide", type: "button", onclick: () => { held = list.map((f) => new File([f.blob], f.name, { type: f.blob.type })); go("home"); } }, "Send it to another tool"));
    box.replaceChildren(...kids);
    if (r.files?.length) move($("#download"), [{ transform: "scale(.8)" }, { transform: "scale(1.06)" }, { transform: "none" }], { duration: 380, easing: OUT });
  };

  /* ---------- Tools that answer as you type ---------- */
  const live = async (t, s, o) => {
    const { stage, panel } = now; const file = held.find((f) => eats(t, f)); let input = null; let run;
    panel.hidden = false; const later = (ms = 140) => { clearTimeout(now?.later); now.later = setTimeout(run, ms); };
    const optionForm = form(s.options || [], o, (p, soft) => { now.remember(); if (p.press && p.swing) act(now.img, t); later(soft ? 90 : 0); }); now.form = optionForm;
    const out = el("div", { class: "live-out", "aria-live": "off" });
    now.files = held.filter((f) => t.takes.includes("file") || t.takes.includes("image") ? eats(t, f) : false);
    if (s.input) {
      input = el("textarea", { class: `text-in ${s.mono ? "mono" : ""}`, rows: String(s.rows || 10), spellcheck: s.mono ? "false" : "true", placeholder: s.input, "aria-label": s.input });
      now.fill = async (f) => { if (f.size > 2e7) return toast(`${f.name} is ${size(f.size)}. That’s too long to edit here. Keep it under 20 MB.`); input.value = await f.text(); now.name = f.name; later(0); };
      input.addEventListener("input", () => { later(); });
      const bar = el("div", { class: "text-bar" }, el("button", { class: "link", type: "button", onclick: async () => { const f = await pick(accept(t), false); if (f[0]) now.fill(f[0]); } }, "Open a file"), el("button", { class: "link", type: "button", onclick: () => { input.value = typeof s.example === "function" ? s.example() : s.example; now.name = ""; later(0); } }, "Use an example"), el("button", { class: "link", type: "button", onclick: () => { input.value = ""; later(0); input.focus(); } }, "Clear"));
      stage.replaceChildren(el("div", { class: `pair ${s.wide ? "wide-pair" : ""}` }, el("div", { class: "pane" }, input, bar), out));
    } else stage.replaceChildren(out);
    panel.replaceChildren(optionForm, el("div", { class: "take", id: "take" }));
    if (!(s.options || []).length) optionForm.remove();
    if (t.takes.includes("file") || (t.optional && t.takes.length)) {
      const row = el("div", { class: "in" }); const paint = () => row.replaceChildren(el("p", {}, now.files.length ? (now.files.length === 1 ? now.files[0].name : many(now.files.length, "file")) : s.noFile || "No files yet"), el("button", { class: "link", type: "button", onclick: async () => { const f = await pick(accept(t), !!t.many); if (f.length) { now.files = f; held = f; paint(); run(); } } }, now.files.length ? "Change" : "Choose"));
      paint(); panel.prepend(row); now.fill = null; now.setFiles = (f) => { now.files = f; held = f; paint(); run(); };
    }
    let first = true;
    run = async () => {
      if (!now || now.t !== t) return; const mine = ++session; const text = input?.value ?? "";
      if (input && !text) { out.replaceChildren(el("div", { class: "blank" }, el("p", {}, s.blank || "Your result shows up here."))); $("#take").replaceChildren(); return; }
      try {
        const check = () => { if (mine !== session) throw new Stop(); };
        const r = await s.run(input ? text : now.files, o, { check, progress: check, name: now.name, still: still.matches, refresh: () => optionForm.refresh(), rerun: () => later(0), out }); if (mine !== session) return;
        const old = $(".text-out", out); const top = old?.scrollTop;
        if (r.keep) { takeBar(r); return; }
        clearUrlsLater(); out.replaceChildren(await outcome(r, now.files, s)); if (top) { const a = $(".text-out", out); if (a) a.scrollTop = top; }
        takeBar(r); if (first && !input) arrive(out.firstElementChild); first = false;
      } catch (e) {
        if (mine !== session || e instanceof Stop) return;
        out.replaceChildren(el("div", { class: "hiccup", role: "status" }, el("p", {}, e instanceof TypeError || e instanceof ReferenceError ? (console.warn(e), "Something here tripped the tool. Try changing your last edit.") : e.message))); $("#take").replaceChildren();
      }
    };
    if (input) { if (file) await now.fill(file); else { input.value = typeof s.example === "function" ? s.example() : s.example || ""; } }
    if (!input && t.takes.includes("file") && !now.files.length) { askFile(); now.liveStart = () => { panel.hidden = false; $(".work", bench).classList.remove("solo"); stage.replaceChildren(out); }; return; }
    run();
  };
  const clearUrlsLater = () => { const old = urls; urls = []; setTimeout(() => old.forEach((u) => URL.revokeObjectURL(u)), 1500); };
  // A live tool that needs files (File Renamer, QR reader) gets them here.
  const benchFeedLive = (files) => { const { t } = now; const ok = files.filter((f) => eats(t, f)); if (!ok.length) return toast(`${t.name} can’t use ${files[0].name}.`); now.liveStart?.(); now.setFiles(ok); };

  /* ---------- Take the tool home ---------- */
  const home3 = (t) => {
    const mine = el("input", { type: "radio", name: "look", value: "ours" }); mine.checked = true; const theirs = el("input", { type: "radio", name: "look", value: "theirs" });
    const app = document.body.dataset.tool === t.id ? el("button", { class: "btn", type: "button", id: "get-app", onclick: () => window.GetApp.get(t.name) }, "Download the app") : el("a", { class: "btn", href: `${ROOT}tools/${t.id}/index.html?get`, target: "_blank" }, "Download the app"); // each tool has its own page, and that page is what becomes the app
    const inApp = window.GetApp?.inApp && document.body.dataset.tool === t.id;
    const dl = el("button", { class: "link", type: "button", onclick: () => pack(t, dl) }, "Take the files"); const ag = el("button", { class: "btn btn-agent", type: "button", onclick: async () => { const text = await forAgent(t, theirs.checked); if (text) copy(text, ag, "Copied. Paste it to your agent"); } }, "Copy for your agent");
    return el("section", { class: "keep-it", "aria-labelledby": "keep-title" }, el("h2", { id: "keep-title" }, "Keep this tool"),
      el("div", { class: "ways" },
        el("div", {}, el("h3", {}, "Use it here"), el("p", {}, "You are. No account, no subscription, no upload, no watermark and no daily limit.")),
        el("div", {}, el("h3", {}, "Run it on your computer"), el("p", {}, only ? "That’s this copy. It works with no internet at all." : inApp ? "That’s this app. It works with no internet too." : "Get it as an app, with its own icon and window. It opens from our site, on Windows or Mac, and works with no internet too."), only ? "" : el("div", { class: "get" }, inApp || !window.GetApp || location.protocol === "file:" ? "" : app, dl)),
        el("div", {}, el("h3", {}, "Give it to your AI agent"), el("p", {}, "Paste the code into Claude Code or Codex. It looks at your computer, picks the simplest setup that works and builds it your way."), el("div", { class: "chips" }, el("label", { class: "chip" }, mine, el("span", {}, "Our design")), el("label", { class: "chip" }, theirs, el("span", {}, "My design"))), ag)),
      el("p", { class: "small" }, "Free to use, change and share. Just don’t sell it. ", el("a", { href: `${ROOT}tools/${t.id}/LICENSE.txt` }, "Licence"), " and ", el("a", { href: `${ROOT}tools/${t.id}/CREDITS.txt` }, "Credits"), t.libs.length ? ". This tool is built on other people’s work, and they’re all listed there." : ""));
  };
  const read = async (path, as = "text") => { const r = await fetch(ROOT + path); if (!r.ok) throw new Error(path); return as === "text" ? r.text() : new Uint8Array(await r.arrayBuffer()); };
  const localCopy = () => { if (location.protocol !== "file:") return false; toast("You already have it. This page is running from a folder on your computer."); return true; };
  const LIBFILES = { "pdf-lib": ["pdf-lib.min.js", "licenses/pdf-lib.txt", "licenses/culori.txt", "licenses/fflate.txt", "licenses/node-html-better-parser.txt", "licenses/html-entities.txt", "licenses/tslib.txt"], pdfjs: ["pdf.min.js", "pdf.worker.min.js", "licenses/pdfjs.txt"], fflate: ["fflate.js", "licenses/fflate.txt"], mp4: ["mp4-muxer.js", "licenses/mp4-muxer.txt"], gifenc: ["gifenc.js", "licenses/gifenc.txt"], qrcode: ["qrcode.js", "licenses/qrcode-generator.txt"], jsqr: ["jsQR.js", "licenses/jsqr.txt"], marked: ["marked.umd.js", "licenses/marked.txt"], barcode: ["JsBarcode.all.min.js", "licenses/jsbarcode.txt"], upng: ["UPNG.js", "pako.min.js", "licenses/upng.txt", "licenses/pako.txt"], yaml: ["js-yaml.js", "licenses/js-yaml.txt"], sql: ["sql-wasm-inline.js", "licenses/sql-js.txt"] };
  // Every file one tool needs to run by itself.
  const parts = (t) => {
    // Results with more than one file are zipped, and PDFs are previewed, so those parts always go along.
    const libs = new Set([...t.libs, "fflate", ...(t.libs.includes("pdf-lib") ? ["pdfjs"] : [])]); const ours = [spec[t.id]?.sample].flat(); if (ours.some((x) => /^pdf/.test(x))) { libs.add("pdf-lib"); libs.add("pdfjs"); } // our samples are made on the spot
    return [...new Set([`tools/${t.id}/index.html`, `tools/${t.id}/tool.js`, `tools/${t.id}/icon.webp`, `tools/${t.id}/LICENSE.txt`, `tools/${t.id}/CREDITS.txt`, "workshop/shop.css", "workshop/shop.js", "workshop/kit.js", "workshop/list.js", "workshop/samples.js", "assets/fonts/Gabarito.woff2", "assets/fonts/Onest.woff2", "assets/fonts/Gabarito-OFL.txt", "assets/fonts/Onest-OFL.txt", "assets/img/otto-lid.webp", "assets/img/otto-body.webp", "assets/img/otto-closed.webp", "assets/logo/mark.svg", ...[...libs].flatMap((l) => LIBFILES[l].map((f) => `workshop/vendor/${f}`))])];
  };
  const steps = () => window.Shelf.setup.map((s, i) => `${i + 1}. ${s}`).join("\n");
  const pack = async (t, btn) => {
    if (localCopy()) return;
    btn.disabled = true; btn.dataset.was ||= btn.textContent; btn.textContent = "Packing…";
    try {
      const files = await Promise.all(parts(t).map(async (p) => {
        let d = await read(p, "bytes");
        if (p.endsWith("index.html")) d = new TextEncoder().encode(new TextDecoder().decode(d).replace("<body ", `<body data-only="${t.id}" `).replace(/<!-- SITE:START -->[\s\S]*?<!-- SITE:END -->/g, ""));
        return { name: p, blob: new Blob([d]) };
      }));
      files.push({ name: `Open ${t.name}.html`, blob: new Blob([`<!doctype html><meta charset="utf-8"><title>${esc(t.name)}</title><meta http-equiv="refresh" content="0;url=tools/${t.id}/index.html"><a href="tools/${t.id}/index.html">Open ${esc(t.name)}</a>`]) }, { name: "READ ME.txt", blob: new Blob([`${t.name}\n${t.line}\n\nDouble-click "Open ${t.name}.html". That's all. It works with no internet.\nTo put it on your desktop, right-click that file and make a shortcut.\n\nOr give this folder to your AI agent, such as Claude Code or Codex, and ask it to put the tool on your desktop.\n\nFor the agent:\n${steps()}\n\nThe tool itself is in tools/${t.id}/tool.js. Shared helpers are in workshop/kit.js.\nFree to use, change and share. Just don't sell it. See tools/${t.id}/LICENSE.txt and CREDITS.txt.\n`]) });
      Kit.get(await Kit.zip(files), `${t.id}.zip`); btn.textContent = "Downloaded";
    } catch { toast("The download didn’t work. Check your connection and try again."); btn.textContent = btn.dataset.was; }
    btn.disabled = false; setTimeout(() => { btn.textContent = btn.dataset.was; }, 2000);
  };
  const forAgent = async (t, own) => {
    if (location.protocol === "file:") { toast(`Give your agent this folder and ask it to start with ${only ? "READ ME.txt" : "AGENTS.md"}.`); return ""; }
    try {
      const [code, kit, lic, cred] = await Promise.all([read(`tools/${t.id}/tool.js`), read("workshop/kit.js"), read(`tools/${t.id}/LICENSE.txt`), read(`tools/${t.id}/CREDITS.txt`)]);
      return `Build me my own desktop version of this tool: ${t.name}. ${t.line}\n\nWhat I want\n- An app that runs on my own computer, with no account, no upload and no internet needed.\n- An icon on my desktop that opens it.\n- Drag and drop where files make sense, a progress bar, and errors in plain words.\n${own ? "- My own design. Ask me about colours, fonts and feel before you start." : "- Keep the original look: flat sky blue #bfe0ff, orange #ff6b1a, yellow #ffcf33 and ink #0e1626, big rounded buttons, Gabarito for headings and Onest for text."}\n- Test it with real files before you tell me it is done.\n\nHow to set it up\n${steps()}\n\nThe finished tool\nIt already works as a plain folder. Download these files once and keep the same folders. The app must not load anything from the internet after that.\n${parts(t).map((p) => `- ${p}: ${new URL(ROOT + p, location.href).href}`).join("\n")}\n- In the tool's index.html, add data-only="${t.id}" to the <body> tag and delete everything from each <!-- SITE:START --> to the next <!-- SITE:END -->. That removes the links to our website.\n- If you can't reach those addresses, ask me to press "Take the files" on the tool's page and give you the folder.\n\nHow the code works\n- tool.js describes the tool: its options, and run(files, options, job), which returns { files, text, stats }.\n- kit.js holds the helpers it calls. Kit.need("name") loads an outside library from workshop/vendor/. Those files are in the list above. Don't fetch other versions.\n${window.Shelf.repo ? `- All of the code is at ${window.Shelf.repo}\n` : ""}- Keep the licence and credits below with your copy, even if you change the name and the look. It must not be sold.\n\n===== tool.js =====\n${code}\n===== kit.js =====\n${kit}\n===== LICENSE.txt =====\n${lic}\n===== CREDITS.txt =====\n${cred}`;
    } catch { toast("That didn’t copy. Check your connection and try again."); return ""; }
  };

  /* ---------- Buttons on the home page ---------- */
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-tool]"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault(); const im = $("img", a); const t = byId[a.dataset.tool]; act(im, t); finder?.open && finder.close(); setTimeout(() => go(t.id), still.matches ? 0 : 160);
  });
  document.addEventListener("pointerover", (e) => { const a = e.target.closest?.("a[data-tool]"); if (!a || e.pointerType !== "mouse" || a.contains(e.relatedTarget)) return; const im = $("img", a); if (!im.getAnimations().length) act(im, byId[a.dataset.tool]); });
  const press = (s, fn) => $$(s).forEach((b) => b.addEventListener("click", fn));
  press("[data-do=find]", find);
  press("[data-do=choose]", async (e) => { const r = e.currentTarget.getBoundingClientRect(); feed(await pick(""), r.left + r.width / 2, r.top); });
  press("[data-do=paste]", async () => { try { const t = await navigator.clipboard.readText(); if (t.trim()) feed([textFile(t)]); else toast("Your clipboard is empty. Copy something first."); } catch { toast("Press Ctrl+V, or Cmd+V on a Mac, and Otto will catch it."); } });
  press("[data-do=empty]", empty);
  press("[data-sample]", async (e) => { const b = e.currentTarget; const r = b.getBoundingClientRect(); b.disabled = true; try { feed(await samples(b.dataset.sample), r.left + r.width / 2, r.top); } finally { b.disabled = false; } });
  const MADE = ["time", "budget", "flow", "board", "play", "links", "launch"]; // work, not settings, so "Forget my settings" leaves it
  press("[data-do=forget]", () => { try { Object.keys(localStorage).filter((k) => k.startsWith("workshop:") && !MADE.includes(k.slice(9))).forEach((k) => localStorage.removeItem(k)); } catch { /* nothing stored */ } toast("Forgotten. Your settings and recent tools are gone. Anything you made is still here."); paintRecent(); });
  const paintRecent = () => { const box = $("#recent"); if (!box) return; const r = store.read("recent", []).map((x) => byId[x]).filter(Boolean); box.hidden = !r.length; $("ul", box)?.replaceChildren(...r.map((t) => el("li", {}, el("a", { href: `#${t.id}`, "data-tool": t.id }, el("img", { src: icon(t), width: "320", height: "320", alt: "" }), t.name)))); };

  /* ---------- Otto watches, and the icons float ---------- */
  if (homeOtto && !still.matches) {
    const bits = $$(".floaters a"); const mouse = { x: -9999, y: -9999 }; let lean = 0; const at = bits.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 })); let seen = true;
    new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame(tick); }).observe(home);
    addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
    addEventListener("dragover", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
    const tick = (n) => {
      if (!seen) return;
      const r = homeOtto.getBoundingClientRect(); const drag = document.body.classList.contains("dragging");
      const want = mouse.x < 0 ? 0 : clamp((mouse.x - r.left - r.width / 2) / innerWidth, -0.5, 0.5) * (drag ? 22 : 8); lean += (want - lean) * 0.08;
      homeOtto.style.rotate = `${lean}deg`; $(".otto-lid", homeOtto).style.translate = `0 ${drag ? -7 + Math.sin(n / 110) * 2 : Math.sin(n / 700) * 0.8}%`;
      bits.forEach((b, i) => { const p = at[i]; const br = b.getBoundingClientRect(); const dx = br.left + br.width / 2 - p.x - mouse.x; const dy = br.top + br.height / 2 - p.y - mouse.y; const far = Math.hypot(dx, dy) || 1; const push = drag ? 0 : Math.max(0, 1 - far / 190) * 30; p.vx = (p.vx + ((dx / far) * push - p.x) * 0.06) * 0.84; p.vy = (p.vy + ((dy / far) * push - p.y) * 0.06) * 0.84; p.x += p.vx; p.y += p.vy; b.style.translate = `${p.x}px ${p.y + Math.sin(n / (900 + i * 90) + i * 1.7) * 9}px`; });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    homeOtto.closest("button")?.addEventListener("pointerenter", () => { const l = $(".otto-lid", homeOtto); if (!l.getAnimations().length) l.animate([{ transform: "none" }, { transform: "translateY(-8%)" }, { transform: "none" }], { duration: 380, easing: "ease-in-out" }); });
  }
  // The bill prints when you reach it.
  const paper = $("#bill"); if (paper && !still.matches) { paper.classList.add("rolled"); new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); paper.classList.remove("rolled"); act($("#till"), byId["pdf-maker"], true); setTimeout(() => $("#till").getAnimations().forEach((a) => a.cancel()), 2300); }, { threshold: 0.35 }).observe(paper.parentElement); }

  Workshop.feed = feed; Workshop.form = form;
  addEventListener("hashchange", () => { route(); if (!location.hash.slice(1) || location.hash === "#home") { paintRecent(); scrollTo(0, 0); } });
  paintRecent(); route();
  // Sent here by "Download the app" on the workshop page: go straight to the button.
  if (new URLSearchParams(location.search).has("get")) { const find = setInterval(() => { const b = $("#get-app"); if (!b) return; clearInterval(find); b.scrollIntoView({ block: "center" }); b.focus(); }, 100); setTimeout(() => clearInterval(find), 8000); }
  if ("serviceWorker" in navigator && location.protocol === "https:" && !only) addEventListener("load", () => navigator.serviceWorker.register(`${ROOT}tools/offline.js`).catch(() => {}));
})();
