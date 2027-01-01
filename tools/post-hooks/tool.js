/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, need, list } = Kit;
  const H = { how: ["How I {result} without {pain}", "How to {result} in {time}, step by step", "The easy way to {result} (no {pain})"], story: ["{time} ago I couldn’t {result}. Here’s what changed.", "I tried to {result} for {time}. This is what I learned.", "Everyone told me {topic} was a bad idea."], list: ["3 things nobody tells you about {topic}", "5 mistakes I made with {topic}", "Before you start with {topic}, read this"], ask: ["Why is {topic} still so hard?", "What if you could {result} without {pain}?", "Are you still putting up with {pain}?"], bold: ["Most advice about {topic} is wrong.", "Stop trying to avoid {pain}. Do this first.", "You don’t need more time to {result}."] };
  multi("post-hooks", { "hook-generator": ["Hooks", { topic: ["Topic", "small mugs"], result: ["What people want to do", "drink coffee on the train"], pain: ["What they hate", "spills"], time: ["Time", "30 days"], kind: ["Style", "all", [["all", "All of them"], ["how", "How to"], ["story", "Story"], ["list", "List"], ["ask", "Question"], ["bold", "Strong opinion"]]] }, (o) => out.text((o.kind === "all" ? Object.values(H).flat() : H[o.kind]).map((x) => { const s = x.replace(/\{(\w+)\}/g, (_, k) => o[k] || "…"); return s[0].toUpperCase() + s.slice(1); }).join("\n\n"), "hooks.txt", { note: "Only use the ones that are true for you." })], "call-to-action-generator": ["Calls to action", { do: ["What they should do", "try a mug"], get: ["What they get", "a week of dry bags"] }, (o) => { const c = (s) => s[0].toUpperCase() + s.slice(1); return out.text([o.do, `${o.do} today`, `yes, I want ${o.get}`, `get ${o.get}`, `show me how to ${o.do}`, `${o.do} and get ${o.get}`].map((x) => c(x || "…")).join("\n")); }] }, { ask: "Write" });
})();
