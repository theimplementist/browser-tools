/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, lines, cash, el, size } = Kit;
  multi("expense-splitter", {
    "split-expenses": ["Settle up a group", { rows: ["Who paid, how much, what for, shared by (blank means all)", "Ann, 90, Dinner\nBob, 30, Taxi\nCat, 24, Tickets, Ann Cat\n"] }, (o) => { const r = lines(o.rows, 2); const all = [...new Set(r.flatMap((x) => [x[0], ...(x[3] || "").split(/\s+/).filter(Boolean)]))]; const b = Object.fromEntries(all.map((n) => [n, 0])); for (const [w, s, , who] of r) { const c = Math.round(+s * 100); if (!Number.isFinite(c)) throw new Error(`“${s}” isn’t an amount.`); const g = who ? who.split(/\s+/) : all; b[w] += c; g.forEach((n, i) => { b[n] -= Math.floor(c / g.length) + (i < c % g.length ? 1 : 0); }); } const v = { ...b }; const pays = []; for (;;) { const up = all.reduce((a, n) => (v[n] > v[a] ? n : a)); const down = all.reduce((a, n) => (v[n] < v[a] ? n : a)); const x = Math.min(v[up], -v[down]); if (x <= 0) break; v[up] -= x; v[down] += x; pays.push([down, up, (x / 100).toFixed(2)]); } return out.table(["Who pays", "To", "Amount"], pays, { above: el("p", { class: "note" }, all.map((n) => `${n} ${b[n] < 0 ? "owes" : "gets"} ${(Math.abs(b[n]) / 100).toFixed(2)}`).join(", ")), name: "settle-up" }); }],
    "tip-calculator": ["Split a bill with a tip", { bill: ["Bill", 84.5], tip: ["Tip (%)", 15], n: ["People", 4, { min: 1 }] }, (o) => { const t = o.bill * o.tip / 100; return out.rows([["Tip", cash(t, 2)], ["Total", cash(o.bill + t, 2)], ["Each pays", cash(Math.ceil(((o.bill + t) / o.n) * 100 - 1e-9) / 100, 2)]], ""); }],
    "rent-split": ["Split rent by room size", { rent: ["Rent", 2000], rooms: ["Who, room size", "Ann, 15\nBob, 10\nCat, 15\n"], shared: ["Shared equally (%)", 50, { min: 0, max: 100 }] }, (o) => { const r = lines(o.rooms, 2); const t = r.reduce((a, x) => a + +x[1], 0); const s = o.rent * o.shared / 100; return out.table(["Who", "Pays"], r.map(([n, m]) => [n, (s / r.length + (o.rent - s) * m / t).toFixed(2)]), { name: "rent" }); }],
  }, { ask: "What are you splitting?" });
})();
