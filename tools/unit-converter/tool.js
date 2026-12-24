/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el } = Kit;
  const U = {
    length: ["Length", { mm: ["Millimetres", 0.001], cm: ["Centimetres", 0.01], m: ["Metres", 1], km: ["Kilometres", 1000], in: ["Inches", 0.0254], ft: ["Feet", 0.3048], yd: ["Yards", 0.9144], mi: ["Miles", 1609.344], nmi: ["Nautical miles", 1852], banana: ["Bananas, roughly", 0.18] }, "cm"],
    weight: ["Weight", { mg: ["Milligrams", 1e-6], g: ["Grams", 0.001], kg: ["Kilograms", 1], t: ["Tonnes", 1000], oz: ["Ounces", 0.028349523125], lb: ["Pounds", 0.45359237], st: ["Stone", 6.35029318], ton: ["US tons", 907.18474] }, "kg"],
    heat: ["Heat", { c: ["Celsius"], f: ["Fahrenheit"], k: ["Kelvin"] }, "c"],
    speed: ["Speed", { ms: ["Metres a second", 1], kmh: ["Kilometres an hour", 1 / 3.6], mph: ["Miles an hour", 0.44704], kn: ["Knots", 1852 / 3600], fts: ["Feet a second", 0.3048] }, "kmh"],
    area: ["Area", { cm2: ["Square centimetres", 1e-4], m2: ["Square metres", 1], ha: ["Hectares", 1e4], km2: ["Square kilometres", 1e6], in2: ["Square inches", 0.00064516], ft2: ["Square feet", 0.09290304], ac: ["Acres", 4046.8564224], mi2: ["Square miles", 2589988.110336] }, "m2"],
    volume: ["Volume", { ml: ["Millilitres", 0.001], l: ["Litres", 1], m3: ["Cubic metres", 1000], tsp: ["US teaspoons", 0.00492892159375], tbsp: ["US tablespoons", 0.01478676478125], cup: ["US cups", 0.2365882365], pt: ["US pints", 0.473176473], gal: ["US gallons", 3.785411784], ukpt: ["UK pints", 0.56826125], ukgal: ["UK gallons", 4.54609] }, "l"],
    bytes: ["File size", { bit: ["Bits", 0.125], b: ["Bytes", 1], kb: ["Kilobytes, KB", 1e3], mb: ["Megabytes, MB", 1e6], gb: ["Gigabytes, GB", 1e9], tb: ["Terabytes, TB", 1e12], kib: ["Kibibytes, KiB", 1024], mib: ["Mebibytes, MiB", 1048576], gib: ["Gibibytes, GiB", 1073741824], tib: ["Tebibytes, TiB", 1099511627776] }, "gb"],
  };
  const neat = (n) => { const a = Math.abs(n); if (a && (a < 1e-6 || a >= 1e15)) return n.toExponential(6).replace(/\.?0+e/, "e"); return n.toLocaleString("en-US", { maximumSignificantDigits: 10, maximumFractionDigits: 10 }); };
  Workshop.tool("unit-converter", {
    options: [{ id: "kind", type: "pick", label: "What kind", value: "length", of: Object.entries(U).map(([k, v]) => [k, v[0]]) }, { id: "n", type: "number", label: "How much", value: 180 }, ...Object.entries(U).map(([k, v]) => ({ id: `u_${k}`, type: "select", label: "Of these", value: v[2], of: Object.entries(v[1]).map(([a, b]) => [a, b[0]]), show: (o) => o.kind === k }))],
    run(_, o) {
      if (o.n === null || !Number.isFinite(o.n)) throw new Error("Type a number first."); const [, units] = U[o.kind]; const from = o[`u_${o.kind}`]; let to;
      if (o.kind === "heat") { const c = from === "c" ? o.n : from === "f" ? ((o.n - 32) * 5) / 9 : o.n - 273.15; if (c < -273.1500001) throw new Error("Nothing can be that cold. The limit is -273.15 °C."); to = (u) => { const v = u === "c" ? c : u === "f" ? (c * 9) / 5 + 32 : c + 273.15; return Math.round(v * 1e8) / 1e8; }; } else { if (o.n < 0) throw new Error("That can’t be less than zero."); to = (u) => (o.n * units[from][1]) / units[u][1]; }
      const rows = Object.entries(units).filter(([u]) => u !== from).map(([u, v]) => [v[0], neat(to(u))]); if (o.kind === "length") { const i = to("in"); const ft = Math.floor(i / 12 + 1e-9); rows.unshift(["Feet and inches", `${ft.toLocaleString("en-US")} ft ${neat(Math.round((i - ft * 12) * 100) / 100)} in`]); }
      return { node: el("div", { class: "edit" }, el("p", { class: "big-num" }, `${neat(o.n)} ${units[from][0].split(",")[0].toLowerCase()}`), Kit.list(rows)), note: o.kind === "bytes" ? "Disk makers count in thousands (GB). Windows counts in 1,024s but still writes GB, which is why a new drive looks smaller." : "Click any answer to copy it." };
    },
  });
})();
