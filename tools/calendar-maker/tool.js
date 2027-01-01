/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, svg, svgText, file, date, iso, plus, size } = Kit;
  const MON = "January February March April May June July August September October November December".split(" "); const DAY = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");
  const first = ["Week starts on", "1", [["1", "Monday"], ["0", "Sunday"]]]; const months = MON.map((m, i) => [String(i + 1), m]); const wk = (s) => Array.from({ length: 7 }, (_, i) => (i + s) % 7);
  const shape = (y, m, s) => { const d = new Date(Date.UTC(y, m - 1, 1)); return { skip: (d.getUTCDay() - s + 7) % 7, days: new Date(Date.UTC(y, m, 0)).getUTCDate() }; }; const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
  const good = (s) => { if (!/^\d{4}-\d\d-\d\d$/.test(s) || Number.isNaN(+date(s)) || iso(date(s)) !== s) throw new Error(`“${s}” isn’t a date. Write it like 2027-02-14.`); return s; };
  const notes = (t) => { const r = {}; for (const l of t.split("\n").map((x) => x.trim()).filter(Boolean)) { const i = l.indexOf(","); if (i < 0) throw new Error(`Put a comma after the date: “${l}”`); (r[good(l.slice(0, i).trim())] ||= []).push(l.slice(i + 1).trim()); } return r; };
  multi("calendar-maker", {
    "printable-monthly-calendar": ["Month calendar", { m: ["Month", "2", months], y: ["Year", 2027, { min: 1600, max: 4000, step: 1 }], s: first, ev: ["Dates to mark, one a line", "2027-02-14, Dinner out\n2027-02-20, Mug sale\n"], c: ["Colour", "#ff6b1a"] }, async (o) => {
      const y = Math.round(o.y); const m = +o.m; const { skip, days } = shape(y, m, +o.s); const ev = notes(o.ev); const W = 140; const H = 110; const rows = Math.ceil((skip + days) / 7); let b = svgText(30, 52, `${MON[m - 1]} ${y}`, { size: 34, bold: true });
      wk(+o.s).forEach((d, i) => { b += `<rect x="${30 + i * W}" y="74" width="${W}" height="32" fill="${o.c}"/>${svgText(30 + i * W + W / 2, 96, DAY[d], { size: 15, bold: true, at: "middle" })}`; });
      let marked = 0; for (let i = 0; i < rows * 7; i++) { const d = i - skip + 1; const x = 30 + (i % 7) * W; const t = 106 + Math.floor(i / 7) * H; const on = d > 0 && d <= days; b += `<rect x="${x}" y="${t}" width="${W}" height="${H}" fill="${on ? "#ffffff" : "#eef1f5"}" stroke="#0e1626" stroke-opacity=".3"/>`; if (!on) continue; b += svgText(x + 10, t + 26, d, { size: 20, bold: true }); const e = ev[`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`] || []; marked += e.length; e.slice(0, 4).forEach((z, k) => { b += svgText(x + 10, t + 48 + k * 17, k === 3 && e.length > 4 ? `and ${e.length - 3} more` : cut(z, 18), { size: 13 }); }); }
      return out.svg(svg(60 + 7 * W, 130 + rows * H, b), `calendar-${y}-${String(m).padStart(2, "0")}`, { stats: [["Days", days], ["Starts on", DAY[(skip + +o.s) % 7]], ["Marked", marked]] });
    }],
    "yearly-calendar-maker": ["Year calendar", { y: ["Year", 2027, { min: 1600, max: 4000, step: 1 }], s: first, across: ["Months across", "4", ["3", "4"]], c: ["Colour", "#2f7fc4"] }, async (o) => {
      const y = Math.round(o.y); const n = +o.across; let b = svgText(30, 50, y, { size: 36, bold: true }); let all = 0;
      MON.forEach((name, m) => { const x = 30 + (m % n) * 230; const t = 90 + Math.floor(m / n) * 205; const { skip, days } = shape(y, m + 1, +o.s); all += days; b += svgText(x, t, name, { size: 17, bold: true, fill: o.c }); wk(+o.s).forEach((d, i) => { b += svgText(x + 14 + i * 28, t + 24, DAY[d].slice(0, 2), { size: 11, at: "middle", fill: "#66748c" }); }); for (let d = 1; d <= days; d++) { const i = skip + d - 1; b += svgText(x + 14 + (i % 7) * 28, t + 46 + Math.floor(i / 7) * 23, d, { size: 13, at: "middle" }); } });
      return out.svg(svg(40 + n * 230, 90 + (12 / n) * 205, b), `calendar-${y}`, { stats: [["Days in the year", all], ["1 January is a", DAY[date(`${y}-01-01`).getUTCDay()]]] });
    }],
    "weekly-planner-printable": ["Week planner", { d: ["Any day in the week", "2027-02-03"], s: first, from: ["First hour", 8, { min: 0, max: 23, step: 1 }], to: ["Last hour", 18, { min: 1, max: 24, step: 1 }], c: ["Colour", "#ffcf33"] }, async (o) => {
      const a = Math.round(o.from); const z = Math.round(o.to); if (z <= a) throw new Error("The last hour must be after the first hour."); const start = plus(o.d, -((date(o.d).getUTCDay() - +o.s + 7) % 7)); const W = 140; const H = 46; const say = (d) => `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]}`; const end = plus(start, 6); let b = svgText(30, 48, `${say(start)} to ${say(end)} ${end.slice(0, 4)}`, { size: 28, bold: true });
      wk(+o.s).forEach((d, i) => { const x = 90 + i * W; b += `<rect x="${x}" y="70" width="${W}" height="46" fill="${o.c}"/>${svgText(x + W / 2, 90, DAY[d], { size: 14, bold: true, at: "middle" })}${svgText(x + W / 2, 107, say(plus(start, i)), { size: 12, at: "middle" })}`; for (let h = a; h < z; h++) b += `<rect x="${x}" y="${116 + (h - a) * H}" width="${W}" height="${H}" fill="none" stroke="#0e1626" stroke-opacity=".3"/>`; });
      for (let h = a; h < z; h++) b += svgText(80, 134 + (h - a) * H, `${String(h).padStart(2, "0")}:00`, { size: 13, at: "end" });
      return out.svg(svg(120 + 7 * W, 140 + (z - a) * H, b), `week-${start}`, { stats: [["Week starts", start], ["Week ends", end], ["Hours a day", z - a]] });
    }],
    "ics-file-generator": ["Calendar event file", { t: ["Event", "Mug tasting"], d: ["Date", "2027-02-14"], all: ["All day", false], a: ["Starts", "18:30"], z: ["Ends", "20:00"], where: ["Place", "12 Clay Lane, Kiln Town"], more: ["Notes", "Bring a spoon."], rep: ["Repeats", "", [["", "Never"], ["DAILY", "Every day"], ["WEEKLY", "Every week"], ["MONTHLY", "Every month"], ["YEARLY", "Every year"]]], warn: ["Remind me, minutes before (0 for never)", 30, { min: 0, step: 5 }] }, (o) => {
      const e = (s) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1"); if (!o.t.trim()) throw new Error("Name the event."); const hm = (s) => { const m = s.trim().match(/^(\d{1,2}):(\d\d)$/); if (!m || +m[1] > 23 || +m[2] > 59) throw new Error(`“${s}” isn’t a time. Write it like 18:30.`); return `${m[1].padStart(2, "0")}${m[2]}00`; }; const d = (s) => s.replace(/-/g, "");
      let when; if (o.all) when = [`DTSTART;VALUE=DATE:${d(o.d)}`, `DTEND;VALUE=DATE:${d(plus(o.d, 1))}`]; else { const a = hm(o.a); const z = hm(o.z); when = [`DTSTART:${d(o.d)}T${a}`, `DTEND:${d(z <= a ? plus(o.d, 1) : o.d)}T${z}`]; }
      const fold = (l) => { let r = ""; let n = 0; for (const c of l) { const k = new TextEncoder().encode(c).length; if (n + k > 74) { r += "\r\n "; n = 1; } r += c; n += k; } return r; };
      const l = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//The Open Sourced//Calendar Maker//EN", "BEGIN:VEVENT", `UID:${crypto.getRandomValues(new Uint32Array(4)).join("-")}@calendar-maker`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, ...when, `SUMMARY:${e(o.t)}`, o.where && `LOCATION:${e(o.where)}`, o.more && `DESCRIPTION:${e(o.more)}`, o.rep && `RRULE:FREQ=${o.rep}`, ...(o.warn > 0 ? ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${e(o.t)}`, `TRIGGER:-PT${Math.round(o.warn)}M`, "END:VALARM"] : []), "END:VEVENT", "END:VCALENDAR"].filter(Boolean);
      const t = `${l.map(fold).join("\r\n")}\r\n`; return { text: t, files: [file(t, "event.ics", "text/calendar")], quiet: true, note: "Open the file to add the event to your calendar app. Times are local to whoever opens it." };
    }],
  }, { ask: "Make a" });
})();
