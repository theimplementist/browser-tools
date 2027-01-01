/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, pct, tidy, words, el, table, need } = Kit;
  const LINES = ["The small mug sat on the big table and felt very important.", "Rain tapped on the window while the kettle began to sing.", "She put the last book on the shelf and turned off the light.", "A good sandwich needs fresh bread and a little patience.", "The dog waited by the door with one shoe in its mouth.", "We took the long way home because the sky was turning pink.", "He fixed the squeaky gate with a drop of oil and a smile.", "Nobody knew who ate the cake, but the cat looked guilty."];
  const ROWS = { home: "asdfghjkl", top: "qwertyuiop", bottom: "zxcvbnm", numbers: "1234567890", left: "qwertasdfgzxcvb", right: "yuiophjklnm" };
  const mix = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const speed = (letters, secs) => letters / 5 / (secs / 60);
  const test = (goal, secs) => {
    let from = 0; let len = 0; let hit = 0; let miss = 0; let over = false; let seen = false; let used = 0;
    const show = el("p", { "data-goal": goal, "aria-label": "Type this", style: "font:500 1.3rem/1.7 ui-monospace,monospace;overflow-wrap:anywhere;white-space:pre-wrap;min-height:9rem" }); const say = el("p", { role: "status", style: "font-size:1.2rem;font-weight:600;font-variant-numeric:tabular-nums" });
    const box = el("textarea", { rows: 3, "aria-label": "Type here", placeholder: "Type here. The clock starts with your first letter.", autocomplete: "off", autocapitalize: "none", autocorrect: "off", spellcheck: "false", style: "width:100%;box-sizing:border-box" });
    const good = () => { let n = 0; for (let i = 0; i < box.value.length; i++) if (box.value[i] === goal[i]) n++; return n; };
    const paint = () => { const v = box.value; const a = Math.max(0, v.length - 40); show.replaceChildren(...[...goal.slice(a, a + 180)].map((c, k) => { const i = a + k; return i < v.length ? (v[i] === c ? el("span", { style: "opacity:.65" }, c) : el("span", { style: "background:var(--orange);text-decoration:underline" }, c)) : i === v.length ? el("span", { style: "background:var(--yellow);box-shadow:0 3px 0 currentColor" }, c) : c; })); };
    const finish = () => { over = true; box.readOnly = true; const all = hit + miss; say.textContent = `${Math.round(speed(good(), Math.max(1, used)))} words a minute, ${all ? Math.round(hit / all * 100) : 0}% right, ${miss} wrong ${miss === 1 ? "key" : "keys"}.`; };
    const time = () => { if (!from || over) return; used = Math.min(secs, (performance.now() - from) / 1000); if (used >= secs) finish(); else say.textContent = `${Math.ceil(secs - used)} seconds left`; };
    const reset = () => { from = 0; len = 0; hit = 0; miss = 0; over = false; used = 0; box.value = ""; box.readOnly = false; say.textContent = `${secs} seconds on the clock`; paint(); };
    box.addEventListener("paste", (e) => e.preventDefault()); box.addEventListener("drop", (e) => e.preventDefault());
    box.addEventListener("input", () => { if (over) return; if (box.value.length > goal.length) box.value = box.value.slice(0, goal.length); const v = box.value; if (!from && v) from = performance.now(); for (let i = len; i < v.length; i++) if (v[i] === goal[i]) hit++; else miss++; len = v.length; paint(); time(); if (!over && v.length >= goal.length) finish(); });
    const node = el("div", { style: "display:grid;gap:1rem;min-width:0" }, show, box, say, el("div", {}, el("button", { type: "button", class: "btn btn-hot", "data-do": "again", onclick: () => { reset(); box.focus(); } }, "Start again"))); reset();
    const t = setInterval(() => { if (node.isConnected) seen = true; else if (seen) { clearInterval(t); return; } time(); }, 200); return node;
  };
  const TIME = ["Seconds", 60, [[30, "30 seconds"], [60, "1 minute"], [120, "2 minutes"], [300, "5 minutes"]]]; const NOTE = "A word counts as five letters, spaces included. Only right letters count.";
  multi("typing-test", {
    "typing-speed-test": ["Test my speed", { secs: TIME }, (o) => { const s = +o.secs; let t = mix(LINES).join(" "); while (t.length < s * 15) t += ` ${mix(LINES).join(" ")}`; return { node: test(t, s), note: NOTE }; }],
    "typing-practice": ["Practise some keys", { row: ["Keys", "home", [["home", "Middle row"], ["top", "Top row"], ["bottom", "Bottom row"], ["numbers", "Numbers"], ["left", "Left hand"], ["right", "Right hand"]]], secs: TIME }, (o) => { const k = ROWS[o.row]; const s = +o.secs; const w = []; while (w.join(" ").length < s * 10) w.push(Array.from({ length: 3 + Math.floor(Math.random() * 3) }, () => k[Math.floor(Math.random() * k.length)]).join("")); return { node: test(w.join(" "), s), note: "Go slowly and get it right. Speed comes by itself." }; }],
    "wpm-calculator": ["Work out words a minute", { n: ["Letters typed, with spaces", 1500, { min: 1 }], bad: ["Wrong letters", 50, { min: 0 }], m: ["Minutes", 5, { min: 0.1, step: 0.5 }] }, (o) => { if (o.bad > o.n) throw new Error("There can’t be more wrong letters than letters."); return out.rows([["Before mistakes", `${tidy(speed(o.n, o.m * 60), 1)} words a minute`], ["Right letters only", `${tidy(speed(o.n - o.bad, o.m * 60), 1)} words a minute`], ["Accuracy", pct((o.n - o.bad) / o.n)]], NOTE); }],
  }, { ask: "What do you need?" });
})();
