// The page itself. Movement that isn't tied to a click lives in motion.js.
const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const still = matchMedia("(prefers-reduced-motion: reduce)");
const OUT = "cubic-bezier(.23, 1, .32, 1)";

/* ---------- Header ---------- */
// Steps aside on the way down, comes back on the way up.
const nav = $(".nav");
let lastY = scrollY;
addEventListener("scroll", () => {
  const y = scrollY;
  nav.classList.toggle("stuck", y > 30);
  if (Math.abs(y - lastY) < 6) return;
  nav.classList.toggle("away", y > lastY && y > 200);
  lastY = y;
}, { passive: true });

/* ---------- Otto ---------- */
const otto = $("#otto");
const body = $(".otto-in");
const lid = $(".otto-lid");
const flyers = $$(".fly, .fly-card");
let open = true;
let running = [];

// How far each piece is from Otto's open head.
function fromHead(el) {
  const head = otto.getBoundingClientRect();
  const box = el.getBoundingClientRect();
  return {
    x: head.left + head.width / 2 - (box.left + box.width / 2),
    y: head.top + head.height * 0.4 - (box.top + box.height / 2),
  };
}
function play(el, frames, options) {
  const a = el.animate(frames, { fill: "both", ...options });
  running.push(a);
  return a;
}
function stop() {
  running.forEach((a) => a.cancel());
  running = [];
}

function setOpen(next) {
  open = next;
  otto.setAttribute("aria-pressed", String(open));
  if (still.matches) {
    stop();
    otto.classList.toggle("shut", !open);
    flyers.forEach((el) => (el.style.opacity = open ? "" : 0));
    return;
  }
  // Start from wherever each piece is now, so a quick second click
  // turns it around instead of making it jump.
  const now = flyers.map((el) => {
    const { transform, opacity } = getComputedStyle(el);
    return { transform, opacity };
  });
  stop();
  if (open) popOpen(now);
  else snapShut(now);
}

function popOpen(now) {
  otto.classList.add("shut");
  const paths = flyers.map(fromHead);
  flyers.forEach((el) => (el.style.opacity = ""));
  // A squash before the pop, then the lid flies up.
  const wind = play(body, [
    { transform: "scale(1, 1)" },
    { transform: "scale(1.06, .9)" },
  ], { duration: 220, easing: OUT });
  flyers.forEach((el, i) => {
    const { x, y } = paths[i];
    const start = now[i].opacity > 0.05 && now[i].transform !== "none"
      ? now[i]
      : { transform: `translate(${x}px, ${y}px) scale(.2) rotate(${x > 0 ? 80 : -80}deg)`, opacity: 0 };
    play(el, [
      { ...start, easing: "cubic-bezier(.2, .7, .3, 1)" },
      { transform: `translate(${x * 0.72}px, ${y * 0.72 - 120}px) scale(.7) rotate(${x > 0 ? 40 : -40}deg)`, opacity: 1, offset: 0.3, easing: "cubic-bezier(.3, .1, .3, 1)" },
      { transform: "none", opacity: 1 },
    ], { duration: 950, delay: 240 + i * 45 });
  });
  wind.onfinish = () => {
    if (!open) return;
    // The headline hops as the tools fly past it.
    $$("h1 span").forEach((el, i) => play(el, [
      { transform: "none", easing: OUT },
      { transform: `translateY(-.14em) rotate(${i ? 1.2 : -1.2}deg)`, offset: 0.3, easing: "ease-in-out" },
      { transform: "translateY(.03em)", offset: 0.65, easing: "ease-in-out" },
      { transform: "none" },
    ], { duration: 560, delay: 90 + i * 50 }));
    otto.classList.remove("shut");
    play(body, [
      { transform: "scale(1.06, .9)", easing: OUT },
      { transform: "scale(.96, 1.06)", offset: 0.35, easing: "ease-in-out" },
      { transform: "scale(1.01, .985)", offset: 0.7, easing: "ease-in-out" },
      { transform: "scale(1, 1)" },
    ], { duration: 620 });
    play(lid, [
      { transform: "translateY(21%) scale(1, .9)", easing: OUT },
      { transform: "translateY(-5%) rotate(-3deg)", offset: 0.4, easing: "ease-in-out" },
      { transform: "translateY(1%) rotate(1deg)", offset: 0.72, easing: "ease-in-out" },
      { transform: "none" },
    ], { duration: 620 });
  };
}

function snapShut(now) {
  flyers.forEach((el, i) => {
    const { x, y } = fromHead(el);
    play(el, [
      now[i],
      { transform: `translate(${x}px, ${y}px) scale(.2) rotate(${x > 0 ? 80 : -80}deg)`, opacity: 0 },
    ], { duration: 340, delay: i * 18, easing: "cubic-bezier(.77, 0, .175, 1)" });
  });
  play(lid, [{ transform: "none" }, { transform: "translateY(21%) scale(1, .9)" }],
    { duration: 170, delay: 330, easing: "cubic-bezier(.77, 0, .175, 1)" }).onfinish = () => {
    if (open) return;
    otto.classList.add("shut");
    play(body, [
      { transform: "scale(1.05, .93)", easing: OUT },
      { transform: "scale(.99, 1.015)", offset: 0.5, easing: "ease-in-out" },
      { transform: "scale(1, 1)" },
    ], { duration: 380 });
  };
}
let intro = 0;
otto.addEventListener("click", () => {
  clearTimeout(intro);
  intro = -1; // a click always beats the opening moment
  setOpen(!open);
});

/* The logo's lid pops when you point at it. */
$$(".wordmark .lid").forEach((el) => el.closest("a").addEventListener("pointerenter", (e) => {
  if (still.matches || e.pointerType !== "mouse" || el.getAnimations().length) return;
  el.animate([{ transform: "none" }, { transform: "translateY(7%) scale(1, .95)", offset: 0.25 }, { transform: "translateY(-9%) rotate(-7deg)", offset: 0.55 }, { transform: "translateY(2%)", offset: 0.8 }, { transform: "none" }], { duration: 620, easing: "ease-in-out" });
}));

/* The opening moment, once Otto's pictures are ready. */
if (!still.matches && scrollY < 200 && !location.hash) {
  open = false;
  otto.classList.add("shut");
  flyers.forEach((el) => (el.style.opacity = 0));
  const loaded = (i) => i.complete || new Promise((r) => { i.onload = i.onerror = r; });
  Promise.race([
    Promise.all($$(".otto img, .fly, .result img").map(loaded)),
    new Promise((r) => setTimeout(r, 2000)),
  ]).then(() => {
    if (intro === 0) intro = setTimeout(() => setOpen(true), 450);
  });
}

/* ---------- Wifi check ---------- */
const net = $("#net");
const netText = net.textContent;
const showNet = () => {
  net.textContent = navigator.onLine ? netText : "You’re offline right now, and this page still works. Our tools will too.";
};
addEventListener("online", showNet);
addEventListener("offline", showNet);

/* ---------- The pretend tools ---------- */
// Nothing here is a real product. It shows how the real ones will work.
let tool = "mug";
const presses = {}; // how often each joke button was pressed

const pretend = {
  mug: {
    name: "Mug Shrinker",
    file: "shrink-mug.js",
    code: `function shrinkMug(mug) {
  // 1. Look at the mug. Nod slowly.
  const before = mug.size;

  // 2. Drink the coffee. Do not skip this.
  mug.coffee = 0;

  // 3. Make it smaller.
  mug.size = before * 0.4;

  // 4. Tell everyone it was very hard.
  return "Phew. Done.";
}`,
  },
  names: {
    name: "Colour Namer",
    file: "name-colours.js",
    code: `function nameColour(colour) {
  // 1. Stare at the colour.
  const feeling = stareAt(colour, "a bit too long");

  // 2. Think of lunch.
  const food = whatIsInTheFridge();

  // 3. Mix the two together.
  const name = feeling + " " + food;

  // 4. Act like it took all week.
  return name; // "Forgotten Salad"
}`,
  },
  excuse: {
    name: "Excuse Writer",
    file: "write-excuse.js",
    code: `function writeExcuse(who, howBelievable) {
  // 1. Do not say the dog ate it.
  const animal = "goose";

  // 2. Blame something nobody can check.
  const blame = pick([animal, "the wifi", "the moon"]);

  // 3. Smile.
  smile({ teeth: true });

  // 4. Or ship on time, and never need this file.
  return "Sorry. It was " + blame + ".";
}`,
  },
};

// Each press of a toy moves to its next entry, then starts again.
Object.assign(pretend.mug, {
  pic: "mug", tip: "Click the mug to shrink it.", label: "Shrink the mug",
  turns: [[1, "This mug is far too big."], [0.72, "28% less mug."], [0.46, "Good for very small coffees."], [0.24, "Ants say thank you."], [0.08, "Now nobody can find it."]],
});
Object.assign(pretend.names, {
  pic: "tool-swatches", tip: "Click the paint card for a new colour.", label: "Name another colour",
  turns: [["#66883b", "Forgotten Salad"], ["#fed448", "Fake Cheese"], ["#88352a", "Old Brick"], ["#d7d9d7", "Monday Grey"], ["#f7947c", "Almost Salmon"], ["#1f4d3a", "Quiet Frog"], ["#efe3c6", "Cold Coffee Foam"]],
});
Object.assign(pretend.excuse, {
  pic: "goose", tip: "Click the goose for a new excuse.", label: "Ask the goose for another excuse",
  turns: ["Sorry. A goose has my laptop.", "The wifi is feeling shy today.", "We found a bug. It has a family now.", "The moon was in the way.", "The orange wasn’t orange enough.", "I’m famous. Just not yet."].map((l) => [0, l]),
});

const HOP = [
  { scale: "1 1", easing: "ease-out" },
  { scale: "1.16 .78", offset: 0.22, easing: "ease-out" },
  { scale: ".92 1.12", translate: "0 -7%", offset: 0.55, easing: "ease-in" },
  { scale: "1.06 .94", offset: 0.82 },
  { scale: "1 1" },
];
const POP = [
  { scale: ".6 .3", opacity: 0, easing: "cubic-bezier(.2, .8, .3, 1)" },
  { scale: "1.05 1.09", opacity: 1, offset: 0.5, easing: "ease-in-out" },
  { scale: ".985 .97", opacity: 1, offset: 0.76, easing: "ease-in-out" },
  { scale: "1 1", opacity: 1 },
];
const move = (el, frames, options) => (still.matches ? null : el.animate(frames, options));

// The same toy runs in the browser page and in the desktop app.
function makeToy(button, line, room) {
  let at = 0;
  const draw = () => {
    const [value, words] = pretend[tool].turns[at];
    line.textContent = words;
    if (tool === "mug") button.firstChild.style.transform = `scale(${value})`;
    if (tool !== "names") return;
    button.style.setProperty("--c", value);
    button.querySelector("b").textContent = words;
    room?.style.setProperty("--page", `color-mix(in oklab, ${value}, var(--card) 62%)`);
  };
  button.addEventListener("click", () => {
    at = (at + 1) % pretend[tool].turns.length;
    draw();
    button.getAnimations().forEach((a) => a.cancel());
    move(button, HOP, { duration: 420 });
    move(line, POP, { duration: 380 });
  });
  return () => {
    at = 0;
    button.setAttribute("aria-label", pretend[tool].label);
    button.dataset.toy = tool;
    if (tool === "names") {
      const card = document.createElement("span");
      card.className = "paint";
      card.append(document.createElement("i"), document.createElement("b"));
      button.replaceChildren(card);
    } else {
      const img = new Image();
      img.src = `../assets/img/${pretend[tool].pic}.webp`;
      img.alt = "";
      button.replaceChildren(img);
    }
    room?.style.removeProperty("--page");
    draw();
  };
}

/* ---------- Step 2: a browser tab opens and the tool is just there ---------- */
const browser = $("#browser");
const page = $("#page");
const address = $("#tab-address");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const setPage = makeToy($("#toy"), $("#line"), page);
let load = 0; // only the newest page load may draw

async function openPage(act = true) {
  const mine = ++load;
  const where = pretend[tool].name.toLowerCase().replace(" ", "-");
  setPage();
  page.dataset.tool = tool;
  $("#tip").textContent = pretend[tool].tip;
  $("#answer").textContent = "";
  $("#tab-name").textContent = pretend[tool].name;
  $(".tab-on img").src = `../assets/img/${pretend[tool].pic}.webp`;
  address.textContent = where;
  browser.className = "browser";
  if (!act || still.matches) return;
  browser.classList.add("typing");
  for (let i = 0; i <= where.length; i++) {
    address.textContent = where.slice(0, i);
    await pause(38);
    if (mine !== load) return;
  }
  browser.classList.add("loading");
  await pause(480);
  if (mine !== load) return;
  browser.className = "browser";
  move($("#toy"), POP, { duration: 620, fill: "backwards" });
  [...$(".page-say").children].forEach((el, i) => move(el, [{ translate: "0 1.6rem", opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: 420, delay: 120 + i * 70, easing: OUT, fill: "backwards" }));
}
$("#reload").addEventListener("click", () => openPage());

// Give the next joke in the list, then start again.
function joke(key, list) {
  presses[key] = (presses[key] ?? -1) + 1;
  return list[presses[key] % list.length];
}
// Say something on a button for a moment, then put its own words back.
const answer = (key, list) => () => {
  $("#answer").textContent = joke(key, list);
  move($("#answer"), POP, { duration: 380 });
};
$("#install").addEventListener("click", answer("install", ["There’s nothing to install. You’re already using it.", "Still nothing to install.", "You really like installing things."]));
$("#pay").addEventListener("click", answer("pay", ["It’s free. Put your wallet away.", "Still free. Buy a real mug instead.", "We don’t even have a till."]));

/* ---------- Picking a tool ---------- */
function pick(name, act = true) {
  tool = name;
  $$(".picker [role=tab]").forEach((tab) => {
    const on = tab.dataset.tool === name;
    tab.setAttribute("aria-selected", on);
    tab.tabIndex = on ? 0 : -1;
    if (on) $("#bench").setAttribute("aria-labelledby", tab.id);
  });
  openPage(act);
  build(false);
}
const tabs = $$(".picker [role=tab]");
tabs.forEach((t, i) => {
  t.addEventListener("click", () => pick(t.dataset.tool));
  t.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = tabs[(i + step + tabs.length) % tabs.length];
    pick(next.dataset.tool);
    next.focus();
  });
});

/* ---------- Step 3: a sentence and some files become an app ---------- */
const desk = $("#desk");
const icon = $("#icon");
const app = $("#app");
const cursor = $("#cursor");
const reply = $("#reply");
const ticks = $$("#todo li");
const setApp = makeToy($("#app-toy"), $("#app-line"));
let turn = 0; // only the newest hand-over may move things
const look = () => $("input[name=look]:checked").value;

function openApp(act = true) {
  app.hidden = false;
  $("#desk-tip").hidden = true;
  if (!act) return;
  const a = app.getBoundingClientRect();
  const i = icon.getBoundingClientRect();
  app.style.transformOrigin = `${i.x + i.width / 2 - a.x}px ${i.y + i.height / 2 - a.y}px`;
  move(app, [
    { transform: "scale(.05)", opacity: 0, easing: "cubic-bezier(.2, .8, .3, 1)" },
    { transform: "scale(1.04)", opacity: 1, offset: 0.65, easing: "ease-in-out" },
    { transform: "none", opacity: 1 },
  ], { duration: 460 });
}
function closeApp() {
  app.hidden = true;
  $("#desk-tip").hidden = false;
}
icon.addEventListener("click", () => {
  turn++; // the visitor got there first, so the show stops here
  ticks.forEach((li) => li.classList.add("done"));
  cursor.getAnimations().forEach((a) => a.cancel());
  cursor.hidden = true;
  openApp();
});
$("#app-close").addEventListener("click", () => { closeApp(); icon.focus({ preventScroll: true }); });

// Throw a copy of something across the step, from one spot to another.
function fly(el, to, { delay = 0, duration = 900, grow = 0.25, turnBy = 14 } = {}) {
  const base = $("#code").getBoundingClientRect();
  const a = el.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const copy = el.cloneNode(true);
  copy.removeAttribute("id");
  $$("[id]", copy).forEach((x) => x.removeAttribute("id"));
  copy.setAttribute("aria-hidden", "true");
  copy.inert = true;
  copy.classList.add("flying");
  Object.assign(copy.style, { left: `${a.x - base.x}px`, top: `${a.y - base.y}px`, width: `${a.width}px`, height: `${a.height}px` });
  $("#code").append(copy);
  const x = b.x + b.width / 2 - a.x - a.width / 2;
  const y = b.y + b.height / 2 - a.y - a.height / 2;
  return copy.animate([
    { transform: "none", easing: OUT },
    { transform: `translate(0, -1.4rem) rotate(${-turnBy / 3}deg) scale(1.05)`, offset: 0.25, easing: "ease-in" },
    { transform: `translate(${x * 0.5}px, ${y * 0.5 - 60}px) rotate(${turnBy / 2}deg) scale(${(1 + grow) / 2})`, offset: 0.62, easing: "ease-out" },
    { transform: `translate(${x}px, ${y}px) rotate(${turnBy}deg) scale(${grow})` },
  ], { duration, delay, fill: "backwards" }).finished.catch(() => {}).then(() => copy.remove());
}

async function build(act = true) {
  const mine = ++turn;
  const late = async (ms) => { await pause(ms); return mine !== turn; };
  const t = pretend[tool];
  const own = look() === "yours";
  desk.dataset.look = look();
  $("#ask-look").textContent = own ? "Make it pink and lime, like I always wanted." : "Use the design in the files.";
  $("#code-name").textContent = t.file;
  $("#icon-name").textContent = $("#app-name").textContent = t.name;
  $("#icon-pic").src = `../assets/img/${t.pic}.webp`;
  setApp();
  $$(".flying").forEach((el) => el.remove());
  cursor.hidden = true;
  const words = own ? "Done. Very brave colours. Want to change anything? Just ask." : "Done. Want to change anything? Just ask.";
  if (!act || still.matches) {
    ticks.forEach((li) => li.classList.add("done"));
    icon.style.visibility = "";
    reply.textContent = words;
    openApp(false);
    return;
  }
  const tick = (n) => {
    ticks[n].classList.add("done");
    move(ticks[n], [{ scale: "1.08" }, { scale: "1" }], { duration: 300, easing: OUT });
  };
  ticks.forEach((li) => li.classList.remove("done"));
  icon.style.visibility = "hidden";
  app.hidden = true;
  $("#desk-tip").hidden = true;
  reply.textContent = "Waiting for something to do.";
  fly($("#note"), $("#agent-box"));
  fly($("#files"), $("#agent-box"), { delay: 260, turnBy: -16 });
  if (await late(1000)) return;
  move($("#agent-box"), HOP, { duration: 420 });
  reply.textContent = "Nice sentence.";
  tick(0);
  if (await late(650)) return;
  tick(1);
  reply.textContent = "Nothing nasty in here.";
  if (await late(650)) return;
  tick(2);
  reply.textContent = "Nice computer. Bit dusty.";
  if (await late(800)) return;
  tick(3);
  reply.textContent = "The simple way will do.";
  if (await late(450)) return;
  // The icon jumps out of the agent and lands on the desktop.
  if (await late(350)) return;
  const i = icon.getBoundingClientRect();
  const g = $("#agent-box").getBoundingClientRect();
  const x = g.x + g.width / 2 - i.x - i.width / 2;
  const y = g.y + g.height / 2 - i.y - i.height / 2;
  icon.style.visibility = "";
  move(icon, [
    { transform: `translate(${x}px, ${y}px) scale(.3) rotate(-30deg)`, easing: "ease-out" },
    { transform: `translate(${x / 2}px, ${Math.min(y, 0) - 70}px) scale(1.5) rotate(10deg)`, offset: 0.5, easing: "ease-in" },
    { transform: "scale(1.25, .7)", offset: 0.82, easing: "ease-out" },
    { transform: "scale(.94, 1.08)", offset: 0.92, easing: "ease-in-out" },
    { transform: "none" },
  ], { duration: 950 });
  if (await late(950)) return;
  tick(4);
  reply.textContent = "It’s on your desktop.";
  $("#desk-tip").hidden = false;
  if (await late(450)) return;
  // A pointer shows what to do with it.
  cursor.hidden = false;
  const d = desk.getBoundingClientRect();
  const to = `translate(${i.x + i.width / 2 - d.x}px, ${i.y + i.height * 0.35 - d.y}px)`;
  move(cursor, [
    { transform: `translate(${d.width * 0.8}px, ${d.height * 1.02}px)`, easing: "cubic-bezier(.4, 0, .2, 1)" },
    { transform: to, offset: 0.72 },
    { transform: `${to} scale(.8)`, offset: 0.84 },
    { transform: to },
  ], { duration: 1150, fill: "forwards" });
  if (await late(980)) return;
  move(icon, [{ scale: ".88" }, { scale: "1" }], { duration: 260, easing: OUT });
  openApp();
  if (await late(500)) return;
  cursor.getAnimations().forEach((a) => a.cancel());
  cursor.hidden = true;
  // The agent stays around for changes, and the app gives a hop.
  if (await late(500)) return;
  tick(5);
  reply.textContent = words;
  move(app, HOP, { duration: 420 });
}
$("#agent").addEventListener("click", () => build());
$$("input[name=look]").forEach((r) => r.addEventListener("change", () => build()));


pick("mug", false);
// Each step acts itself out once, when someone gets there.
for (const [el, act] of [[browser, openPage], [$("#hand"), build]]) {
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    act();
  }, { threshold: innerWidth > 1080 ? 0.45 : 0.25 }).observe(el);
}

/* ---------- Email ---------- */
$("#signup").addEventListener("submit", (e) => {
  const input = $("#address");
  const msg = $("#signup-msg");
  const ok = input.checkValidity();
  input.setAttribute("aria-invalid", String(!ok));
  if (!ok) {
    e.preventDefault();
    msg.textContent = input.value.trim() ? "That email doesn’t look right. Check it and try again." : "Type your email first.";
    input.focus();
    return;
  }
  // The form itself opens Substack with the address filled in.
  msg.textContent = "Opening Substack. Press Subscribe there to finish.";
});

/* ---------- The films: play only while you can see them ---------- */
{
  const reel = $(".reel");
  const films = $$(".reel video");
  const io = new IntersectionObserver((seen) => seen.forEach(({ target: v, isIntersecting }) => {
    if (still.matches) return; // the still picture stays
    if (isIntersecting) v.play().catch(() => {}); else v.pause();
  }), { threshold: 0.5 });
  films.forEach((v) => io.observe(v));
  $$("[data-reel]").forEach((b) => b.addEventListener("click", () => {
    reel.scrollBy({ left: b.dataset.reel * (reel.firstElementChild.offsetWidth + 24), behavior: still.matches ? "auto" : "smooth" });
  }));
  const ends = () => {
    $("[data-reel='-1']").disabled = reel.scrollLeft < 8;
    $("[data-reel='1']").disabled = reel.scrollLeft > reel.scrollWidth - reel.clientWidth - 8;
  };
  reel.addEventListener("scroll", ends, { passive: true });
  addEventListener("resize", ends);
  ends();
}
