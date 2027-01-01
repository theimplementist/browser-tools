/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, tidy, svg, svgText, rgb, hex6, el, base, size, copy } = Kit;
  const STEPS = [[50, 0.95], [100, 0.9], [200, 0.75], [300, 0.6], [400, 0.3], [500, 0], [600, -0.15], [700, -0.3], [800, -0.45], [900, -0.6], [950, -0.75]];
  const shades = (c) => STEPS.map(([n, t]) => [n, hex6(...rgb(c).map((v) => (t < 0 ? v * (1 + t) : v + (255 - v) * t)))]);
  const slug = (s) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brand";
  const NAMES = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl", "5xl"];
  const typeSet = (o) => NAMES.map((n, i) => [n, +(o.base * o.ratio ** (i - 2) / 16).toFixed(3)]);
  const GAPS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24]; const gaps = (o) => GAPS.map((n) => [n, +((n * o.unit) / 16).toFixed(4)]);
  const RATIO = ["Growth between sizes", "1.25", [["1.125", "Small (1.125)"], ["1.2", "Gentle (1.2)"], ["1.25", "Medium (1.25)"], ["1.333", "Large (1.333)"], ["1.5", "Very large (1.5)"]]];
  const NAME = ["Colour name", "brand"]; const COL = ["Colour", "#2f7fc4"]; const BASE = ["Normal text size, px", 16, { min: 8, max: 40 }]; const UNIT = ["Smallest gap, px", 4, { min: 1, max: 16 }];
  const ALL = { name: NAME, colour: COL, base: BASE, ratio: RATIO, unit: UNIT };
  const inkOn = (c) => { const [r, g, b] = rgb(c).map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); const l = 0.2126 * r + 0.7152 * g + 0.0722 * b; return 1.05 / (l + 0.05) >= (l + 0.05) / 0.0585 ? "#ffffff" : "#0e1626"; };
  const code = (t, n) => ({ ...out.text(t, n), mono: true });
  multi("design-tokens", {
    "css-variables-generator": ["CSS variables", ALL, (o) => code(`:root {\n${[...shades(o.colour).map(([n, c]) => `--${slug(o.name)}-${n}: ${c};`), ...typeSet(o).map(([n, v]) => `--text-${n}: ${v}rem;`), ...gaps(o).map(([n, v]) => `--space-${n}: ${v}rem;`)].map((l) => `  ${l}`).join("\n")}\n}\n`, "tokens.css")],
    "tailwind-style-config": ["Utility class config", ALL, (o) => code(`export default {\n  theme: {\n    extend: ${JSON.stringify({ colors: { [slug(o.name)]: Object.fromEntries(shades(o.colour)) }, fontSize: Object.fromEntries(typeSet(o).map(([n, v]) => [n, `${v}rem`])), spacing: Object.fromEntries(gaps(o).map(([n, v]) => [n, `${v}rem`])) }, null, 2).replace(/\n/g, "\n    ")},\n  },\n};\n`, "theme.config.js")],
    "design-tokens-json": ["JSON tokens", ALL, (o) => { const set = (rows, type) => Object.fromEntries(rows.map(([n, v]) => [n, { $type: type, $value: type === "color" ? v : `${v}rem` }])); return code(`${JSON.stringify({ color: { [slug(o.name)]: set(shades(o.colour), "color") }, text: set(typeSet(o), "dimension"), space: set(gaps(o), "dimension") }, null, 2)}\n`, "tokens.json"); }],
    "type-scale-generator": ["Text sizes", { base: BASE, ratio: RATIO }, (o) => { const r = typeSet(o).map(([n, v]) => [n, `${v}rem`, `${tidy(v * 16)}px`]); return out.table(["Name", "Rem", "Pixels"], r, { name: "text-sizes", below: el("div", { style: "overflow:hidden" }, typeSet(o).map(([n, v]) => el("p", { style: `font-size:${v}rem;line-height:1.2;margin:.5rem 0;white-space:nowrap` }, `${n} Tiny mugs`))) }); }],
    "spacing-scale-generator": ["Gaps", { unit: UNIT }, (o) => out.table(["Name", "Rem", "Pixels"], gaps(o).map(([n, v]) => [n, `${v}rem`, `${n * o.unit}px`]), { name: "gaps", below: el("div", { style: "overflow:hidden" }, gaps(o).map(([n]) => el("div", { style: `width:${n * o.unit}px;height:10px;margin:6px 0;border-radius:3px;background:#2f7fc4` }))) })],
    "color-shades-generator": ["Colour shades", { name: NAME, colour: COL }, async (o) => { const s = shades(o.colour); return out.svg(svg(660, 561, s.map(([n, c], i) => `<rect x="0" y="${i * 51}" width="660" height="51" fill="${c}"/>${svgText(24, i * 51 + 32, `${slug(o.name)} ${n}`, { size: 20, bold: true, fill: inkOn(c) })}${svgText(636, i * 51 + 32, c, { size: 20, at: "end", fill: inkOn(c) })}`).join("")), "shades", { copy: s.map(([n, c]) => `${n}: ${c}`).join("\n") }); }],
  }, { ask: "Make" });
})();
