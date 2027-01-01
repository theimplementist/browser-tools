/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, pct, svg, svgText, date, iso, plus, el, size, keep } = Kit;
  const now = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }; const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
  const good = (s) => { if (!/^\d{4}-\d\d-\d\d$/.test(s) || Number.isNaN(+date(s)) || iso(date(s)) !== s) throw new Error(`“${s}” isn’t a date. Write it like 2027-02-14.`); return s; }; const names = (t) => { const r = [...new Set(t.split("\n").map((x) => x.trim()).filter(Boolean))]; if (!r.length) throw new Error("Type at least one habit."); return r; };
  const streak = (set, today) => { let d = set.has(today) ? today : plus(today, -1); let n = 0; while (set.has(d)) { n++; d = plus(d, -1); } return n; }; const best = (set) => { let top = 0; let n = 0; let last = ""; for (const d of [...set].sort()) { n = last && plus(last, 1) === d ? n + 1 : 1; top = Math.max(top, n); last = d; } return top; };
  const HABITS = "Drink water\nRead ten pages\nGo for a walk\n"; const store = keep("habit-tracker"); const btn = (label, onclick) => el("button", { type: "button", class: "btn btn-quiet", onclick }, label);
  multi("habit-tracker", {
    "daily-habit-tracker": ["Tick-off tracker", { h: ["Your habits, one a line", HABITS] }, (o) => {
      const habits = names(o.h); const today = now(); let end = today; let full = false; const all = store.read() || {}; const box = el("div", { class: "scroll" }); const say = el("p", { role: "status" });
      const tick = (h, d, set) => { const on = set.has(d); return el("button", { type: "button", class: "tick", "data-day": d, "data-habit": h, "aria-pressed": String(on), "aria-label": `${h}, ${d}`, style: `width:2.75rem;height:2.75rem;border-radius:.75rem;border:2px solid #0e1626;font-size:1.25rem;cursor:pointer;color:#0e1626;background:${on ? "#ffcf33" : "#ffffff"}`, onclick: () => { if (on) set.delete(d); else set.add(d); all[h] = [...set].sort(); full = !store.write(all); show(); [...box.querySelectorAll(".tick")].find((b) => b.dataset.day === d && b.dataset.habit === h)?.focus(); } }, on ? "✓" : ""); };
      const later = btn("Later", () => { end = plus(end, 7); if (end > today) end = today; show(); });
      const show = () => { const days = Array.from({ length: 7 }, (_, i) => plus(end, i - 6)); let done = 0; const rows = habits.map((h) => { const set = new Set(all[h] || []); if (set.has(today)) done++; return el("tr", {}, el("th", { scope: "row" }, h), days.map((d) => el("td", {}, tick(h, d, set))), el("td", {}, String(streak(set, today)))); });
        box.replaceChildren(el("table", { class: "grid" }, el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Habit"), days.map((d) => el("th", { scope: "col" }, `${"Sun Mon Tue Wed Thu Fri Sat".split(" ")[date(d).getUTCDay()]} ${+d.slice(8)}`)), el("th", { scope: "col" }, "Streak"))), el("tbody", {}, rows))); say.textContent = full ? "This browser has no room to save your ticks." : `${done} of ${habits.length} done today`; later.disabled = end === today; };
      show(); return { node: el("div", {}, box, say, el("div", { style: "display:flex;gap:.5rem;flex-wrap:wrap" }, btn("Earlier", () => { end = plus(end, -7); show(); }), later)), note: "Your ticks are saved in this browser only." };
    }],
    "printable-habit-tracker": ["Chart to print", { h: ["Your habits, one a line", HABITS], m: ["Any day in the month", "2027-02-01"], c: ["Colour", "#ffcf33"] }, async (o) => {
      const h = names(o.h); const [y, m] = o.m.split("-").map(Number); const days = new Date(Date.UTC(y, m, 0)).getUTCDate(); const L = 190; const C = 26; let b = svgText(20, 40, `${"January February March April May June July August September October November December".split(" ")[m - 1]} ${y}`, { size: 24, bold: true });
      for (let d = 1; d <= days; d++) { const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); const x = L + (d - 1) * C; b += `<rect x="${x}" y="58" width="${C}" height="38" fill="${w % 6 ? "#ffffff" : o.c}"/>${svgText(x + C / 2, 74, "SMTWTFS"[w], { size: 11, at: "middle" })}${svgText(x + C / 2, 90, d, { size: 12, bold: true, at: "middle" })}`; h.forEach((_, i) => { b += `<rect x="${x}" y="${96 + i * 34}" width="${C}" height="34" fill="none" stroke="#0e1626" stroke-opacity=".4"/>`; }); }
      h.forEach((x, i) => { b += svgText(20, 118 + i * 34, cut(x, 22), { size: 14 }); }); return out.svg(svg(L + days * C + 20, 116 + h.length * 34, b), `habits-${o.m.slice(0, 7)}`, { stats: [["Habits", h.length], ["Boxes to tick", h.length * days]] });
    }],
    "streak-counter": ["Count a streak", { t: ["Days you did it, one a line", `${[9, 8, 7, 6, 5, 2, 1, 0].map((n) => plus(now(), -n)).join("\n")}\n`], d: ["Counting up to", now()] }, (o) => {
      const set = new Set(o.t.split(/[\s,;]+/).filter(Boolean).map(good).filter((d) => d <= o.d)); if (!set.size) throw new Error("There are no days on or before that date."); const a = [...set].sort()[0]; const span = Math.round((date(o.d) - date(a)) / 864e5) + 1;
      return out.rows([["Streak now", `${streak(set, o.d)} days`], ["Longest streak", `${best(set)} days`], ["Days done", set.size], ["Share of days since you started", pct(set.size / span)]], "A streak still counts if you haven’t done today yet.");
    }],
  }, { ask: "Make a" });
})();
