// Runs first on every staging page. Never loaded by why57.com.
// Forms answer as if they worked, goals are listed instead of counted, and
// links to the live site stay on staging.
(() => {
  "use strict";

  const INTAKE_HOST = "why57-roi-intake.gera-695.workers.dev";
  const LIVE_HOSTS = new Set(["why57.com", "www.why57.com"]);
  const LEAVES_STAGING = {
    "calendar.app.google": "On the live site this opens your booking calendar.",
    "roi.why57.com": "On the live site this opens the ROI calculator."
  };
  // The key events in Google Analytics. See ANALYTICS.md.
  const GOALS = new Set([
    "prototype_review_cta_clicked",
    "calendar_booking_clicked",
    "roi_calculator_clicked",
    "prototype_review_submitted",
    "roi_report_requested"
  ]);
  const STORE = "why57_staging_events";
  const branch = document.currentScript?.dataset.branch || "staging";

  let events = [];
  try { events = JSON.parse(sessionStorage.getItem(STORE)) || []; } catch { /* start empty */ }

  function record(name) {
    events = [{ name, page: location.pathname }, ...events].slice(0, 30);
    try { sessionStorage.setItem(STORE, JSON.stringify(events)); } catch { /* private mode */ }
    render();
  }

  // Everything the site tells Google goes through dataLayer, so listen there.
  const layer = [];
  layer.push = function push(...items) {
    items.forEach((item) => { if (item?.[0] === "event") record(String(item[1])); });
    return Array.prototype.push.apply(this, items);
  };
  window.dataLayer = layer;

  function intakeAnswer(pathname) {
    const id = "staging-test";
    if (pathname === "/conversion-receipt") {
      return { ok: true, event_type: "prototype_review_submitted", claimed: true, reference: "STAGING", submission_id: id };
    }
    return { ok: true, stored: true, forwarded: true, id, receipt: "0".repeat(64) };
  }

  const realFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input), location.href);
    if (url.hostname !== INTAKE_HOST) return realFetch(input, init);
    return Promise.resolve(new Response(JSON.stringify(intakeAnswer(url.pathname)), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    }));
  };

  const realBeacon = navigator.sendBeacon?.bind(navigator);
  if (realBeacon) {
    navigator.sendBeacon = (target, data) =>
      new URL(target, location.href).hostname === INTAKE_HOST ? true : realBeacon(target, data);
  }

  // Runs after the site's own click handlers, so its goals still register.
  window.addEventListener("click", (event) => {
    const link = event.target.closest?.("a[href]");
    if (!link || link.dataset.stagingLeave !== undefined) return;
    const url = new URL(link.href, location.href);
    if (LIVE_HOSTS.has(url.hostname)) {
      event.preventDefault();
      location.href = url.pathname + url.search + url.hash;
    } else if (LEAVES_STAGING[url.hostname]) {
      event.preventDefault();
      // An open dialog would cover the message.
      link.closest("dialog[open]")?.close();
      ask(LEAVES_STAGING[url.hostname], url.href);
    }
  });

  let root;
  let open = false;
  let notice = null;

  function ask(message, href) {
    notice = { message, href };
    open = true;
    render();
  }

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function render() {
    if (!root) return;
    const box = root.querySelector("#box");
    box.replaceChildren();

    if (open) {
      const panel = el("div", "", "panel");
      if (notice) {
        panel.append(el("p", notice.message));
        const link = el("a", "Open the real one");
        link.href = notice.href;
        link.target = "_blank";
        link.rel = "noopener";
        link.dataset.stagingLeave = "";
        panel.append(link);
      }
      panel.append(el("p", "This is not the live site. Forms don’t send and nothing counts in Analytics."));
      panel.append(el("p", `Version: ${branch}`));
      panel.append(el("h2", "What Analytics would record"));
      if (!events.length) panel.append(el("p", "Nothing yet. Tap a button on the page."));
      const list = el("ul");
      events.forEach((item) => {
        const row = el("li", item.name);
        if (GOALS.has(item.name)) row.prepend(el("b", "Goal"));
        row.append(el("small", item.page));
        list.append(row);
      });
      panel.append(list);
      box.append(panel);
    }

    const goals = events.filter((item) => GOALS.has(item.name)).length;
    const toggle = el("button", open ? "Close" : `Staging${goals ? ` · ${goals} goal${goals > 1 ? "s" : ""}` : ""}`);
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", String(open));
    toggle.addEventListener("click", () => {
      open = !open;
      if (!open) notice = null;
      render();
    });
    box.append(toggle);
  }

  // A thin tab on the left edge: the corners belong to the site's own buttons.
  document.addEventListener("DOMContentLoaded", () => {
    const host = el("div");
    host.style.cssText = "position:fixed;left:0;top:50%;transform:translateY(-50%);z-index:2147483647";
    root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>
      :host{text-align:left;font:14px/1.45 Inter,system-ui,sans-serif;color:#fff}
      button{font:600 13px/1 Inter,system-ui,sans-serif;color:#07070d;background:#fff;border:0;border-radius:0 8px 8px 0;padding:12px 3px;writing-mode:vertical-rl;cursor:pointer;box-shadow:0 2px 14px #0008}
      button:focus-visible,a:focus-visible{outline:3px solid #6cf;outline-offset:2px}
      .panel{text-align:left;box-sizing:border-box;width:min(330px,calc(100vw - 24px));max-height:60vh;overflow:auto;background:#17171f;border:1px solid #fff3;border-radius:14px;padding:16px;margin:0 0 8px 12px;box-shadow:0 8px 40px #000a}
      p{margin:0 0 10px}h2{font-size:14px;margin:14px 0 6px}ul{list-style:none;margin:0;padding:0}
      li{padding:7px 0;border-top:1px solid #fff2;overflow-wrap:anywhere}small{display:block;color:#bbb}
      b{font-size:12px;background:#fff;color:#07070d;border-radius:4px;padding:1px 6px;margin-right:7px}
      a{display:inline-block;color:#9cf;margin-bottom:14px}
    </style><div id="box"></div>`;
    document.body.append(host);
    render();
  });
})();
