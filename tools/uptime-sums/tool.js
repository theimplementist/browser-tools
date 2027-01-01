/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, pct, tidy, need, size } = Kit;
  const dur = (s) => (s >= 86400 ? `${tidy(s / 86400)} days` : s >= 3600 ? `${tidy(s / 3600)} hours` : s >= 60 ? `${tidy(s / 60)} minutes` : `${tidy(s)} seconds`); const by = (n) => { const u = ["B", "KB", "MB", "GB", "TB", "PB"]; let i = 0; while (n >= 1000 && i < 5) { n /= 1000; i++; } return `${tidy(n)} ${u[i]}`; };
  multi("uptime-sums", {
    "uptime-calculator": ["Downtime allowed", { p: ["Uptime (%)", 99.9, { min: 0, max: 100, step: "any" }] }, (o) => { const d = 1 - o.p / 100; return out.rows([["A day", 86400], ["A week", 604800], ["A month", 2629746], ["A year", 31556952]].map(([n, s]) => [n, dur(s * d)]), ""); }],
    "error-budget": ["Error budget", { p: ["Goal (%)", 99.9, { min: 0, max: 99.9999, step: "any" }], n: ["Requests this month", 10000000], bad: ["Failed so far", 4000], day: ["Day of 30", 10, { min: 1, max: 30 }] }, (o) => { const b = o.n * (1 - o.p / 100); const u = o.bad / b; return out.rows([["Failures allowed", tidy(b, 0)], ["Used", pct(u)], ["Left", tidy(Math.max(0, b - o.bad), 0)], ["Burn rate", tidy(u / (o.day / 30))]], "Above 1, you’ll run out before the month does."); }],
    "combined-uptime": ["Parts that depend on each other", { l: ["Uptime of each part (%)", "99.9, 99.95, 99.5"], c: ["Copies of each part", 1, { min: 1, max: 10 }] }, (o) => { const v = (o.l.match(/[\d.]+/g) || []).map(Number); if (!v.length || v.some((x) => x > 100)) throw new Error("Type uptimes up to 100."); const t = v.reduce((a, x) => a * (1 - (1 - x / 100) ** o.c), 1); return out.rows([["All together", pct(t, 5)], ["Down a year", dur(31556952 * (1 - t))]], "This assumes parts fail on their own, not together."); }],
    "traffic-calculator": ["Requests a second", { u: ["Users a day", 50000], r: ["Requests each", 40], k: ["Busy times are (times)", 3], kb: ["KB each", 20] }, (o) => { const a = o.u * o.r / 86400; return out.rows([["Average a second", tidy(a, 1)], ["At busy times", tidy(a * o.k, 1)], ["Data a month", by(o.u * o.r * o.kb * 1000 * 30)], ["Speed needed", `${tidy(a * o.k * o.kb * 8 / 1000)} Mbit/s`]], ""); }],
    "database-size-calculator": ["Database size", { n: ["Rows a day", 100000], b: ["Bytes a row", 500], x: ["Extra for indexes (%)", 40], y: ["Years", 3], c: ["Copies", 2, { min: 1 }] }, (o) => { const s = o.n * o.b * (1 + o.x / 100) * 365 * o.y * o.c; return out.rows([["Size then", by(s)], ["Grows a month", by(s / o.y / 12 || 0)]], ""); }],
    "backup-storage": ["Room for backups", { g: ["Full backup (GB)", 100], c: ["Changes a day (%)", 3], d: ["Daily ones kept", 7], w: ["Full ones kept", 5] }, (o) => out.rows([["You need", by((o.g * o.w + o.g * o.c / 100 * o.d) * 1e9)]], "")],
  }, { ask: "Work out" });
})();
