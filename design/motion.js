// Everything that moves on the page, apart from Otto's lid in site.js.
// No libraries. With "reduce motion" switched on, none of this runs and
// the page shows each scene already finished.

const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const mix = (a, b, t) => a + (b - a) * t;
const part = (p, from, to) => clamp((p - from) / (to - from));
const glide = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;
const spring = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.cos(t * 11) * Math.exp(-5.2 * t) * (1 - t));

// Run something the first time an element is properly on screen.
function onSight(el, fn, amount = 0.35) {
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    fn();
  }, { threshold: amount }).observe(el);
}
// Keep a flag up to date with whether an element is on screen.
function watch(el, fn) {
  new IntersectionObserver(([e]) => fn(e.isIntersecting)).observe(el);
}

/* ---------- Hero: the tools float, and shy away from the pointer ---------- */
if (!still.matches) {
  const hero = $(".hero");
  const bits = flyers.map((el, i) => ({ el, i, x: 0, y: 0, vx: 0, vy: 0, home: null }));
  const mouse = { x: -9999, y: -9999 };
  let lean = 0;
  let on = false;

  const measure = () => bits.forEach((b) => {
    b.home = { x: b.el.offsetLeft + b.el.offsetWidth / 2, y: b.el.offsetTop + b.el.offsetHeight / 2 };
  });
  addEventListener("resize", measure);
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const box = $("#stage").getBoundingClientRect();
    mouse.x = e.clientX - box.left;
    mouse.y = e.clientY - box.top;
  });
  hero.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });

  const float = (now) => {
    if (!on) return;
    const gone = clamp(scrollY / innerHeight);
    const middle = $("#stage").offsetWidth / 2;
    for (const b of bits) {
      const card = b.el.classList.contains("fly-card");
      const dx = b.home.x - mouse.x;
      const dy = b.home.y - mouse.y;
      const far = Math.hypot(dx, dy) || 1;
      const push = Math.max(0, 1 - far / 260) * (card ? 26 : 90);
      b.vx = (b.vx + ((dx / far) * push - b.x) * 0.06) * 0.84;
      b.vy = (b.vy + ((dy / far) * push - b.y) * 0.06) * 0.84;
      b.x += b.vx;
      b.y += b.vy;
      const bob = Math.sin(now / (900 + b.i * 90) + b.i * 1.7) * (card ? 4 : 9);
      const side = Math.sign(b.home.x - middle);
      b.el.style.translate = `${b.x + side * gone * 220}px ${b.y + bob - gone * (60 + b.i * 45)}px`;
    }
    const want = mouse.x < 0 ? 0 : clamp((mouse.x - middle) / middle, -1, 1) * 3.5;
    lean += (want - lean) * 0.08;
    body.style.rotate = `${lean}deg`;
    requestAnimationFrame(float);
  };
  watch(hero, (seen) => {
    if (seen && !on) { on = true; measure(); requestAnimationFrame(float); }
    if (!seen) on = false;
  });
}

/* ---------- Hero: the savings total counts up as Otto opens ---------- */
const savedTotal = $(".saved b");
if (savedTotal && +savedTotal.dataset.total && !still.matches && scrollY < 200) {
  const end = savedTotal.textContent;
  const total = +savedTotal.dataset.total;
  savedTotal.style.minWidth = `${savedTotal.offsetWidth}px`;
  let from = 0;
  const count = (now) => {
    from ||= now;
    const t = clamp((now - from - 500) / 1100);
    savedTotal.textContent = t < 1 ? `$${Math.round(total * easeOut(t)).toLocaleString("en-US")} a year` : end;
    if (t < 1) requestAnimationFrame(count);
    else savedTotal.animate([{ scale: 1 }, { scale: 1.14, easing: "ease-in-out" }, { scale: 1 }], { duration: 320, easing: OUT });
  };
  requestAnimationFrame(count);
}

/* ---------- The bill prints out, gets crossed off, and comes to nothing ---------- */
const slip = $(".slip");
if (slip && !still.matches && slip.getBoundingClientRect().top > innerHeight) {
  const lines = $$("s", slip);
  const acts = [
    slip.animate([{ transform: "translateY(-3rem) scaleY(.05)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 620, easing: OUT, fill: "backwards" }),
    ...lines.map((s, i) => s.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 240, delay: 700 + i * 190, easing: OUT, fill: "backwards", pseudoElement: "::after" })),
    $(".due b", slip).animate([{ scale: 0, rotate: "-30deg" }, { scale: 1.3, rotate: "6deg", offset: 0.6 }, { scale: 1, rotate: "0deg" }], { duration: 520, delay: 800 + lines.length * 190, easing: OUT, fill: "backwards" }),
  ];
  acts.forEach((a) => a.pause());
  onSight($("#till"), () => acts.forEach((a) => a.play()));
}

/* ---------- Otto pops up from behind the edge of a panel ---------- */
if (!still.matches) {
  $$(".panel-private img, .panel-code img, .email-grid > img").forEach((img) => {
    const home = img.parentElement;
    if (home.getBoundingClientRect().top < innerHeight) return;
    const hide = img.animate([{ transform: "translateY(105%)" }, { transform: "translateY(105%)" }], { duration: 1, fill: "both" });
    onSight(home, () => {
      hide.cancel();
      img.animate([
        { transform: "translateY(105%) scale(.94, 1.08)", easing: "cubic-bezier(.2, .8, .3, 1)" },
        { transform: "translateY(-7%) scale(.97, 1.05)", offset: 0.45, easing: "ease-in-out" },
        { transform: "translateY(2.5%) scale(1.03, .96)", offset: 0.68, easing: "ease-in-out" },
        { transform: "translateY(-1%) scale(.995, 1.01)", offset: 0.86, easing: "ease-in-out" },
        { transform: "none" },
      ], { duration: 950 });
    });
  });

  /* The bill rips, and bits of it go everywhere. Hover or tap to rip again. */
  const panel = $(".panel-bill");
  const bill = $("img", panel);
  let ripping = false;
  const rip = () => {
    if (ripping) return;
    ripping = true;
    bill.animate([
      { transform: "none", easing: "ease-in" },
      { transform: "scale(.95, 1.03)", offset: 0.3, easing: "cubic-bezier(.1, .9, .3, 1)" },
      { transform: "scale(1.07, .95)", offset: 0.45, easing: "ease-in-out" },
      { transform: "scale(.985, 1.01)", offset: 0.72, easing: "ease-in-out" },
      { transform: "none" },
    ], { duration: 900 });
    const top = bill.offsetTop + bill.offsetHeight * 0.6;
    const wide = panel.offsetWidth;
    const falls = Array.from({ length: 34 }, () => {
      const s = document.createElement("i");
      s.className = "scrap";
      s.style.cssText = `left:50%;top:${top}px;width:${mix(8, 26, Math.random())}px;height:${mix(10, 34, Math.random())}px`;
      panel.append(s);
      const x = (Math.random() - 0.5) * wide * 1.1;
      const up = -mix(0.15, 0.62, Math.random()) * panel.offsetHeight;
      const turn = (Math.random() - 0.5) * 1100;
      return s.animate([
        { transform: "scale(.3)", easing: "cubic-bezier(.1, .7, .4, 1)" },
        { transform: `translate(${x * 0.7}px, ${up}px) rotate(${turn * 0.5}deg) rotateX(180deg)`, offset: 0.32, easing: "cubic-bezier(.5, 0, .8, .6)" },
        { transform: `translate(${x}px, ${panel.offsetHeight - top + 60}px) rotate(${turn}deg) rotateX(${mix(400, 900, Math.random())}deg)` },
      ], { duration: mix(1500, 2700, Math.random()), delay: 270, fill: "both" }).finished.then(() => s.remove());
    });
    Promise.all(falls).then(() => { ripping = false; });
  };
  onSight(bill, () => setTimeout(rip, 150), 0.5);
  panel.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") rip(); });
  panel.addEventListener("click", rip);
}

/* ---------- The bills: they land, and you can throw them out ---------- */
if (!still.matches) {
  const pile = $("#pile");
  const heap = $("img", pile);
  const bills = $$(".bills li");
  const order = [0, 2, 4, 1, 6, 3, 5, 8, 7, 9];
  let thrown = 0;

  const thud = (hard) => heap.animate([
    { transform: "none", easing: "ease-out" },
    { transform: `scale(1.006, ${1 - hard})`, offset: 0.25, easing: "ease-in-out" },
    { transform: "scale(.998, 1.006)", offset: 0.6, easing: "ease-in-out" },
    { transform: "none" },
  ], { duration: 320 });

  const rain = () => {
    thrown = 0;
    bills.forEach((el, i) => {
      el.getAnimations().forEach((a) => a.cancel());
      el.style.visibility = "";
      const wait = order.indexOf(i) * 130;
      const spin = i % 2 ? 50 : -50;
      el.animate([
        { transform: `translateY(-46rem) rotate(${spin}deg)`, easing: "cubic-bezier(.5, 0, .9, .55)" },
        { transform: "none", offset: 0.5, easing: "cubic-bezier(.1, .6, .4, 1)" },
        { transform: `translateY(-2.6rem) rotate(${-spin / 5}deg)`, offset: 0.68, easing: "cubic-bezier(.6, 0, .9, .5)" },
        { transform: "none", offset: 0.84, easing: "cubic-bezier(.1, .6, .4, 1)" },
        { transform: "translateY(-.5rem)", offset: 0.92, easing: "cubic-bezier(.6, 0, .9, .5)" },
        { transform: "none" },
      ], { duration: 1050, delay: wait, fill: "backwards" });
      setTimeout(() => thud(0.022), wait + 525);
    });
  };

  const toss = (el, x, y, vx, vy) => {
    const frames = [];
    let turn = 0;
    for (let i = 0; i <= 40; i++) {
      frames.push({ transform: `translate(${x}px, ${y}px) rotate(${turn}deg)` });
      x += vx * 30; y += vy * 30; vy += 0.0032 * 30; turn += vx * 18;
    }
    el.animate(frames, { duration: 1200, fill: "forwards" }).finished.then(() => {
      el.style.visibility = "hidden";
      if (++thrown === bills.length) setTimeout(rain, 700); // they always come back
    }, () => {});
    el.dataset.gone = "1";
  };

  bills.forEach((el) => {
    let from = null;
    el.addEventListener("pointerdown", (e) => {
      if (el.getAnimations().length || el.style.visibility) return;
      from = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: e.timeStamp, vx: 0, vy: 0 };
      el.setPointerCapture(e.pointerId);
      el.classList.add("held");
    });
    el.addEventListener("pointermove", (e) => {
      if (!from) return;
      const dt = Math.max(1, e.timeStamp - from.t);
      from.vx = mix(from.vx, (e.clientX - from.lx) / dt, 0.5);
      from.vy = mix(from.vy, (e.clientY - from.ly) / dt, 0.5);
      Object.assign(from, { lx: e.clientX, ly: e.clientY, t: e.timeStamp });
      el.style.transform = `translate(${e.clientX - from.x}px, ${e.clientY - from.y}px)`;
    });
    const drop = (e) => {
      if (!from) return;
      const x = from.lx - from.x;
      const y = from.ly - from.y;
      const { vx, vy } = from;
      from = null;
      el.classList.remove("held");
      el.style.transform = "";
      if (e.type === "pointercancel") return;
      const tap = Math.hypot(x, y) < 6;
      if (tap) toss(el, 0, 0, (el.offsetLeft + el.offsetWidth / 2 < pile.offsetWidth / 2 ? -1 : 1) * mix(0.4, 0.9, Math.random()), -1.25);
      else if (Math.hypot(vx, vy) > 0.35) toss(el, x, y, clamp(vx, -2.5, 2.5), clamp(vy, -2.5, 2.5));
      else el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], { duration: 420, easing: OUT });
    };
    el.addEventListener("pointerup", drop);
    el.addEventListener("pointercancel", drop);
  });

  if (pile.getBoundingClientRect().top > innerHeight) {
    bills.forEach((el) => (el.style.visibility = "hidden"));
    onSight(pile, rain, 0.3);
  }
}

/* ---------- The plan: one app, three ways, told by scrolling ---------- */
{
  const plan = $("#plan");
  const stage = $(".plan-stage");
  const steps = $$(".plan-step");
  const part2 = $(".flood-2");
  const part3 = $(".flood-3");
  const pc = $(".pc");
  const app = $(".app");
  const mine = $(".mine");
  const bar = $(".app-bar");
  const knob = $(".app-knob");
  const kb = $(".app-kb");
  const chip = $(".offline");
  const back = $(".agent-back");
  const front = $(".agent-front");
  const agentLid = $(".agent-lid");
  const agentBody = $(".agent-body");
  const agentShut = $(".agent-shut");
  let box = {};
  let shown = 0;
  let scene = 0;
  let on = false;

  // The back of the app is the real code it runs on.
  $(".app-code code").textContent = pretend.mug.code;

  const size = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const pc2 = Math.min(w * 0.94, h * 0.9);
    const pc3 = Math.min(w * 0.58, h * 0.72);
    const ag = Math.min(w * 0.42, h * 0.56);
    const appW = Math.min(w * 0.96, h * 0.8 * 1.35);
    // On a phone the words sit above the picture, and some scenes have fewer of them.
    // Move each picture up into the spare space: a third of it goes above, the rest below.
    const phone = plan.classList.contains("live") && innerWidth <= 900;
    const tall = Math.max(...steps.map((s) => s.offsetHeight));
    const middle = (i, high) => {
      const spare = tall - steps[i].offsetHeight;
      return Math.max(0, h + spare - high) / 3 - spare + high / 2;
    };
    const appH = appW / 1.35;
    const tab = appW * 0.095; // the browser tab, on top of the app
    box = {
      w, h, pc2, pc3, ag, appW, chip: chip.offsetWidth, phone,
      y1: phone ? middle(0, appH + tab) + tab / 2 : h * 0.535,
      y2: phone ? middle(1, pc2) : h / 2,
      y3: phone ? middle(2, pc3) : h * 0.94 - pc3 / 2,
    };
    pc.style.width = `${pc2}px`;
    app.style.width = mine.style.width = `${appW}px`;
    back.style.width = front.style.width = `${ag}px`;
  };
  const place = (el, x, y, more = "") => {
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) ${more}`;
  };
  // A point on a curve that passes over the top of the two ends.
  const arc = (a, b, lift, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) - lift * 4 * t * (1 - t) });

  function draw(p, arrive = 1) {
    const { w, h, pc2, pc3, ag, appW, phone, y1, y2, y3 } = box;

    // Colour floods out from behind the stage.
    part2.style.transform = `translate(-50%, -50%) scale(${easeOut(part(p, 0.23, 0.36))})`;
    part3.style.transform = `translate(-50%, -50%) scale(${easeOut(part(p, 0.57, 0.68))})`;
    const now = p < 0.28 ? 1 : p < 0.588 ? 2 : 3;
    if (now !== scene) {
      scene = now;
      plan.dataset.scene = now;
      steps.forEach((s, i) => s.classList.toggle("now", i === now - 1));
    }

    // The computer: up from below, then aside to make room for Otto.
    const rise = spring(part(p, 0.24, 0.4));
    const aside = glide(part(p, 0.57, 0.67));
    const pcW = mix(pc2, pc3, aside);
    const pcX = mix(w / 2, pc3 / 2 + w * 0.005, aside);
    const pcY = mix(h * 1.75, mix(y2, y3, aside), rise);
    place(pc, pcX, pcY, `scale(${pcW / pc2})`);
    const screen = { x: pcX, y: pcY + pcW * 0.994 * (0.4 - 0.5), k: (pcW * 0.774) / appW };

    // Otto, on the right.
    const agX = w - ag / 2 - w * 0.005;
    const up = spring(part(p, 0.59, 0.72));
    const agH = ag * (870 / 784);
    const agY = mix(h * 1.6, y3 + pc3 / 2 + h * 0.02 - agH / 2, up);
    // How high things may fly: on a phone, not over the words.
    const lift = phone ? Math.min(h * 0.4, y3 * 0.65) : h * 0.4;
    const head = { x: agX, y: agY - agH * 0.04 };
    const chew = part(p, 0.8, 0.87);
    const wobble = chew > 0 && chew < 1 ? Math.sin(chew * Math.PI * 7) * Math.sin(chew * Math.PI) : 0;
    const burst = part(p, 0.87, 0.95);
    const jump = burst > 0 && burst < 1 ? Math.sin(burst * Math.PI * 2.5) * (1 - burst) : 0;
    const pose = `rotate(${wobble * 5}deg) scale(${1 + wobble * 0.05 - jump * 0.06}, ${1 - wobble * 0.05 + jump * 0.09})`;
    place(back, agX, agY, pose);
    place(front, agX, agY, pose);
    const shut = p > 0.795 && p < 0.872;
    agentShut.style.visibility = shut ? "visible" : "hidden";
    agentBody.style.visibility = agentLid.style.visibility = shut ? "hidden" : "visible";
    const down = p < 0.83 ? easeOut(part(p, 0.775, 0.795)) : 1 - spring(part(p, 0.872, 0.93));
    agentLid.style.transform = `translateY(${down * 21}%) scale(1, ${1 - down * 0.1})`;

    // The app: a browser tab, then a window on the computer, then code for Otto.
    const slip = part(p, 0.235, 0.32);
    bar.style.transform = `translateY(${-easeOut(slip) * 130}%) rotate(${slip * -9}deg)`;
    bar.style.opacity = 1 - part(p, 0.27, 0.32);
    const land = glide(part(p, 0.27, 0.38));
    const start = { x: w / 2, y: y1 };
    const fly = part(p, 0.675, 0.785);
    let at = { x: mix(start.x, screen.x, land), y: mix(start.y, screen.y, land) };
    let k = mix(1, screen.k, land);
    let flip = 0;
    if (fly > 0) {
      const t = glide(fly);
      at = arc(screen, { x: head.x, y: head.y + agH * 0.13 }, lift * 1.05, t);
      k = mix(screen.k, (ag * 0.36) / appW, t);
      flip = glide(clamp(fly * 1.9)) * 180;
    }
    const tip = (1 - easeOut(arrive)) * 34;
    place(app, at.x, at.y + (1 - arrive) * h * 0.25, `perspective(1600px) rotateX(${tip}deg) rotateY(${flip}deg) rotate(${Math.sin(fly * Math.PI) * -10}deg) scale(${k})`);
    app.style.visibility = p > 0.79 ? "hidden" : "visible";

    // It really is doing something: the slider moves and the photo shrinks.
    const work = glide(part(p, 0.02, 0.2));
    knob.style.left = `${mix(100, 40, work)}%`;
    kb.textContent = `${Math.round(mix(100, 40, work))}%`;

    // Wifi off.
    const off = spring(part(p, 0.41, 0.47)) - easeOut(part(p, 0.55, 0.59));
    place(chip, Math.min(pcX + pcW * 0.3, w - box.chip / 2), pcY - pcW * 0.49, `rotate(${mix(-20, 5, off)}deg) scale(${Math.max(0, off)})`);

    // Your own version comes back out and lands on the computer.
    const home = part(p, 0.875, 0.975);
    const t = glide(home);
    const m = arc({ x: head.x, y: head.y + agH * 0.13 }, screen, lift, t);
    place(mine, m.x, m.y, `rotate(${Math.sin(home * Math.PI) * -12}deg) scale(${mix((ag * 0.3) / appW, screen.k, easeOut(home))})`);
    mine.style.visibility = home > 0 ? "visible" : "hidden";
    mine.style.zIndex = home > 0.3 ? 5 : 3;
  }

  size();
  if (still.matches) {
    draw(1);
    addEventListener("resize", () => { size(); draw(1); });
  } else {
    plan.classList.add("live");
    size();
    const target = () => {
      const r = plan.getBoundingClientRect();
      return { p: clamp(-r.top / (r.height - innerHeight)), arrive: clamp(1 - r.top / innerHeight) };
    };
    const tick = () => {
      if (!on) return;
      const { p, arrive } = target();
      shown += (p - shown) * 0.16; // a soft follow, so a mouse wheel doesn't step
      if (Math.abs(p - shown) < 0.0004) shown = p;
      draw(shown, arrive);
      // On a phone the title sits where the header would be.
      nav.classList.toggle("tuck", innerWidth <= 900 && p > 0 && p < 1);
      requestAnimationFrame(tick);
    };
    watch(plan, (seen) => {
      if (seen && !on) { on = true; shown = target().p; requestAnimationFrame(tick); }
      if (!seen) { on = false; nav.classList.remove("tuck"); }
    });
    addEventListener("resize", () => { size(); draw(shown); });
    draw(target().p);
    // Reached by keyboard: bring the last scene into view with its button.
    $(".plan-step a").addEventListener("focus", (e) => {
      if (e.currentTarget.matches(":focus-visible") && scene !== 3) scrollTo({ top: plan.offsetTop + plan.offsetHeight - innerHeight, behavior: "instant" });
    });
  }
}

/* ---------- The logo's eyes follow the pointer, and blink ---------- */
if (!still.matches) {
  const logos = $$(".wordmark").map((svg) => ({ svg, eyes: $$("ellipse", svg), face: $("ellipse", svg) }));
  let queued = false;
  addEventListener("pointermove", (e) => {
    if (queued || e.pointerType === "touch") return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      for (const { eyes, face } of logos) {
        const r = face.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const dx = e.clientX - r.right;
        const dy = e.clientY - r.top;
        const far = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, far / 160);
        eyes.forEach((eye) => (eye.style.translate = `${(dx / far) * 5 * reach}px ${(dy / far) * 4 * reach}px`));
      }
    });
  }, { passive: true });
  const blink = () => {
    logos.forEach(({ eyes }) => eyes.forEach((eye) => eye.animate(
      [{ transform: "scaleY(1)" }, { transform: "scaleY(.08)" }, { transform: "scaleY(1)" }], { duration: 170 })));
    setTimeout(blink, mix(2600, 6200, Math.random()));
  };
  setTimeout(blink, 2600);
}
