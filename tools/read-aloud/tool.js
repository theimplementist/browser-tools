/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, words, file, el, need, clamp, list } = Kit;
  const SAY = "The kettle is on. The mug is ready. Now read this out loud, and listen for the bits that sound wrong.\n\nIf you run out of breath, the sentence is too long.\n"; const T = { t: ["Your words", SAY] };
  const text = async (o, f) => { const t = (f[0] ? await f[0].text() : o.t).trim(); if (!/[\p{L}\p{N}]/u.test(t)) throw new Error("Type or paste some words first."); return t; };
  const count = (t) => (t.match(/[\p{L}\p{N}][\p{L}\p{N}’'-]*/gu) || []).length; const mins = (s) => { const r = Math.round(s); return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`; };
  const parts = (t) => t.split(/(?<=[.!?…])\s+|\n+/).flatMap((s) => s.match(/.{1,220}(?:\s|$)|.{1,220}/gu) || []).map((s) => s.trim()).filter(Boolean);
  const NOTE = "We only use voices that are on your computer, so your words stay there. Voices that need the internet aren’t shown.";
  const reader = (list, speed, single) => {
    const synth = window.speechSynthesis; if (!synth || !window.SpeechSynthesisUtterance) throw new Error("This browser can’t read out loud. Try a different one.");
    let run = 0; let at = 0; let voices = []; let seen = false;
    const pick = el("select", { "aria-label": "Voice", style: "width:100%;min-width:0;min-height:2.875rem;padding:.4rem .75rem;font:inherit;color:inherit;background:var(--card);border:1.5px solid var(--field-line);border-radius:var(--r-inner)" }); const say = el("p", { role: "status" }); const line = el("p", { style: "font-size:1.3rem;font-weight:600;overflow-wrap:anywhere" }, list[0]);
    const fill = () => { const was = pick.value; const here = (navigator.language || "en").slice(0, 2); voices = synth.getVoices().filter((v) => v.localService).sort((a, b) => b.lang.startsWith(here) - a.lang.startsWith(here)); pick.replaceChildren(...voices.map((v) => el("option", { value: v.voiceURI }, `${v.name}, ${v.lang}`))); if (voices.some((v) => v.voiceURI === was)) pick.value = was; };
    const stop = (why = "Stopped.") => { run++; synth.cancel(); go.disabled = false; end.disabled = true; say.textContent = why; };
    const speak = () => {
      if (!voices.length) fill(); const v = voices.find((x) => x.voiceURI === pick.value); if (!v) { say.textContent = "Your computer has no voices of its own ready. Wait a moment and try again, or add one in your device settings."; return; }
      synth.cancel(); const me = ++run; go.disabled = true; end.disabled = false;
      const next = () => { if (me !== run) return; if (at >= list.length) { at = 0; stop("Finished."); return; } line.textContent = list[at]; say.textContent = `Reading ${at + 1} of ${list.length}`; const u = new SpeechSynthesisUtterance(list[at]); u.voice = v; u.lang = v.lang; u.rate = speed; u.onend = () => { if (me !== run) return; if (single) { stop(`Read ${at + 1} of ${list.length}.`); return; } at++; next(); }; u.onerror = () => { if (me === run) stop("That voice stopped working. Pick another one."); }; synth.speak(u); }; next();
    };
    const go = el("button", { type: "button", class: "btn btn-hot", "data-do": "start", onclick: () => { if (!single) at = 0; speak(); } }, single ? "Read this one" : "Start reading"); const end = el("button", { type: "button", class: "btn btn-quiet", "data-do": "stop", disabled: true, onclick: () => stop() }, "Stop");
    const step = (d, name) => el("button", { type: "button", class: "btn btn-quiet", "data-do": name.toLowerCase(), onclick: () => { stop(""); at = clamp(at + d, 0, list.length - 1); line.textContent = list[at]; speak(); } }, name);
    const node = el("div", { style: "display:grid;gap:1rem;min-width:0" }, el("label", { style: "display:grid;gap:.4rem;min-width:0" }, "Voice", pick), el("div", { style: "display:flex;flex-wrap:wrap;gap:.6rem" }, go, end, single && step(-1, "Back"), single && step(1, "Next")), line, say);
    fill(); synth.addEventListener?.("voiceschanged", fill); const leave = () => stop(""); window.addEventListener("pagehide", leave);
    const t = setInterval(() => { if (node.isConnected) seen = true; else if (seen) { clearInterval(t); synth.removeEventListener?.("voiceschanged", fill); window.removeEventListener("pagehide", leave); if (!end.disabled) stop(""); } }, 250);
    return node;
  };
  const SPEED = ["Speed", 1, { min: 0.5, max: 2, step: 0.1 }];
  multi("read-aloud", {
    "text-to-speech-reader": ["Read it all to me", { ...T, speed: SPEED }, async (o, f) => { const t = await text(o, f); return { node: reader(parts(t), o.speed), stats: [["Words", count(t)], ["About", mins(count(t) / (150 * o.speed) * 60)]], note: NOTE }; }],
    "proofread-by-listening": ["Check it a sentence at a time", { ...T, speed: SPEED }, async (o, f) => { const l = parts(await text(o, f)); return { node: reader(l, o.speed, true), stats: [["Parts", l.length]], note: NOTE }; }],
    "read-aloud-time": ["How long it takes to read", T, async (o, f) => { const n = count(await text(o, f)); return out.rows([["Words", n], ["Out loud, slowly (110 a minute)", mins(n / 110 * 60)], ["Out loud, normal (150 a minute)", mins(n / 150 * 60)], ["In your head (240 a minute)", mins(n / 240 * 60)]], "People differ. Time yourself once to be sure."); }],
  }, { ask: "What do you need?", noFile: "Or open a text file" });
})();
