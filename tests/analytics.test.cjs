const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { createD1 } = require("./helpers.cjs");

const repositoryRoot = path.resolve(__dirname, "..");
const analyticsSource = fs.readFileSync(path.join(repositoryRoot, "analytics.js"), "utf8");
const workerSource = fs.readFileSync(
  path.join(repositoryRoot, "cloudflare", "why57-roi-intake", "worker.js"),
  "utf8"
);

function createRuntime({
  url = "https://why57.com/",
  referrer = "",
  cookie = "",
  storedFirstTouch = ""
} = {}) {
  const documentListeners = new Map();
  const dispatchedEvents = [];
  const appendedScripts = [];
  const cookieWrites = [];
  const storage = new Map();
  let cookieValue = cookie;

  if (storedFirstTouch) storage.set("why57_first_touch", storedFirstTouch);

  const document = {
    body: { dataset: {} },
    createElement() {
      return {};
    },
    dispatchEvent(event) {
      dispatchedEvents.push(event);
      const listener = documentListeners.get(event.type);
      if (listener) listener(event);
      return true;
    },
    head: {
      appendChild(script) {
        appendedScripts.push(script);
      }
    },
    readyState: "loading",
    referrer,
    title: "Why57 test page",
    addEventListener(name, listener) {
      documentListeners.set(name, listener);
    }
  };

  Object.defineProperty(document, "cookie", {
    get() {
      return cookieValue;
    },
    set(value) {
      cookieWrites.push(value);
      cookieValue = value.split(";", 1)[0];
    }
  });

  const window = {
    dataLayer: [],
    history: {
      state: null,
      replaceState(state, _title, nextUrl) {
        this.state = state;
        window.location = new URL(nextUrl, window.location.href);
      }
    },
    localStorage: {
      getItem(key) {
        return storage.get(key) || null;
      },
      setItem(key, value) {
        storage.set(key, value);
      }
    },
    location: new URL(url)
  };

  class CustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  }

  const context = vm.createContext({
    console,
    CustomEvent,
    document,
    Object,
    URL,
    window
  });

  vm.runInContext(analyticsSource, context, { filename: "analytics.js" });

  return {
    appendedScripts,
    cookieWrites,
    dispatchedEvents,
    documentListeners,
    storage,
    window
  };
}

function publicContentFiles() {
  const rootHtml = fs.readdirSync(repositoryRoot)
    .filter((name) => name.endsWith(".html") && name !== "dashboard.html")
    .map((name) => path.join(repositoryRoot, name));
  const caseStudyDirectory = path.join(repositoryRoot, "case-studies");
  const caseStudies = fs.readdirSync(caseStudyDirectory)
    .filter((name) => name.endsWith(".html"))
    .map((name) => path.join(caseStudyDirectory, name));

  return [...rootHtml, ...caseStudies];
}

test("only the live hosts load the Google tag", () => {
  for (const [url, expected] of [
    ["https://why57.com/", 1],
    ["https://www.why57.com/", 1],
    ["http://127.0.0.1:4173/", 0],
    ["https://staging.why57.com/", 0],
    ["https://why57-staging.example.dev/", 0]
  ]) {
    const runtime = createRuntime({ url });

    assert.equal(runtime.appendedScripts.length, expected, url);
    runtime.window.why57Analytics.track("call_form_opened");
    assert.equal(runtime.window.dataLayer.at(-1)[1], "call_form_opened", url);
  }
});

test("legacy internal campaign parameters are removed without removing unrelated parameters", () => {
  const runtime = createRuntime({
    url: "https://why57.com/?utm_source=why57&utm_medium=site_nav&utm_campaign=main_site_referral&keep=1",
    referrer: "https://roi.why57.com/results"
  });

  assert.equal(runtime.window.location.search, "?keep=1");
  assert.equal(runtime.window.why57Analytics.strippedLegacyCampaign, true);
  assert.equal(runtime.window.why57Analytics.firstTouch.source, "(direct)");
});

test("legitimate external campaign parameters are preserved as first touch", () => {
  const runtime = createRuntime({
    url: "https://why57.com/?utm_source=partner&utm_medium=referral&utm_campaign=summer&gclid=external-click"
  });

  assert.match(runtime.window.location.search, /utm_source=partner/);
  assert.equal(runtime.window.why57Analytics.strippedLegacyCampaign, false);
  assert.equal(runtime.window.why57Analytics.firstTouch.utm_source, "partner");
  assert.equal(runtime.window.why57Analytics.firstTouch.utm_campaign, "summer");
  assert.equal(runtime.window.why57Analytics.firstTouch.gclid, "external-click");
  assert.match(runtime.cookieWrites[0], /Domain=\.why57\.com/);
});

test("an existing first-touch record is not overwritten", () => {
  const original = encodeURIComponent(JSON.stringify({
    captured_at: "2026-01-01T00:00:00.000Z",
    source: "original_source",
    medium: "referral",
    landing_page: "/original"
  }));
  const runtime = createRuntime({
    url: "https://why57.com/?utm_source=new_source&utm_medium=cpc&utm_campaign=new_campaign",
    cookie: `why57_first_touch=${original}`
  });

  assert.equal(runtime.window.why57Analytics.firstTouch.source, "original_source");
  assert.equal(runtime.cookieWrites.length, 0);
});

test("calendar clicks fire one micro-conversion with CTA, page, and offer context", () => {
  const runtime = createRuntime();
  runtime.documentListeners.get("DOMContentLoaded")();

  const link = {
    dataset: { ctaLocation: "prototype_hero", offer: "prototype_review" },
    href: "https://calendar.app.google/booking-id",
    id: "",
    textContent: "Show Me What You Built",
    closest(selector) {
      return selector === "a[href]" ? this : null;
    }
  };
  runtime.documentListeners.get("click")({ target: link });

  const eventCommands = runtime.window.dataLayer.filter((command) => command[0] === "event");
  assert.equal(eventCommands.length, 1);
  assert.equal(eventCommands[0][1], "calendar_booking_clicked");
  assert.equal(eventCommands[0][2].conversion_stage, "micro");
  assert.equal(eventCommands[0][2].cta_location, "prototype_hero");
  assert.equal(eventCommands[0][2].offer, "prototype_review");
  assert.equal(eventCommands[0][2].page_type, "home");
});

test("explicit prototype-review CTAs fire one intent event and no completion", () => {
  const runtime = createRuntime();
  runtime.documentListeners.get("DOMContentLoaded")();

  const link = {
    dataset: {
      analyticsEvent: "prototype_review_cta_clicked",
      ctaLocation: "homepage_hero_prototype",
      offer: "prototype_review"
    },
    href: "https://why57.com/ai-app-prototype-to-production.html#send-prototype",
    id: "heroPrototypeReview",
    textContent: "Get the 5-Point Prototype Review",
    closest(selector) {
      return selector === "a[href]" ? this : null;
    }
  };
  runtime.documentListeners.get("click")({ target: link });

  const eventCommands = runtime.window.dataLayer.filter((command) => command[0] === "event");
  assert.equal(eventCommands.length, 1);
  assert.equal(eventCommands[0][1], "prototype_review_cta_clicked");
  assert.equal(eventCommands[0][2].conversion_stage, "intent");
  assert.equal(eventCommands[0][2].cta_location, "homepage_hero_prototype");
  assert.equal(eventCommands[0][2].offer, "prototype_review");
  assert.equal(eventCommands.some((command) => command[1] === "prototype_review_submitted"), false);
});

test("homepage links to the prototype review keep an explicit qualified-review analytics hook", () => {
  const homepage = fs.readFileSync(path.join(repositoryRoot, "index.html"), "utf8");
  const links = homepage.match(/<a[^>]+href="ai-app-prototype-to-production\.html"[^>]*data-analytics-event="prototype_review_cta_clicked"[^>]*>/g) || [];

  assert.ok(links.length >= 2, "Expected the homepage prototype-review links to exist");
  assert.match(homepage, /<title>Custom Software &amp; AI Automation in Sonoma County \| 57<\/title>/);
  links.forEach((link) => assert.match(link, /data-offer="prototype_review"/));
});

test("prototype-review form CTAs use the dedicated non-conversion event", () => {
  const prototypePage = fs.readFileSync(path.join(repositoryRoot, "ai-app-prototype-to-production.html"), "utf8");
  const eventHooks = prototypePage.match(/href="#send-prototype"[^>]*data-analytics-event="prototype_review_cta_clicked"/g) || [];

  assert.ok(eventHooks.length >= 1);
  assert.match(prototypePage, /id="send-prototype"/);
  assert.doesNotMatch(prototypePage, /data-analytics-event="prototype_review_submitted"/);
});

test("tracked content pages use the shared entry point and contain no legacy internal ROI campaign", () => {
  for (const file of publicContentFiles()) {
    const html = fs.readFileSync(file, "utf8");
    const relativeFile = path.relative(repositoryRoot, file);
    // the 404 page is served at any address, so its files need a full path
    const expectedSource = relativeFile === "404.html" ? "/analytics.js" : relativeFile.startsWith("case-studies/") ? "../analytics.js" : "analytics.js";
    const scriptMatches = html.match(/<script src="(?:\.\.\/|\/)?analytics\.js"><\/script>/g) || [];

    assert.equal(scriptMatches.length, 1, `${relativeFile} should load analytics.js exactly once`);
    assert.match(html, new RegExp(`<script src="${expectedSource.replace(".", "\\.")}"></script>`));
    assert.doesNotMatch(html, /utm_source=why57|utm_medium=site_nav|utm_campaign=main_site_referral/);
  }
});

test("the no-JS prototype thank-you path requires a server-authoritative receipt", () => {
  const html = fs.readFileSync(path.join(repositoryRoot, "prototype-review-thank-you.html"), "utf8");
  const receipt = fs.readFileSync(path.join(repositoryRoot, "site", "review-receipt.js"), "utf8");

  assert.equal((html.match(/<script src="analytics\.js"><\/script>/g) || []).length, 1);
  assert.doesNotMatch(html, /googletagmanager\.com\/gtag\/js/);
  assert.match(html, /id="thanksReference"/);
  assert.match(html, /site\/review-receipt\.js/);
  assert.doesNotMatch(receipt, /gtag\(['"]config['"]/);
  assert.doesNotMatch(receipt, /[?&]submission=|sessionStorage/);
  assert.match(receipt, /conversion-receipt/);
  assert.match(receipt, /result\.claimed !== true/);
  assert.match(receipt, /gtag\(['"]event['"], ['"]prototype_review_submitted['"]/);
});

test("the live prototype form keeps required lead and safety fields", () => {
  const html = fs.readFileSync(path.join(repositoryRoot, "ai-app-prototype-to-production.html"), "utf8");
  const funnel = fs.readFileSync(path.join(repositoryRoot, "site", "review-form.js"), "utf8");

  assert.match(html, /name="request_id" id="prototypeRequestId"/);
  for (const field of ["name", "email", "tool", "prototype_description", "current_users", "target_date", "blocker", "consent"]) {
    assert.match(html, new RegExp(`name="${field}"[^>]*required`), `${field} must remain required`);
  }
  assert.match(html, /name="website"[^>]*tabindex="-1"/);
  assert.match(html, /prototype-review\/form/);
  assert.match(html, /site\/review-form\.js/);
  assert.match(funnel, /result\.stored !== true \|\| result\.forwarded !== true/);
  assert.match(funnel, /receipt\.claimed === true/);
  assert.doesNotMatch(funnel, /prototype_review_submitted[\s\S]{0,300}sessionStorage/);
});

test("the ROI context worker stores clicks as events and completed outcomes as leads", async () => {
  const workerModule = await import(`data:text/javascript;base64,${Buffer.from(workerSource).toString("base64")}`);

  async function storedKeyFor(eventType) {
    const writes = [];
    const request = new Request("https://why57-roi-intake.example/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://why57.com"
      },
      body: JSON.stringify({
        event_type: eventType,
        context: { session_id: "qa-session" },
        detail: eventType === "roi_report_requested" ? {
          conversion_stage: "complete",
          request_id: "qa-request",
          email: "qa@example.com",
          consent: true,
          consent_version: "roi-report-v1-2026-07-15",
          form_elapsed_ms: 2000,
          result_summary: "QA summary"
        } : { conversion_stage: "micro" }
      })
    });
    const env = {
      INTAKE_DB: createD1(),
      ROI_REPORT_RATE_LIMIT_SALT: "qa-rate-limit-salt",
      ROI_REPORT_WEBHOOK_URL: "https://example.com/report",
      ROI_LEADS: {
        async get() {
          return null;
        },
        async put(...args) {
          writes.push(args);
        }
      },
      async fetch() {}
    };

    const originalFetch = global.fetch;
    global.fetch = async () => new Response(null, { status: 200 });

    try {
      const response = await workerModule.default.fetch(request, env);
      assert.equal(response.status, 200);
      return writes.map(([key]) => key).find((key) => !key.startsWith("latest:") && !key.startsWith("rate:"));
    } finally {
      global.fetch = originalFetch;
    }
  }

  assert.match(await storedKeyFor("calendar_booking_clicked"), /^event:/);
  assert.match(await storedKeyFor("roi_report_requested"), /^lead:/);
});

test("each page loads at most one script that can send a lead result", () => {
  const results = /(?:track|trackEvent|gtag)\((?:["']event["'],\s*)?["'](?:prototype_review_submitted|roi_report_requested|cookbook_signup_submitted|lead_submitted)["']/;
  const pages = fs.readdirSync(repositoryRoot).filter((file) => file.endsWith(".html") && file !== "dashboard.html");
  const senders = {};

  for (const page of pages) {
    const html = fs.readFileSync(path.join(repositoryRoot, page), "utf8");
    const loaded = [...html.matchAll(/<script[^>]+src="([^"?]+)/g)]
      .map((match) => match[1].replace(/^\//, ""))
      .filter((source) => !/^https?:/.test(source) && fs.existsSync(path.join(repositoryRoot, source)))
      .filter((source) => results.test(fs.readFileSync(path.join(repositoryRoot, source), "utf8")));
    if (loaded.length) senders[page] = loaded;
  }

  assert.deepEqual(senders, {
    "ai-app-prototype-to-production.html": ["site/review-form.js"],
    "ai-execution-cookbook.html": ["site/signup-form.js"],
    "prototype-review-thank-you.html": ["site/review-receipt.js"],
    "put-your-actual-voice-back-into-ai.html": ["site/signup-form.js"]
  });
});
