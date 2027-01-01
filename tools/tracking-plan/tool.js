/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, lines, file, need, list } = Kit;
  const snake = (s) => s.trim().toLowerCase().replace(/[^a-z\d]+/g, "_").replace(/^_|_$/g, "");
  multi("tracking-plan", {
    "event-tracking-plan": ["Make a tracking plan", { rows: ["Event, when it happens, properties", "Signed Up, Account is made, plan source\nProject Created, First save works, template\nPlan Upgraded, Payment goes through, plan amount currency\n"], style: ["Name style", "snake", [["snake", "signed_up"], ["title", "Signed Up"]]] }, (o) => { const r = lines(o.rows, 2).map(([n, w, p = ""]) => [o.style === "snake" ? snake(n) : n, w, p.split(/\s+/).filter(Boolean).map(snake).join(", ")]); const t = out.table(["Event", "When", "Properties"], r, { name: "tracking-plan" }); return { ...t, files: [...t.files, file(JSON.stringify(r.map(([event, when, p]) => ({ event, when, properties: p ? p.split(", ") : [] })), null, 2), "tracking-plan.json", "application/json")] }; }],
    "event-name-checker": ["Check event names", { list: ["Event names", "signed_up\nSignedUp\nclick button\nuser_signed_up\nplan_upgraded\n"] }, (o) => { const l = o.list.split("\n").map((x) => x.trim()).filter(Boolean); const seen = {}; return out.table(["Name", "Problem", "Better"], l.map((n) => { const k = snake(n.replace(/([a-z])([A-Z])/g, "$1_$2")); const p = [n !== k && "Mixed style", seen[k] && `Same as ${seen[k]}`, k.split("_").length < 2 && "Too vague", /^(click|button)/.test(k) && "Says the click, not what happened"].filter(Boolean); seen[k] ||= n; return [n, p.join(". ") || "Good", k]; }), { name: "event-names" }); }],
  }, { ask: "What do you need?" });
})();
