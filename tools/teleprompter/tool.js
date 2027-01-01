/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, words, file, el, need, clamp, pause, size, many } = Kit;
  const SCRIPT = "Hello, and welcome.\n\nToday I want to show you a very small mug.\n\nIt fits in your pocket. It holds one good sip of coffee. And it never spills on the train.\n\nLet me show you how it works.\n\nThank you for watching.\n"; const T = { t: ["Your script", SCRIPT, { rows: 10 }] }; const PACE = ["Words a minute", 140, { min: 30, max: 400, step: 5 }];
  const text = async (o, f) => { const t = (f[0] ? await f[0].text() : o.t).trim(); if (!/[\p{L}\p{N}]/u.test(t)) throw new Error("Type or paste your script first."); return t; }; const count = (t) => (t.match(/[\p{L}\p{N}][\p{L}\p{N}’'-]*/gu) || []).length; const mins = (s) => { const r = Math.round(s); return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`; };
  multi("teleprompter", {
    "online-teleprompter": ["Scroll my script", { ...T, pace: PACE, size: ["Letter size", 40, { min: 16, max: 120, step: 2 }], flip: ["Mirror it, for a glass prompter", false] }, async (o, f) => {
      const t = await text(o, f); const secs = count(t) / o.pace * 60; let on = false; let at = 0; let last = 0; let seen = false;
      const words = el("div", { style: `font-size:${o.size}px;line-height:1.4;font-weight:600;white-space:pre-wrap;overflow-wrap:anywhere;padding:0 1rem` }, t);
      const view = el("div", { tabindex: "0", role: "region", "aria-label": "Script", "data-view": "1", style: `height:min(60vh,28rem);flex:1 1 auto;min-height:0;overflow:auto;background:#000;color:#fff;border-radius:1rem;${o.flip ? "transform:scaleX(-1)" : ""}` }, el("div", { style: "height:40%" }), words, el("div", { style: "height:70%" }));
      const say = el("span", { role: "timer", style: "font-variant-numeric:tabular-nums;align-self:center" }, `0:00 of ${mins(secs)}`);
      const reach = () => Math.max(1, words.offsetHeight); const show = () => { say.textContent = `${mins(at * secs)} of ${mins(secs)}`; };
      const set = (v) => { on = v; last = performance.now(); go.textContent = v ? "Pause" : at > 0 && at < 0.998 ? "Carry on" : "Start"; };
      const go = el("button", { type: "button", class: "btn btn-hot", "data-do": "go", onclick: () => { if (!on && at > 0.998) { at = 0; view.scrollTop = 0; } set(!on); } }, "Start");
      const top = el("button", { type: "button", class: "btn btn-quiet", "data-do": "top", onclick: () => { at = 0; view.scrollTop = 0; set(false); show(); } }, "Back to the top");
      const wide = el("button", { type: "button", class: "btn btn-quiet", onclick: async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await node.requestFullscreen(); } catch { say.textContent = "This browser can’t go full screen."; } } }, "Full screen");
      const node = el("div", { style: "display:flex;flex-direction:column;gap:.75rem;min-width:0;background:var(--card)" }, view, el("div", { style: "display:flex;flex-wrap:wrap;gap:.6rem" }, go, top, wide, say));
      view.addEventListener("scroll", () => { if (!on) { at = clamp(view.scrollTop / reach(), 0, 1); show(); } }); view.addEventListener("keydown", (e) => { if (e.key === " ") { e.preventDefault(); go.click(); } });
      const tick = setInterval(() => { if (node.isConnected) seen = true; else if (seen) { clearInterval(tick); return; } if (!on) return; const now = performance.now(); at = Math.min(1, at + (now - last) / 1000 / secs); last = now; view.scrollTop = at * reach(); show(); if (at >= 1) set(false); }, 16);
      return { node, stats: [["Words", count(t)], ["Runs for", mins(secs)]], note: "Click the script and press space to start or pause. Scroll by hand while paused to move your place." };
    }],
    "script-length-timer": ["How long is my script?", { ...T, pace: PACE, gap: ["Seconds of pause a paragraph", 1, { min: 0, max: 30, step: 0.5 }] }, async (o, f) => { const t = await text(o, f); const n = count(t); const p = t.split(/\n\s*\n/).filter((x) => x.trim()).length; return out.rows([["Words", n], ["Paragraphs", p], ["Talking", mins(n / o.pace * 60)], ["With pauses", mins(n / o.pace * 60 + (p - 1) * o.gap)]], "Most people talk at 130 to 160 words a minute."); }],
    "words-for-video-length": ["How many words do I need?", { min: ["Minutes", 1, { min: 0, max: 600 }], sec: ["Seconds", 30, { min: 0, max: 59 }], pace: PACE }, (o) => { const s = o.min * 60 + o.sec; if (!s) throw new Error("Type how long you have."); return out.rows([["Time", mins(s)], ["Words to write", Math.round(s / 60 * o.pace)], ["Leave some room", `${Math.round(s / 60 * o.pace * 0.9)} words`]], "The last line keeps a tenth of the time free for pauses."); }],
  }, { ask: "What do you need?", noFile: "Or open a text file" });
})();
