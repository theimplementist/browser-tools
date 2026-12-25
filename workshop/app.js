/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
// "Download the app": the browser adds this page to the computer, with its own icon and window.
// It opens straight from our site, on Windows and Mac. There is no installer and no file to run.
(() => {
  let ask = null; let box = null;
  const inApp = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  // The browser says when it can add the app by itself. Keep that for the button.
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e; if (box?.open) box.querySelector(".app-go").hidden = false; });
  addEventListener("appinstalled", () => { ask = null; if (box?.open) box.close(); });

  const steps = () => {
    const ua = navigator.userAgent; const again = "Open it from its icon any time.";
    if (/iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return ["Tap the Share button.", "Tap “Add to Home Screen”.", again];
    if (/Android/.test(ua)) return ["Open your browser’s menu.", "Tap “Add to Home screen” or “Install”.", again];
    if (/Edg\//.test(ua)) return ["Open the menu with three dots, at the top right.", "Choose “More tools”, then “Apps”, then “Install this site as an app”.", again];
    if (/Chrome\//.test(ua)) return ["Open the menu with three dots, at the top right.", "Choose “Cast, save and share”, then “Install page as app”.", again];
    if (/Macintosh/.test(ua) && /Safari\//.test(ua) && !/Firefox/.test(ua)) return ["Open the File menu, at the top of the screen.", "Choose “Add to Dock”.", again];
    return ["Copy this page’s address.", /Windows/.test(ua) ? "Open it in Edge. It’s already on your computer." : "Open it in Chrome, Edge or Safari.", "Press “Download the app” there."];
  };
  const go = async () => { if (!ask) return false; const e = ask; ask = null; await e.prompt(); return true; };
  const show = (name) => {
    if (!box) {
      const css = document.createElement("style");
      css.textContent = `.app-box { width: min(30rem, calc(100vw - 2rem)); padding: 1.75rem; border: 0; border-radius: var(--r-inner); background: var(--card); color: var(--ink); } .app-box::backdrop { background: #0e162699; } .app-box h2 { font-size: 1.75rem; } .app-box ol { margin: 1.25rem 0 1.5rem; padding-left: 1.4rem; list-style: decimal; } .app-box li + li { margin-top: .6rem; } .app-box div { display: flex; flex-wrap: wrap; gap: .75rem; }`;
      box = document.createElement("dialog"); box.className = "app-box"; box.setAttribute("aria-labelledby", "app-box-title");
      box.innerHTML = `<h2 id="app-box-title"></h2><ol></ol><div><button class="btn app-go" type="button">Add it now</button><button class="btn app-no" type="button">Close</button></div>`;
      box.querySelector(".app-go").onclick = async () => { box.close(); await go(); };
      box.querySelector(".app-no").onclick = () => box.close();
      box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
      document.head.append(css); document.body.append(box);
    }
    box.querySelector("h2").textContent = `Get ${name} as an app`;
    box.querySelector(".app-go").hidden = !ask;
    box.querySelector("ol").replaceChildren(...steps().map((s) => Object.assign(document.createElement("li"), { textContent: s })));
    box.showModal();
  };
  window.GetApp = { inApp, get: async (name) => { if (!(await go())) show(name); } };
})();
