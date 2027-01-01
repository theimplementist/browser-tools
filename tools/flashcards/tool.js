/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, lines, svg, svgText, words, file, el, size, random } = Kit;
  const SET = "Capital of France | Paris\nCapital of Japan | Tokyo\nCapital of Kenya | Nairobi\nCapital of Peru | Lima\nCapital of Norway | Oslo\n"; const T = { t: ["Your cards, as “question | answer”", SET] }; const deck = async (o, f) => lines(await words(f, o.t), 2, "|").map(([q, ...a]) => { const z = a.join(" | "); if (!q || !z) throw new Error("Every card needs a question and an answer."); return [q, z]; });
  const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = random(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }; const wrap = (s, n) => { const r = [""]; for (let w of s.split(/\s+/)) { while (w.length > n) { if (r.at(-1)) r.push(""); r[r.length - 1] = w.slice(0, n); w = w.slice(n); r.push(""); } if (r.at(-1) && `${r.at(-1)} ${w}`.length > n) r.push(""); r[r.length - 1] = `${r.at(-1)} ${w}`.trim(); } return r.filter(Boolean); };
  const btn = (label, kind, onclick) => el("button", { type: "button", class: `btn ${kind}`, onclick }, label);
  multi("flashcards", {
    "flashcard-maker": ["Flip cards", { ...T, back: ["Show the answer first", false], mixed: ["Shuffle", false] }, async (o, f) => {
      const all = await deck(o, f); let left; let shown; let tries; const say = el("p", { role: "status" }); const row = el("div", { style: "display:flex;gap:.5rem;flex-wrap:wrap;margin-top:1rem" }); const face = el("button", { type: "button", class: "flip", style: "display:block;width:100%;min-height:12rem;padding:1.5rem;border:3px solid #0e1626;border-radius:1.25rem;font:inherit;font-size:1.5rem;font-weight:700;cursor:pointer;color:#0e1626;overflow-wrap:anywhere", onclick: () => { if (left.length) { shown = !shown; show(); } } });
      const start = () => { left = o.mixed ? mix(all) : [...all]; shown = false; tries = 0; show(); }; const next = (know) => { tries++; const c = left.shift(); if (!know) left.push(c); shown = false; show(); };
      const show = () => { const c = left[0]; face.style.background = shown ? "#ffcf33" : "#ffffff"; face.textContent = c ? c[+(shown !== o.back)] : "All done"; say.textContent = c ? `${all.length - left.length} of ${all.length} known. ${shown ? "Did you know it?" : "Tap the card to turn it over."}` : `You know all ${all.length}, in ${tries} tries.`; row.replaceChildren(...(!c ? [btn("Start again", "btn-hot", start)] : shown ? [btn("I knew it", "btn-hot", () => next(true)), btn("Ask me again", "btn-quiet", () => next(false))] : [btn("Turn over", "btn-hot", () => face.click())])); };
      start(); return { node: el("div", {}, face, say, row) };
    }],
    "quiz-maker": ["Multiple choice quiz", { ...T, n: ["Choices for each question", 4, { min: 2, max: 6, step: 1 }] }, async (o, f) => {
      const all = await deck(o, f); const pool = [...new Set(all.map((c) => c[1]))]; if (pool.length < 2) throw new Error("A quiz needs at least two different answers."); const node = el("div", {}); let qs; let at; let score;
      const ask = () => { if (at >= qs.length) { node.replaceChildren(el("p", { role: "status", style: "font-size:1.5rem;font-weight:700" }, `You got ${score} of ${qs.length}`), btn("Try again", "btn-hot", start)); return; } const [q, a] = qs[at]; const say = el("p", { role: "status" }); const row = el("div", { style: "display:grid;gap:.5rem" });
        const pick = (v) => { if (v === a) score++; for (const x of row.children) { x.disabled = true; if (x.textContent === a) x.style.background = "#ffcf33"; } say.textContent = v === a ? "Right" : `Not quite. It’s ${a}`; const n = btn(at + 1 < qs.length ? "Next" : "See your score", "btn-hot", () => { at++; ask(); }); node.append(n); n.focus(); };
        row.append(...mix([a, ...mix(pool.filter((x) => x !== a)).slice(0, Math.round(o.n) - 1)]).map((v) => { const b = btn(v, "btn-quiet", () => pick(v)); b.style.overflowWrap = "anywhere"; return b; })); node.replaceChildren(el("p", {}, `Question ${at + 1} of ${qs.length}`), el("p", { class: "ask", style: "font-size:1.5rem;font-weight:700;overflow-wrap:anywhere" }, q), row, say); };
      const start = () => { qs = mix(all); at = 0; score = 0; ask(); }; start(); return { node };
    }],
    "printable-flashcards": ["Cards to print", { ...T, c: ["Colour", "#ffcf33"] }, async (o, f) => {
      const c = await deck(o, f); if (c.length > 60) throw new Error("Print up to 60 cards at a time."); const W = 330; const H = 190; let b = ""; const face = (x, y, s) => { const l = wrap(s, 26).slice(0, 7); return l.map((t, i) => svgText(x + W / 2, y + H / 2 + 6 + (i - (l.length - 1) / 2) * 24, t, { size: 19, bold: true, at: "middle" })).join(""); };
      c.forEach(([q, a], i) => { const y = 20 + i * H; b += `<rect x="${20 + W}" y="${y}" width="${W}" height="${H}" fill="${o.c}"/><rect x="20" y="${y}" width="${W * 2}" height="${H}" fill="none" stroke="#0e1626" stroke-width="2"/><line x1="${20 + W}" x2="${20 + W}" y1="${y}" y2="${y + H}" stroke="#0e1626" stroke-dasharray="6 6"/>${face(20, y, q)}${face(20 + W, y, a)}`; });
      return out.svg(svg(40 + W * 2, 40 + c.length * H, b), "flashcards", { stats: [["Cards", c.length]], note: "Cut along the solid lines, then fold on the dashes." });
    }],
  }, { ask: "Make", noFile: "Or open a text file" });
})();
