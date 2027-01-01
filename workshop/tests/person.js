/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
// Uses the page like a person: presses what is on screen, waits, and looks at what happened.
(() => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)]; const wait = Kit.pause; const seen = (e) => !!e && e.checkVisibility({ checkVisibilityCSS: true }) && e.getClientRects().length > 0; const ok = (v, why) => { if (!v) throw new Error(why); };
  const until = async (fn, why, ms = 30000) => { const t = performance.now(); for (;;) { const v = fn(); if (v) return v; if (performance.now() - t > ms) throw new Error(`waited too long for ${why}`); await wait(40); } };
  const button = (re, r = document) => $$("button, a.btn", r).find((b) => seen(b) && re.test(b.textContent)); const got = []; Kit.get = (blob, name) => got.push({ blob, name });
  const bench = () => $("#bench"); const settled = () => { const n = Workshop.now; return n && !n.busy && (seen($("#download")) || seen($("#copy")) || $(".oops, .hiccup, .note-card, .blank") || $(".live-out")?.children.length || $("#take #go") || $("#take")?.children.length); };
  const tripped = () => /tripped/.test($("#stage")?.textContent || "") ? $("#stage").textContent.slice(0, 160) : "";
  const drag = (w, a, b) => { w.setPointerCapture = () => {}; const r = w.getBoundingClientRect(); for (const [t, [x, y]] of [["pointerdown", a], ["pointermove", b], ["pointerup", b]]) w.dispatchEvent(new PointerEvent(t, { clientX: r.left + r.width * x, clientY: r.top + r.height * y, pointerId: 1, bubbles: true, button: 0, isPrimary: true })); };

  // Tools that run themselves start out empty, so put something in the ones that need it.
  const fill = async (id) => {
    const stage = $("#stage"); const ours = ["pdf-reader-aloud", "pdf-asker"].includes(id) && button(/Use ours/, stage); if (ours) { ours.click(); await wait(1500); if (id === "pdf-asker") { const q = await until(() => $("input.field", stage), "the question box"); q.value = "What is his phone number?"; q.dispatchEvent(new Event("input", { bubbles: true })); button(/Ask/, stage)?.click(); await wait(300); } }
    if (id === "paper-scanner") { let i; const was = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function grab() { if (this.type === "file") i = this; else was.call(this); }; button(/photo/i, stage)?.click(); HTMLInputElement.prototype.click = was; ok(i, "nowhere to add a photo"); if (!window.Samples) await Kit.script(`${Kit.ROOT}workshop/samples.js`); const d = new DataTransfer(); d.items.add(await Samples.photo()); i.files = d.files; i.dispatchEvent(new Event("change", { bubbles: true })); await until(() => $(".scan-box"), "the photo"); await wait(300); }
    if (id === "shop-till") { for (const n of [0, 0, 2]) { $$(".till-item")[n]?.click(); await wait(40); } }
    if (id === "file-sender") { button(/^Start/, stage)?.click(); await wait(1200); }
  };

  // Open the tool with its own sample and get a result.
  const start = async (id) => {
    await until(() => Workshop.now?.id === id && $("#stage")?.children.length, "the tool to open"); const s = Workshop.specs[id]; if (s.mount) { await fill(id); return "mounted"; } const t = Workshop.now.t;
    if (!$(".drop") && t.optional && !t.live && s.sample) { const b = button(/^Use ours$/, $("#panel")); if (b) { b.click(); await until(() => Workshop.now.files?.length, "the sample"); await wait(100); } }
    if ($(".drop")) { const b = button(/Use ours/); ok(b, "no sample offered"); b.click(); await until(() => !$(".drop"), "the sample"); }
    if (Workshop.now.editor || s.stage) { await until(() => Workshop.now.editor?.isConnected || $(".oops"), "the editor"); ok(!$(".oops"), $("#stage").textContent); await wait(500); if (id === "pdf-signer") { button(/Tick/).click(); await wait(200); } else if (id === "pdf-editor") { (await until(() => $(".ed-line"), "words to press")).click(); const a = await until(() => $(".ed-tools textarea"), "somewhere to type"); a.value = "New words"; a.dispatchEvent(new Event("input", { bubbles: true })); await wait(100); } else if (id === "form-filler") { const c = await until(() => $(".form-page canvas"), "the page"); const r = c.getBoundingClientRect(); c.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: r.left + r.width / 3, clientY: r.top + r.height / 3 })); const a = await until(() => $(".form-in"), "somewhere to write"); a.value = "Otto"; a.dispatchEvent(new Event("input", { bubbles: true })); await wait(100); } else if (["picture-hider", "pdf-blackout"].includes(id)) { await until(() => $(".boxes"), "the picture"); drag($(".boxes"), [0.2, 0.2], [0.5, 0.4]); await wait(100); } }
    if (id === "pdf-locker" || id === "file-locker") for (const i of $$("input[type=password]").filter(seen)) { i.value = "tiny mugs 9"; i.dispatchEvent(new Event("input", { bubbles: true })); }
    if (!t.live && seen($("#go")) && !Workshop.now.busy) $("#go").click();
    await until(() => !Workshop.now.busy && (seen($("#download")) || seen($("#copy")) || $(".oops, .hiccup") || (t.live && $(".live-out")?.children.length)), "a result", 60000); ok(!$(".oops, .hiccup"), `the sample failed: ${$("#stage").textContent.slice(0, 200)}`); return "done";
  };
  const again = async () => { const b = button(/Change something/); if (b) { b.click(); await wait(60); } };

  const use = async (id, copy) => {
    try {
      const how = await start(id); const s = Workshop.specs[id]; const t = Workshop.now.t; const root = how === "mounted" ? $("#stage") : $("#panel");
      if (how === "done" && seen($("#download"))) { got.length = 0; $("#download").click(); await until(() => got.length, "the download"); ok(got[0].blob.size > 0, "an empty download"); ok(/\.\w+$/.test(got[0].name), `odd file name ${got[0].name}`); }
      if (how === "done" && seen($("#copy"))) { $("#copy").click(); await wait(60); ok(/Copied/.test($("#copy").textContent), "Copy said nothing"); }
      if (copy) return "";
      await again();
      // Every control, every choice.
      const slow = /video|gif-maker/.test(id) ? 30000 : 20000; const tried = async (what) => { await wait(t.live || how === "mounted" ? 170 : 430); if (how !== "mounted") { if (s.stage) await wait(30); else await until(settled, `${what} to finish`, slow); } const bad = tripped(); if (bad) throw new Error(`${what}: ${bad}`); };
      const label = (c) => (c.closest(".opt")?.querySelector("label, legend")?.textContent || c.getAttribute("aria-label") || c.id || "").slice(0, 40);
      const groups = [...new Set($$("input[type=radio]", root).map((i) => i.name))];
      for (const g of groups) { const all = $$(`input[name="${g}"]`, root); const first = all.find((i) => i.checked) || all[0]; for (const i of [...all, first]) { if (!i.isConnected || i.closest("[hidden]")) continue; if (i.checked && i !== first) continue; i.click(); await tried(`${label(i)} ${i.value}`); for (const c of $$("input:not([type=radio]), select, textarea", root)) if (!c.dataset.tried && !c.closest("[hidden]") && !c.readOnly && c.type !== "file") { c.dataset.tried = 1; await poke(c, tried, label); } } }
      for (const c of $$("input:not([type=radio]), select, textarea", root)) if (!c.dataset.tried && !c.closest("[hidden]") && !c.readOnly && c.type !== "file") { c.dataset.tried = 1; await poke(c, tried, label); }
      if (!s.stage && how !== "mounted" && $("#go") && seen($("#go"))) { $("#go").click(); await until(settled, "the last run", slow); }
      const long = $$("#stage *").find((e) => /undefined|\[object|NaN\b/.test(e.childElementCount ? "" : e.textContent) && !e.closest("textarea, pre, .diff, .tree")); ok(!long, `odd words on screen: ${long?.textContent.slice(0, 80)}`); return "";
    } catch (e) { return `${e.message}`.slice(0, 400); }
  };
  const poke = async (c, tried, label) => {
    const fire = (t) => c.dispatchEvent(new Event(t, { bubbles: true })); const was = c.value; const name = label(c);
    if (c.type === "checkbox") { c.click(); await tried(`${name} switched`); c.click(); await tried(`${name} switched back`); return; }
    const values = c.tagName === "SELECT" ? [...c.options].map((o) => o.value) : c.type === "range" ? [c.min, c.max] : c.type === "number" ? ["", "7", "-1"] : c.type === "color" ? ["#336699"] : c.type === "date" ? ["", "2024-02-29"] : c.type === "datetime-local" ? ["2024-02-29T10:30"] : c.type === "time" ? ["10:30"] : ["", "Zoë 你好 🎉 <b>&\"'", "x".repeat(300)];
    for (const v of c.tagName === "SELECT" && values.length > 12 ? values.filter((_, i) => i % Math.ceil(values.length / 12) === 0) : values) { if (!c.isConnected || c.closest("[hidden]")) return; c.value = v; fire("input"); fire("change"); await tried(`${name} set to ${String(v).slice(0, 24) || "nothing"}`); }
    if (c.isConnected) { c.value = was; fire("input"); fire("change"); await tried(`${name} put back`); }
  };

  // Nothing off the side, nothing too small to tap, no broken pictures.
  const measure = (when) => {
    const w = document.documentElement.clientWidth; const out = []; if (document.documentElement.scrollWidth > w + 1) { const e = $$("body *").filter((x) => seen(x) && x.getBoundingClientRect().right > w + 1 && !x.closest(".scene, .floaters")).pop(); out.push(`${when} scrolls sideways (${e?.tagName}.${e?.className} ends at ${Math.round(e?.getBoundingClientRect().right)})`); }
    for (const e of $$("button, a.btn, select, .chip, input:not([type=radio]):not([type=checkbox]):not([type=range]):not([type=file]), .link").filter(seen)) { const r = e.getBoundingClientRect(); if (r.height < 43.5 && !e.closest("p, .floaters")) { out.push(`${when} “${(e.textContent || e.getAttribute("aria-label") || e.type).slice(0, 24)}” is ${Math.round(r.height)}px tall`); break; } }
    for (const e of $$("button, a.btn, .chip, h1, h2, h3, dd, dt, label, legend").filter(seen)) if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== "inline" && !e.closest(".demo-wall, .sizes")) { out.push(`${when} “${e.textContent.slice(0, 30)}” is wider than its box`); break; }
    const nameless = $$("button, a, input, select, textarea").filter(seen).find((e) => !(e.textContent.trim() || e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.labels?.length || e.title || $("img[alt]:not([alt=''])", e))); if (nameless) out.push(`${when} a ${nameless.tagName.toLowerCase()} has no name`); const pic = $$("img").filter(seen).find((i) => i.complete && !i.naturalWidth); if (pic) out.push(`${when} broken picture ${pic.src.slice(-40)}`); return out;
  };
  const open = (id) => (id ? until(() => Workshop.now?.id === id && $("#stage")?.children.length, "the tool") : wait(300)); const look = async (when) => { await wait(160); return measure(when).join("; "); };

  const home = async () => {
    try {
      const all = Shelf.tools; ok($$("[data-tool]").length >= all.length, "tools missing from the page");
      for (const t of all) for (const c of t.covers) { const q = $("#q"); if (!$("#finder").open) $("[data-do=find]").click(); q.value = c.replace(/-/g, " "); q.dispatchEvent(new Event("input")); const top = $$("#found a").slice(0, 6).map((a) => a.dataset.tool); ok(top.includes(t.id), `searching “${q.value}” shows ${top}, not ${t.id}`); }
      const q = $("#q"); for (const [x, id] of [["comprss pdf", "pdf-shrinker"], ["invocie", "invoice-maker"], ["qr", "qr-maker"]]) { q.value = x; q.dispatchEvent(new Event("input")); ok($("#found a").dataset.tool === id, `“${x}” found ${$("#found a")?.dataset.tool}`); } q.value = "zzqx"; q.dispatchEvent(new Event("input")); ok($("#found .none"), "nothing found says nothing"); $("#finder").close();
      const drop = (f) => { const d = new DataTransfer(); [f].flat().forEach((x) => d.items.add(x)); window.dispatchEvent(new DragEvent("drop", { dataTransfer: d, clientX: 200, clientY: 200, bubbles: true, cancelable: true })); };
      drop(new File([], "nothing.txt")); await until(() => /empty/.test($("#toast").textContent), "a word about the empty file");
      await Kit.script(`${Kit.ROOT}workshop/samples.js`); drop(await Samples.photo()); await until(() => $("#home").dataset.state === "full" && $("#picks a, #picks button"), "Otto to eat"); await wait(1200); const pick = $("#picks [data-tool=image-shrinker]"); ok(pick, "Image Shrinker isn’t offered for a photo"); ok(!$("#picks [data-tool=pdf-joiner]") || Shelf.tools.find((t) => t.id === "pdf-joiner").takes.includes("image"), "wrong tools offered"); pick.click(); await until(() => seen($("#download")), "the shrunk photo", 20000); ok($("#download"), "no result");
      drop(new File(["x"], "odd.xyz")); await until(() => /can’t use odd\.xyz/.test($("#toast").textContent), "a word about the wrong file");
      button(/Send it to another tool/).click(); await until(() => seen($("#home")) && $("#home").dataset.state === "full", "the shelf again"); ok($("#picks [data-tool=image-converter]"), "the result wasn’t passed on");
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true })); ok($("#finder").open, "Ctrl K does nothing"); q.value = "json"; q.dispatchEvent(new Event("input")); q.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); await until(() => Workshop.now?.id === "json-tidier", "Enter to open it"); location.hash = "home"; await wait(200); return "";
    } catch (e) { return e.message; }
  };
  window.Person = { use, open, look, home, start };
})();
