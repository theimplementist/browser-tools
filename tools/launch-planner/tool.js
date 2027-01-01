/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, lines, date, plus, need, list } = Kit;
  const STEPS = [[-42, "Write one line that says what it is and who it’s for"], [-35, "Put up a page that collects emails"], [-28, "Let ten people try it, and fix what trips them"], [-21, "Set the price and test a real payment"], [-14, "Make the pictures and a short demo"], [-14, "Write the launch post and emails"], [-10, "Test on a phone, a slow connection and a fresh account"], [-7, "Tell your list the date"], [-3, "Freeze the code. Fix bugs only"], [-1, "Check backups, payments, sign-up and help links"], [0, "Launch. Post it, email it, stay by the keyboard"], [1, "Thank people and answer everything"], [7, "Write down the numbers and what you learned"], [14, "Pick the one thing to fix next"]];
  multi("launch-planner", {
    "launch-checklist": ["Launch timeline", { day: ["Launch day", "2027-02-01"], more: ["Your own steps: days before (-) or after, what", "-5, Print the stickers\n\n"] }, (o) => { const own = o.more.trim() ? lines(o.more, 2).map(([d, ...t]) => [+d, t.join(", ")]) : []; const r = [...STEPS, ...own].sort((a, b) => a[0] - b[0]); return { ...out.table(["Date", "Day", "Do this", "Done"], r.map(([d, t]) => [plus(o.day, d), d ? (d > 0 ? `+${d}` : d) : "Launch", t, ""]), { name: "launch-plan" }) }; }],
    "launch-time-zones": ["When is launch time everywhere?", { day: ["Day", "2027-02-01"], at: ["Time in UTC (24-hour)", "08:01"] }, (o) => { const d = new Date(`${o.day}T${o.at}:00Z`); if (isNaN(d)) throw new Error("Write the time like 08:01."); return out.rows([["Los Angeles", "America/Los_Angeles"], ["New York", "America/New_York"], ["London", "Europe/London"], ["Berlin", "Europe/Berlin"], ["Dubai", "Asia/Dubai"], ["India", "Asia/Kolkata"], ["Singapore", "Asia/Singapore"], ["Tokyo", "Asia/Tokyo"], ["Sydney", "Australia/Sydney"]].map(([n, z]) => [n, d.toLocaleString("en-GB", { timeZone: z, weekday: "short", hour: "2-digit", minute: "2-digit" })]), ""); }],
    "directory-tracker": ["Track where you’ve posted", { rows: ["Place, status, link or note", "Local forum, Posted, 42 visits\nMaker newsletter, Asked, wait a week\nDesign blog, To do\n"] }, (o) => { const r = lines(o.rows, 2); const n = {}; r.forEach((x) => { n[x[1]] = (n[x[1]] || 0) + 1; }); return out.table(["Place", "Status", "Note"], r, { stats: Object.entries(n).map(([k, v]) => [k, v]), name: "directories" }); }],
  }, { ask: "What do you need?" });
})();
