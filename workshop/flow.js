/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
// What ties the pages together: things arrive as you scroll, layers move at their own speed,
// and things answer your pointer. No library. With "reduce motion" on, none of it runs.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  // A page move the browser skips is fine. It only needs to stay quiet about it.
  for (const when of ["pageswap", "pagereveal"]) addEventListener(when, (e) => { const v = e.viewTransition; if (v) { v.ready.catch(() => {}); v.finished.catch(() => {}); } });
  if (still.matches || !("IntersectionObserver" in window) || !Element.prototype.animate) return;
  const $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const OUT = "cubic-bezier(.23, 1, .32, 1)";
  const mouse = matchMedia("(hover: hover) and (pointer: fine)");

  /* ---------- Arriving ---------- */
  const WAYS = {
    // A heading comes up from behind its own line.
    rise: (e) => e.animate([{ clipPath: "inset(0 -5% 100% -5%)", transform: "translateY(70%)" }, { clipPath: "inset(-10% -5% -25% -5%)", transform: "none" }], { duration: 760, easing: OUT }),
    // A tool falls and lands on its shelf.
    land: (e, i) => {
      const o = { duration: 620, delay: i * 45, fill: "backwards" };
      e.querySelector("img")?.animate([
        { transform: "translateY(-7rem) rotate(-14deg)", opacity: 0, easing: "cubic-bezier(.5, 0, .9, .6)" }, { opacity: 1, offset: 0.3 },
        { transform: "scale(1.14, .82)", offset: 0.55, easing: "ease-out" }, { transform: "translateY(-.6rem) scale(.96, 1.05)", offset: 0.75, easing: "ease-in" }, { transform: "none" }], o);
      e.querySelectorAll("strong, span").forEach((s) => s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: i * 45 + 200, fill: "backwards" }));
    },
    // A card swings up and settles.
    swing: (e, i) => e.animate([{ transform: `perspective(1200px) translateY(5rem) rotateX(-14deg) rotate(${i % 2 ? 2 : -2}deg)`, opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: "none" }], { duration: 820, delay: i * 80, easing: OUT, fill: "backwards" }),
  };
  const ARRIVE = [
    ["main h2:not(.plan h2, dialog h2, [popover] h2, .bench h2, .feed h2), .till h3, .foot-line", "rise"],
    [".shelf:not(.picks) > li", "land"],
    [".panel:not(.bench .panel), .reel > li, .ways > div, .about .jobs, .clause", "swing"],
  ];
  const way = new WeakMap();
  const show = (e, i) => { io.unobserve(e); if (!e.hasAttribute("data-wait")) return; e.removeAttribute("data-wait"); WAYS[way.get(e)](e, i); };
  const io = new IntersectionObserver((seen) => { const now = seen.filter((s) => s.isIntersecting || s.boundingClientRect.bottom < 0).map((s) => s.target); now.forEach((e, i) => show(e, Math.min(i, 12))); }, { rootMargin: "0px 0px -8% 0px" });
  const wait = (root = document) => ARRIVE.forEach(([q, how]) => $$(q, root).forEach((e) => {
    // Only what is still below the screen waits. Nothing in view ever blinks out.
    if (way.has(e) || !e.offsetParent || e.getBoundingClientRect().top < innerHeight) return;
    way.set(e, how); e.setAttribute("data-wait", ""); io.observe(e);
  }));
  wait();
  // For lists that change: shows everything at once, or starts again.
  window.Flow = { wait, show: (root) => $$("[data-wait]", root).forEach((e) => { io.unobserve(e); e.removeAttribute("data-wait"); }) };
  // Someone on a keyboard must never land on something that hasn't arrived.
  addEventListener("focusin", (e) => { const w = e.target.closest?.("[data-wait]"); if (w) show(w, 0); });

  /* ---------- Parallax: layers that scroll at their own speed ---------- */
  // data-drift is how far a layer slides, in px, while it crosses the screen. Below zero, it runs ahead.
  const layers = $$("[data-drift]").map((e) => ({ e, by: +e.dataset.drift, on: false, y: 0 }));
  if (layers.length) {
    let asked = false;
    const draw = () => {
      asked = false; const small = innerWidth < 700 ? 0.4 : 1;
      for (const l of layers) if (l.on) { const r = l.e.parentElement.getBoundingClientRect(); const t = (r.top + r.height / 2 - innerHeight / 2) / (innerHeight / 2 + r.height / 2); l.e.style.translate = `0 ${(Math.max(-1, Math.min(1, t)) * l.by * small).toFixed(1)}px`; }
    };
    const ask = () => { if (!asked) { asked = true; requestAnimationFrame(draw); } };
    const near = new IntersectionObserver((s) => { s.forEach((x) => { layers.filter((l) => l.e.parentElement === x.target).forEach((l) => { l.on = x.isIntersecting; }); }); ask(); }, { rootMargin: "20%" });
    new Set(layers.map((l) => l.e.parentElement)).forEach((p) => near.observe(p));
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
  }

  /* ---------- The pointer ---------- */
  if (!mouse.matches) return;
  // Big buttons lean towards it.
  document.addEventListener("pointermove", (e) => {
    const b = e.target.closest?.(".btn-lg, .nav .btn"); if (b !== pulled && pulled) { pulled.style.translate = ""; pulled = null; }
    if (!b || b.disabled) return;
    pulled = b; const r = b.getBoundingClientRect(); const w = b.style.translate ? b.style.translate.split(" ").map(parseFloat) : [0, 0];
    const x = e.clientX - (r.left - (w[0] || 0)) - r.width / 2; const y = e.clientY - (r.top - (w[1] || 0)) - r.height / 2;
    b.style.translate = `${Math.max(-8, Math.min(8, x * 0.12)).toFixed(1)}px ${Math.max(-6, Math.min(6, y * 0.25)).toFixed(1)}px`;
  }, { passive: true });
  let pulled = null;
  document.documentElement.addEventListener("pointerleave", () => { if (pulled) { pulled.style.translate = ""; pulled = null; } });

  // Cards turn in 3D to face it.
  $$(".tilt").forEach((c) => {
    c.addEventListener("pointermove", (e) => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5; const y = (e.clientY - r.top) / r.height - 0.5; c.style.transform = `perspective(1100px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg)`; });
    c.addEventListener("pointerleave", () => { c.style.transform = ""; });
  });

  // Over the films, a sticker rides along and says what a click does.
  const reel = document.querySelector(".reel");
  if (reel) {
    const s = document.createElement("div"); s.className = "sticker"; s.setAttribute("aria-hidden", "true"); s.textContent = "Try it"; document.body.append(s);
    let x = 0; let y = 0; let tx = 0; let ty = 0; let on = false;
    const follow = () => { x += (tx - x) * 0.2; y += (ty - y) * 0.2; s.style.transform = `translate(${x}px, ${y}px) rotate(${Math.max(-18, Math.min(18, (tx - x) * 0.3))}deg)`; if (on || Math.abs(tx - x) > 0.5) requestAnimationFrame(follow); };
    reel.addEventListener("pointermove", (e) => { const film = e.target.closest(".film"); tx = e.clientX; ty = e.clientY; if (film && !on) { on = true; x = tx; y = ty; requestAnimationFrame(follow); } if (!film) on = false; s.classList.toggle("up", !!film); });
    reel.addEventListener("pointerleave", () => { on = false; s.classList.remove("up"); });
  }
})();
