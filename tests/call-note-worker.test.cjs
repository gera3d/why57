const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { createD1 } = require("./helpers.cjs");

// Offline: in-memory D1 and a fake mailbox. Nothing is sent.
const root = path.join(__dirname, "..");
const workerSource = fs.readFileSync(path.join(root, "cloudflare", "why57-roi-intake", "worker.js"), "utf8");
const workerModule = import(`data:text/javascript;base64,${Buffer.from(workerSource).toString("base64")}`);
const HOUR = 60 * 60 * 1000;

function createEnv(overrides = {}) {
  const env = {
    outbox: [],
    INTAKE_DB: createD1(),
    CALL_NOTE_EMAIL: {
      async send(message) {
        await new Promise((resolve) => setImmediate(resolve));
        env.outbox.push(message);
      }
    },
    CALL_NOTE_ALERT_FROM: "website@alerts.example",
    CALL_NOTE_ALERT_TO: "team@example.com",
    CALL_NOTE_RATE_LIMIT_SALT: "fake-test-salt",
    CALL_NOTE_ALERTS_PER_HOUR: "50",
    CALL_NOTE_ALERTS_PER_DAY: "100",
    CALL_NOTE_DATA_TTL_SECONDS: "86400",
    ...overrides
  };
  return env;
}

let sequence = 0;
const callNote = (overrides = {}) => ({
  request_id: `qa-call-note-${sequence += 1}`,
  form_started_at: Date.now() - 5000,
  email: "Dana@Example.com",
  note: "What’s stuck: The same orders get typed in twice.\n\nWhat it costs us: about $650 a month.",
  page_path: "/sonoma-county-software-development.html",
  ...overrides
});

// The Worker logs every note it could not alert about. Keep those lines for the privacy checks.
async function call(request, env) {
  const originalFetch = global.fetch;
  const originalError = console.error;
  env.logs ||= [];
  global.fetch = async () => { throw new Error("network is not allowed in this test"); };
  console.error = (line) => env.logs.push(String(line));
  try {
    return await (await workerModule).default.fetch(request, env);
  } finally {
    global.fetch = originalFetch;
    console.error = originalError;
  }
}

async function send(payload, env, headers = {}) {
  const response = await call(new Request("https://intake.example/call-note", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://why57.com", "CF-Connecting-IP": "192.0.2.1", ...headers },
    body: JSON.stringify(payload)
  }), env);
  return { status: response.status, body: await response.json() };
}

// Many visitors at once, each on a different network.
const flood = (env, count, start = 0) => Promise.all(Array.from({ length: count }, (_, index) =>
  send(callNote(), env, { "CF-Connecting-IP": `10.0.${Math.floor((start + index) / 250)}.${(start + index) % 250}` })));
const rows = (env, sql) => env.INTAKE_DB.database.prepare(sql).all().map((row) => ({ ...row }));
const toCheck = (env) => rows(env, "SELECT * FROM call_notes_to_check");

test("a call note is saved, then emailed to 57 with the visitor as reply address", async () => {
  const env = createEnv();
  const { status, body } = await send(callNote(), env);
  assert.equal(status, 200);
  assert.deepEqual(body, { ok: true, stored: true, forwarded: true, alert: "sent", replayed: false });

  assert.equal(env.outbox.length, 1);
  const [message] = env.outbox;
  assert.equal(message.to, "team@example.com");
  assert.equal(message.replyTo, "dana@example.com");
  assert.equal(message.subject, "New call note from dana@example.com");
  assert.equal(message.html, undefined);
  assert.match(message.text, /> What’s stuck: The same orders get typed in twice\./);
  assert.match(message.text, /> What it costs us: about \$650 a month\./);
  assert.doesNotMatch(message.text, /call_notes_to_check/);
  assert.equal(rows(env, "SELECT alert FROM call_notes")[0].alert, "sent");
  assert.equal(toCheck(env).length, 0);
});

test("repeated and simultaneous copies of one request email once", async () => {
  const env = createEnv();
  const payload = callNote();
  await Promise.all(Array.from({ length: 5 }, () => send(payload, env)));
  const retry = await send(payload, env);
  assert.equal(retry.body.replayed, true);
  assert.equal(retry.body.forwarded, true);
  assert.equal(env.outbox.length, 1);
  assert.equal(rows(env, "SELECT number FROM call_notes").length, 1);
  assert.equal((await send({ ...payload, note: "different" }, env)).status, 409);
});

test("an email without a note still reaches 57", async () => {
  const env = createEnv();
  assert.equal((await send(callNote({ note: "" }), env)).status, 200);
  assert.match(env.outbox[0].text, /No note\. They only left their email\./);
});

test("visitor text cannot forge our lines or add email headers", async () => {
  const env = createEnv();
  await send(callNote({
    note: "hello\r\nNote number: forged\rEmail: someone@else.example",
    page_path: "/a\nNote number: forged",
    utm_source: "x\nNote number: forged"
  }), env);
  const lines = env.outbox[0].text.split("\n");
  assert.equal(lines.filter((line) => line.startsWith("Note number:")).length, 1);
  assert.equal(lines.filter((line) => line.startsWith("Email:")).length, 1);
  assert.equal((await send(callNote({ email: "a@example.com\nBcc: b@example.com" }), env)).status, 422);
  assert.equal(env.outbox.length, 1);
});

test("a failed email keeps the note, says so, and puts it on the private list", async () => {
  const env = createEnv();
  const working = env.CALL_NOTE_EMAIL;
  env.CALL_NOTE_EMAIL = { async send() { throw Object.assign(new Error("dana@example.com refused"), { code: "E_FAKE" }); } };
  const payload = callNote();
  const failed = await send(payload, env);
  assert.deepEqual(failed.body, { ok: true, stored: true, forwarded: false, alert: "failed", replayed: false });
  const replay = await send(payload, env);
  assert.equal(replay.body.stored, true);
  assert.equal(replay.body.forwarded, false);

  env.CALL_NOTE_EMAIL = { async send() { throw { code: "dana@example.com" }; } };
  await send(callNote(), env);
  assert.deepEqual(toCheck(env).map((row) => row.reason), ["Email failed (E_FAKE)", "Email failed (unknown)"]);
  assert.equal(toCheck(env)[0].email, "dana@example.com");
  assert.match(toCheck(env)[0].note, /typed in twice/);
  assert.doesNotMatch(env.logs.join("\n"), /dana|typed in twice/i);

  // The next alert carries a count only, never the waiting notes.
  env.CALL_NOTE_EMAIL = working;
  await send(callNote({ email: "lee@example.com", note: "Second visitor" }), env);
  assert.match(env.outbox[0].text, /^2 earlier saved notes have no confirmed alert\./m);
  assert.doesNotMatch(env.outbox[0].text, /dana|typed in twice/i);

  env.INTAKE_DB.database.exec("UPDATE call_notes SET checked_at = datetime('now') WHERE number = 1");
  assert.deepEqual(toCheck(env).map((row) => row.number), [2]);
});

test("a note whose result was never recorded joins the list after five minutes", async () => {
  const env = createEnv();
  await send(callNote(), env);
  env.INTAKE_DB.database.exec("UPDATE call_notes SET alert = 'pending'");
  assert.equal(toCheck(env).length, 0);
  env.INTAKE_DB.database.prepare("UPDATE call_notes SET received_at = ?").run(new Date(Date.now() - 6 * 60 * 1000).toISOString());
  assert.equal(toCheck(env)[0].reason, "Alert not confirmed");
});

test("the hourly alert limit holds under simultaneous notes and resets next hour", async (t) => {
  const start = Math.ceil(Date.now() / (24 * HOUR)) * 24 * HOUR + 10 * HOUR;
  t.mock.timers.enable({ apis: ["Date"], now: start });
  const env = createEnv({ CALL_NOTE_ALERTS_PER_HOUR: "5", CALL_NOTE_DATA_TTL_SECONDS: "864000" });
  const answers = await flood(env, 40);
  assert.equal(env.outbox.length, 5);
  assert.ok(answers.every(({ status, body }) => status === 200 && body.stored));
  assert.equal(answers.filter(({ body }) => body.alert === "over_limit" && !body.forwarded).length, 35);
  assert.equal(toCheck(env).length, 35);
  assert.ok(toCheck(env).every((row) => row.reason === "Alert limit reached"));

  t.mock.timers.setTime(start + HOUR - 1);
  await flood(env, 3, 100);
  assert.equal(env.outbox.length, 5);
  t.mock.timers.setTime(start + HOUR);
  await flood(env, 20, 200);
  assert.equal(env.outbox.length, 10);
});

test("the daily alert limit holds across hours under load and resets next day", async (t) => {
  const start = Math.ceil(Date.now() / (24 * HOUR)) * 24 * HOUR + 21 * HOUR;
  t.mock.timers.enable({ apis: ["Date"], now: start });
  const env = createEnv({ CALL_NOTE_ALERTS_PER_HOUR: "5", CALL_NOTE_ALERTS_PER_DAY: "7", CALL_NOTE_DATA_TTL_SECONDS: "864000" });
  await flood(env, 20);
  assert.equal(env.outbox.length, 5);
  t.mock.timers.setTime(start + HOUR);
  await flood(env, 20, 50);
  assert.equal(env.outbox.length, 7);
  t.mock.timers.setTime(start + 3 * HOUR - 1);
  await flood(env, 20, 100);
  assert.equal(env.outbox.length, 7);
  t.mock.timers.setTime(start + 3 * HOUR);
  await flood(env, 20, 150);
  assert.equal(env.outbox.length, 12);
});

test("a whole IPv6 /64 counts as one connection", async () => {
  const env = createEnv();
  const from = (ip) => send(callNote(), env, { "CF-Connecting-IP": ip });
  const statuses = [];
  for (let host = 1; host <= 100; host += 1) statuses.push((await from(`2001:db8:0:7::${host.toString(16)}`)).status);
  assert.equal(statuses.filter((status) => status === 200).length, 6);
  assert.equal(env.outbox.length, 6);
  assert.equal((await from("2001:0DB8:0000:0007:aaaa:bbbb:cccc:dddd")).status, 429);
  assert.equal((await from("2001:db8:0:8::1")).status, 200);
  assert.equal((await from("::ffff:192.0.2.9")).status, 200);
});

test("requests without a network address share one limit", async () => {
  const env = createEnv();
  const statuses = [];
  for (let attempt = 0; attempt < 7; attempt += 1) statuses.push((await send(callNote(), env, { "CF-Connecting-IP": "" })).status);
  assert.deepEqual(statuses, [200, 200, 200, 200, 200, 200, 429]);
});

test("the source is a campaign, a clean outside address, or unknown", async () => {
  const cases = [
    [{ utm_source: "google", utm_medium: "organic", referrer: "https://www.google.com/" }, "google / organic"],
    [{ referrer: "https://news.example/story?reader=dana@example.com#part" }, "https://news.example/story"],
    [{ referrer: "https://user:secret@news.example/story" }, "https://news.example/story"],
    [{ referrer: "https://why57.com/?utm_source=old" }, "unknown"],
    [{ referrer: "https://roi.why57.com/result?x=1" }, "unknown"],
    [{ referrer: "https://notwhy57.com/a" }, "https://notwhy57.com/a"],
    [{ referrer: "javascript:alert(1)" }, "unknown"],
    [{ referrer: "" }, "unknown"]
  ];
  for (const [overrides, expected] of cases) {
    const env = createEnv();
    await send(callNote(overrides), env);
    assert.ok(env.outbox[0].text.split("\n").includes(`Found us through: ${expected}`), expected);
    assert.equal(rows(env, "SELECT found_through FROM call_notes")[0].found_through, expected === "unknown" ? "" : expected);
  }
});

test("other websites are refused, and why57.com may ask first with OPTIONS", async () => {
  const preflight = (origin) => call(new Request("https://intake.example/call-note", {
    method: "OPTIONS",
    headers: { Origin: origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" }
  }), createEnv());
  const allowed = await preflight("https://why57.com");
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get("access-control-allow-origin"), "https://why57.com");
  assert.match(allowed.headers.get("access-control-allow-methods"), /\bPOST\b/);
  assert.match(allowed.headers.get("access-control-allow-headers"), /content-type/i);
  assert.equal((await preflight("https://unrelated.example")).status, 403);

  const env = createEnv();
  assert.equal((await send(callNote(), env, { Origin: "https://unrelated.example" })).status, 403);
  assert.equal(env.outbox.length, 0);
  assert.equal(rows(env, "SELECT number FROM call_notes").length, 0);
});

test("incomplete setup, missing start time, bad email, and bots save and send nothing", async () => {
  const settings = ["INTAKE_DB", "CALL_NOTE_EMAIL", "CALL_NOTE_ALERT_FROM", "CALL_NOTE_ALERT_TO", "CALL_NOTE_RATE_LIMIT_SALT"];
  const numbers = ["CALL_NOTE_ALERTS_PER_HOUR", "CALL_NOTE_ALERTS_PER_DAY", "CALL_NOTE_DATA_TTL_SECONDS"];
  const cases = [
    ...[...settings, ...numbers].map((name) => [callNote(), { [name]: undefined }, 503]),
    ...numbers.flatMap((name) => ["0", "-1", "1.5", "many", ""].map((value) => [callNote(), { [name]: value }, 503])),
    ...[undefined, null, "", 0, "soon"].map((value) => [callNote({ form_started_at: value }), {}, 422]),
    [callNote({ email: "nope" }), {}, 422],
    [callNote({ form_started_at: Date.now() }), {}, 202],
    [callNote({ website: "bot.example" }), {}, 202]
  ];
  for (const [payload, overrides, expected] of cases) {
    const env = createEnv(overrides);
    const { status, body } = await send(payload, env);
    assert.equal(status, expected, JSON.stringify(overrides));
    assert.notEqual(body.stored, true);
    assert.equal(env.outbox.length, 0);
    if (env.INTAKE_DB) assert.equal(rows(env, "SELECT number FROM call_notes").length, 0);
  }
});

test("saved notes have no public read route and are deleted once expired", async () => {
  const env = createEnv();
  await send(callNote(), env);
  for (const route of ["/call-note", "/call-note?number=1", "/call-notes", "/call_notes_to_check"]) {
    const text = await (await call(new Request(`https://intake.example${route}`, { headers: { Origin: "https://why57.com" } }), env)).text();
    assert.doesNotMatch(text, /dana|typed in twice/i);
  }
  const worker = (await workerModule).default;
  await worker.scheduled({}, env);
  assert.equal(rows(env, "SELECT number FROM call_notes").length, 1);
  env.INTAKE_DB.database.exec("UPDATE call_notes SET alert = 'failed', expires_at = 1");
  assert.equal(toCheck(env).length, 0);
  await worker.scheduled({}, env);
  assert.equal(rows(env, "SELECT number FROM call_notes").length, 0);
  assert.match(fs.readFileSync(path.join(root, "cloudflare", "why57-roi-intake", "wrangler.toml"), "utf8"), /\[triggers\]\ncrons = \[/);
});

test("every page with the call form carries the email field and the sender script", () => {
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

test("both copies of the privacy policy separate saved notes from the mailbox copy", () => {
  for (const file of ["privacy.html", "site/pages/privacy.js"]) {
    const source = fs.readFileSync(path.join(root, file), "utf8");
    assert.match(source, /saved in our form system for up to 180 days/);
    assert.match(source, /stays in our mailbox until we delete it/);
    assert.match(source, /we don’t receive what you typed/);
  }
});
