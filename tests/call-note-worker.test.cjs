const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { createD1 } = require("./helpers.cjs");

// Offline: fake storage, in-memory D1, and a fake mailbox. Nothing is sent.
const workerSource = fs.readFileSync(
  path.join(__dirname, "..", "cloudflare", "why57-roi-intake", "worker.js"),
  "utf8"
);
const workerModule = import(`data:text/javascript;base64,${Buffer.from(workerSource).toString("base64")}`);

function createEnv(overrides = {}) {
  const env = {
    kv: new Map(),
    outbox: [],
    INTAKE_DB: createD1(),
    ROI_LEADS: { async put(key, value, options) { env.kv.set(key, { value, options }); } },
    CALL_NOTE_EMAIL: { async send(message) { env.outbox.push(message); return { messageId: "fake" }; } },
    CALL_NOTE_ALERT_FROM: "website@alerts.example",
    CALL_NOTE_ALERT_TO: "team@example.com",
    CALL_NOTE_RATE_LIMIT_SALT: "fake-test-salt",
    ...overrides
  };
  return env;
}

const callNote = (overrides = {}) => ({
  request_id: "qa-call-note-0001",
  form_started_at: Date.now() - 5000,
  email: "Dana@Example.com",
  note: "What’s stuck: The same orders get typed in twice.\n\nWhat it costs us: about $650 a month.",
  page_path: "/sonoma-county-software-development.html",
  utm_source: "google",
  utm_medium: "organic",
  ...overrides
});

async function send(payload, env, headers = {}) {
  const originalFetch = global.fetch;
  global.fetch = async () => { throw new Error("network is not allowed in this test"); };
  try {
    const response = await (await workerModule).default.fetch(new Request("https://intake.example/call-note", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://why57.com", ...headers },
      body: JSON.stringify(payload)
    }), env);
    return { status: response.status, body: await response.json() };
  } finally {
    global.fetch = originalFetch;
  }
}

test("a call note is saved, then emailed to 57 with the visitor as reply address", async () => {
  const env = createEnv();
  const { status, body } = await send(callNote(), env);
  assert.equal(status, 200);
  assert.equal(body.stored, true);
  assert.equal(body.forwarded, true);

  assert.equal(env.outbox.length, 1);
  const [message] = env.outbox;
  assert.equal(message.to, "team@example.com");
  assert.equal(message.replyTo, "dana@example.com");
  assert.equal(message.subject, "New call note from dana@example.com");
  assert.equal(message.html, undefined);
  assert.match(message.text, /> What’s stuck: The same orders get typed in twice\./);
  assert.match(message.text, /> What it costs us: about \$650 a month\./);
  assert.match(message.text, /Found us through: google \/ organic/);

  const [[key, record]] = [...env.kv];
  assert.match(key, /^call_note:\d{4}-\d\d-\d\d:/);
  assert.equal(record.options.expirationTtl, 60 * 60 * 24 * 180);
  assert.equal(JSON.parse(record.value).email, "dana@example.com");
});

test("a repeated request does not email twice", async () => {
  const env = createEnv();
  const payload = callNote();
  await send(payload, env);
  const retry = await send(payload, env);
  assert.equal(retry.status, 200);
  assert.equal(retry.body.replayed, true);
  assert.equal(env.outbox.length, 1);
});

test("an email without a note still reaches 57", async () => {
  const env = createEnv();
  assert.equal((await send(callNote({ note: "" }), env)).status, 200);
  assert.match(env.outbox[0].text, /No note\. They only left their email\./);
});

test("visitor text cannot forge our lines or add email headers", async () => {
  const env = createEnv();
  await send(callNote({
    note: "hello\r\nReference: forged\rEmail: someone@else.example",
    page_path: "/a\nReference: forged"
  }), env);
  const lines = env.outbox[0].text.split("\n");
  assert.equal(lines.filter((line) => line.startsWith("Reference:")).length, 1);
  assert.equal(lines.filter((line) => line.startsWith("Email:")).length, 1);

  const injected = await send(callNote({ request_id: "qa-call-note-0002", email: "a@b.co\nBcc: x@y.co" }), env);
  assert.equal(injected.status, 422);
  assert.equal(env.outbox.length, 1);
});

test("a failed email keeps the note and never claims success", async () => {
  const env = createEnv({ CALL_NOTE_EMAIL: { async send() { throw Object.assign(new Error("dana@example.com refused"), { code: "E_FAKE" }); } } });
  const logged = [];
  const originalError = console.error;
  console.error = (line) => logged.push(String(line));
  let result;
  try { result = await send(callNote(), env); } finally { console.error = originalError; }
  assert.equal(result.status, 502);
  assert.equal(result.body.ok, false);
  assert.equal(env.kv.size, 1);
  assert.match(logged.join("\n"), /E_FAKE/);
  assert.doesNotMatch(logged.join("\n"), /dana@example\.com/);
});

test("missing setup, bad origins, bad email, and bots have no side effects", async () => {
  const cases = ["CALL_NOTE_EMAIL", "CALL_NOTE_ALERT_FROM", "CALL_NOTE_ALERT_TO", "CALL_NOTE_RATE_LIMIT_SALT", "ROI_LEADS", "INTAKE_DB"]
    .map((name) => [callNote(), { [name]: undefined }, {}, 503]);
  cases.push([callNote(), {}, { Origin: "https://attacker.example" }, 403]);
  cases.push([callNote({ email: "nope" }), {}, {}, 422]);
  cases.push([callNote({ website: "bot.example" }), {}, {}, 202]);
  for (const [payload, overrides, headers, expected] of cases) {
    const env = createEnv(overrides);
    assert.equal((await send(payload, env, headers)).status, expected);
    assert.equal(env.outbox.length, 0);
    assert.equal(env.kv.size, 0);
  }
});

test("one connection can send six notes an hour", async () => {
  const env = createEnv();
  const statuses = [];
  for (let attempt = 0; attempt < 7; attempt += 1) {
    statuses.push((await send(callNote({ request_id: `qa-call-note-limit-${attempt}` }), env, { "CF-Connecting-IP": "192.0.2.1" })).status);
  }
  assert.deepEqual(statuses, [200, 200, 200, 200, 200, 200, 429]);
  assert.equal(env.outbox.length, 6);
});

test("every page with the call form carries the email field and the sender script", () => {
  const root = path.join(__dirname, "..");
  const pages = ["", "case-studies"].flatMap((dir) => fs.readdirSync(path.join(root, dir))
    .filter((name) => name.endsWith(".html"))
    .map((name) => fs.readFileSync(path.join(root, dir, name), "utf8")))
    .filter((html) => html.includes('<dialog id="call"'));
  assert.equal(pages.length, 24);
  for (const html of pages) {
    assert.equal(html.split('id="callEmail"').length, 2);
    assert.equal(html.split('id="callSent"').length, 2);
    assert.equal(html.split("site/call-note.js?v=").length, 2);
  }
});
