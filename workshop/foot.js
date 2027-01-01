/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
// Opened straight from a folder on a computer: a link to a folder needs the file name added.
if (location.protocol === "file:") document.querySelectorAll('a[href$="/"]:not([href*=":"]), a[href*="/#"]:not([href*=":"])').forEach((a) => a.setAttribute("href", a.getAttribute("href").replace(/\/(?=#|$)/, "/index.html")));
// The footer's one big moment: the O pops its lid and throws out tools, which land on the letters.
// Without this file, or with "reduce motion" on, the tools are simply standing there.
(() => {
  const sign = document.querySelector(".foot-sign");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  if (!sign || !sign.animate || !("IntersectionObserver" in window)) return;
  const lid = sign.querySelector(".lid");
  const all = [...sign.querySelectorAll(".foot-stand li")];
  const REST = "none";
  const was = lid.style.transform; // the homepage also moves the lid, so give it back as we found it

  const hop = (img) => { if (!still.matches && !img.getAnimations().length) img.animate([{ transform: "none", easing: "ease-in" }, { transform: "scale(1.1, .88)", offset: 0.2, easing: "ease-out" }, { transform: "translateY(-22%) rotate(-5deg) scale(.97, 1.04)", offset: 0.5, easing: "ease-in" }, { transform: "scale(1.08, .92)", offset: 0.8, easing: "ease-out" }, { transform: "none" }], 480); };
  // In the workshop the icons already have their own moves.
  all.forEach((li) => { const a = li.firstElementChild; if (!a.dataset.tool) a.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hop(a.querySelector("img")); }); });
  if (still.matches) return;

  let out = false;
  const pop = () => {
    if (out) return;
    out = true;
    sign.classList.remove("packed");
    lid.animate([{ transform: "translateY(11%) scale(1, .92)", easing: "cubic-bezier(.2, .8, .3, 1)" }, { transform: "translateY(-16%) rotate(-9deg)", offset: 0.16, easing: "linear" }, { transform: "translateY(-14%) rotate(-7deg)", offset: 0.66, easing: "ease-in-out" }, { transform: "translateY(3%)", offset: 0.86, easing: "ease-in-out" }, { transform: REST }], { duration: 1500 });
    const box = sign.querySelector(".wordmark").getBoundingClientRect();
    const mouth = { x: box.left + (232 / 831) * box.width, y: box.top + (56 / 831) * box.width };
    all.filter((li) => li.offsetWidth).map((li) => ({ li, r: li.getBoundingClientRect() })).sort((a, b) => Math.abs(b.r.left - mouth.x) - Math.abs(a.r.left - mouth.x)).forEach(({ li, r }, i) => {
      const a = li.firstElementChild; const img = a.querySelector("img");
      const dx = mouth.x - (r.left + r.width / 2); const dy = mouth.y - r.bottom; const up = -Math.min(r.width * 1.15, 120) - i * 3;
      const time = { duration: 620 + Math.abs(dx) * 0.22, delay: 190 + i * 75, fill: "backwards" };
      li.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], time);
      li.animate([{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1 }], time);
      a.animate([{ transform: `translateY(${dy}px)`, easing: "cubic-bezier(.2, .7, .5, 1)" }, { transform: `translateY(${up}px)`, offset: 0.45, easing: "cubic-bezier(.5, 0, .85, .5)" }, { transform: "none" }], time);
      img.animate([{ transform: `scale(.25) rotate(${dx < 0 ? -200 : 200}deg)` }, { transform: "scale(1) rotate(0deg)", offset: 0.8 }, { transform: "none" }], time);
      img.animate([{ transform: "none" }, { transform: "scale(1.16, .8)", easing: "ease-out" }, { transform: "scale(.95, 1.07)", easing: "ease-in-out" }, { transform: "none" }], { duration: 360, delay: time.delay + time.duration });
    });
  };
  sign.classList.add("packed");
  lid.style.transform = "translateY(11%) scale(1, .92)";
  // Wait for the pictures, so the lid never opens on nothing. Slow connections wait two seconds at most.
  const ready = () => Promise.race([Promise.all(all.filter((li) => li.offsetWidth).map((li) => { const img = li.querySelector("img"); img.loading = "eager"; return img.decode().catch(() => {}); })), new Promise((r) => setTimeout(r, 2000))]);
  const go = () => { io.disconnect(); ready().then(() => { lid.style.transform = was; pop(); }); };
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) go(); }, { threshold: 0.7 });
  io.observe(sign.querySelector(".mast"));
  sign.addEventListener("focusin", go, { once: true });
})();
