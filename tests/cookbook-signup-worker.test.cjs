const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { createD1 } = require("./helpers.cjs");

// Everything here is offline: fake KV, in-memory D1, and a stubbed fetch.
const workerSource = fs.readFileSync(
  path.join(__dirname, "..", "cloudflare", "why57-roi-intake", "worker.js"),
  "utf8"
);
const workerModule = import(`data:text/javascript;base64,${Buffer.from(workerSource).toString("base64")}`);
const WORKER_ORIGIN = "https://why57-roi-intake.example";
const WEBHOOK_URL = "https://example.com/cookbook-signup";

function createEnv(overrides = {}) {
  const values = new Map();
  return {
    INTAKE_DB: createD1(),
    ROI_LEADS: { values, async put(key, value, options) { values.set(key, { value, options }); } },
    COOKBOOK_SIGNUP_WEBHOOK_URL: WEBHOOK_URL,
    ...overrides
  };
}

function signup(overrides = {}) {
  return {
    request_id: "qa-cookbook-0001",
    email: "QA@Example.com",
    consent: true,
    form_started_at: Date.now() - 5000,
    utm_source: "qa",
    ...overrides
  };
}

function post(payload, { headers = {}, form = false } = {}) {
  return new Request(`${WORKER_ORIGIN}/cookbook-signup`, {
    method: "POST",
    headers: {
      "Content-Type": form ? "application/x-www-form-urlencoded" : "application/json",
      Origin: "https://why57.com",
      ...headers
    },
    body: form ? new URLSearchParams(payload) : JSON.stringify(payload)
  });
}

async function send(request, env, deliver = () => new Response(null, { status: 204 })) {
  const originalFetch = global.fetch;
  const deliveries = [];
  global.fetch = async (url, options) => {
    deliveries.push([url, options]);
    return deliver();
  };
  try {
    const response = await (await workerModule).default.fetch(request, env);
    return { response, deliveries };
  } finally {
    global.fetch = originalFetch;
  }
}

test("a CookBook signup is stored, forwarded once, and replayed safely", async () => {
  const env = createEnv({ COOKBOOK_SIGNUP_WEBHOOK_SECRET: "fake-test-value" });
  const payload = signup();
  const first = await send(post(payload), env);
  const body = await first.response.json();

  assert.equal(first.response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.stored, true);
  assert.equal(body.forwarded, true);
  assert.equal(first.deliveries.length, 1);
  assert.equal(first.deliveries[0][0], WEBHOOK_URL);
  assert.equal(first.deliveries[0][1].headers["Idempotency-Key"], "qa-cookbook-0001");
  assert.equal(first.deliveries[0][1].headers["X-Cookbook-Signup-Webhook-Secret"], "fake-test-value");

  const keys = [...env.ROI_LEADS.values.keys()];
  assert.equal(keys.length, 2);
  assert.ok(keys.includes("latest:cookbook_signup"));
  const stored = JSON.parse(env.ROI_LEADS.values.get(keys.find((key) => key.startsWith("cookbook_signup:"))).value);
  assert.equal(stored.email, "qa@example.com");
  assert.equal(stored.event_type, "cookbook_signup_submitted");
  assert.equal(stored.consent_text_version, "cookbook-signup-v1-2026-08-02");
  assert.equal(stored.utm_source, "qa");

  const retry = await send(post(payload), env);
  const retryBody = await retry.response.json();
  assert.equal(retry.response.status, 200);
  assert.equal(retryBody.replayed, true);
  assert.equal(retryBody.id, body.id);
  assert.equal(retry.deliveries.length, 0);
});

test("CookBook signup rejects bad origins, bad fields, and bots without side effects", async () => {
  for (const [request, status, error] of [
    [post(signup(), { headers: { Origin: "https://attacker.example" } }), 403, "forbidden_origin"],
    [post(signup({ email: "nope" })), 422, "validation_failed"],
    [post(signup({ consent: false })), 422, "validation_failed"],
    [post(signup({ website: "bot.example" })), 202, undefined]
  ]) {
    const env = createEnv();
    const { response, deliveries } = await send(request, env);
    assert.equal(response.status, status);
    assert.equal((await response.json()).error, error);
    assert.equal(deliveries.length, 0);
    assert.equal(env.ROI_LEADS.values.size, 0);
  }
});

test("CookBook signup never claims success when setup or delivery fails", async () => {
  for (const [missing, error] of [
    ["INTAKE_DB", "idempotency_unavailable"],
    ["ROI_LEADS", "service_unavailable"],
    ["COOKBOOK_SIGNUP_WEBHOOK_URL", "delivery_not_configured"]
  ]) {
    const { response, deliveries } = await send(post(signup()), createEnv({ [missing]: undefined }));
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error, error);
    assert.equal(deliveries.length, 0);
  }

  const rejected = await send(post(signup()), createEnv(), () => new Response(null, { status: 500 }));
  assert.equal(rejected.response.status, 502);
  assert.equal((await rejected.response.json()).error, "delivery_failed");

  const unknown = await send(post(signup()), createEnv(), () => { throw new Error("offline"); });
  assert.equal(unknown.response.status, 502);
  assert.equal((await unknown.response.json()).error, "delivery_state_unknown");
});

test("CookBook signup limits one connection to six requests an hour", async () => {
  const env = createEnv({ COOKBOOK_SIGNUP_RATE_LIMIT_SALT: "fake-test-salt" });
  const statuses = [];
  for (let attempt = 0; attempt < 7; attempt += 1) {
    const request = post(signup({ request_id: `qa-cookbook-limit-${attempt}` }), {
      headers: { "CF-Connecting-IP": "192.0.2.1" }
    });
    statuses.push((await send(request, env)).response.status);
  }
  assert.deepEqual(statuses, [200, 200, 200, 200, 200, 200, 429]);
});

test("the no-JS CookBook form submits and redirects to the success state", async () => {
  const env = createEnv();
  const page = await send(new Request(`${WORKER_ORIGIN}/cookbook-signup/form`), env);
  const html = await page.response.text();
  const requestId = html.match(/name="request_id" value="([^"]+)"/)?.[1];
  assert.equal(page.response.status, 200);
  assert.match(html, /action="https:\/\/why57-roi-intake\.example\/cookbook-signup"/);
  assert.match(html, /name="consent"[^>]+required/);

  const { response, deliveries } = await send(post(
    signup({ request_id: requestId, consent: "yes" }),
    { form: true, headers: { Origin: WORKER_ORIGIN } }
  ), env);
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "https://why57.com/ai-execution-cookbook.html?signup=success#follow");
  assert.equal(deliveries.length, 1);
});

test("the CookBook status route reports configuration without its values", async () => {
  const env = createEnv({ COOKBOOK_SIGNUP_RATE_LIMIT_SALT: "fake-test-salt" });
  const { response } = await send(new Request(`${WORKER_ORIGIN}/cookbook-signup`), env);
  const text = await response.text();
  assert.equal(response.status, 200);
  assert.equal(JSON.parse(text).cookbook_signup.forwarding_configured, true);
  assert.ok(!text.includes(WEBHOOK_URL) && !text.includes("fake-test-salt"));
});
