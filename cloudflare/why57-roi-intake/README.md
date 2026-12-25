# why57 Intake Worker

> **Deployment hold.** Do not deploy this Worker from any branch without Gera's yes. See [Recovered live source](#recovered-live-source).

This Worker accepts four kinds of first-party lead context for `why57.com`:

- ROI calculator attribution at `/`
- AI prototype production-readiness review requests at `/prototype-review`
- CookBook signups at `/cookbook-signup`, with a no-JavaScript form at `/cookbook-signup/form`
- Call notes at `/call-note`, which email 57 right away

The production endpoint is `https://why57-roi-intake.gera-695.workers.dev/`.

## Recovered live source

CookBook signup handling was deployed without being committed. On 2026-12-24, `worker.js` was replaced with the exact source Cloudflare returned for `why57-roi-intake`.

- This branch adds `/call-note` on top, so its `worker.js` no longer has this hash. The exact recovered file is at commit `b48bdf9`.
- SHA-256: `5b50e9d71d735cb70b34af2636c657612daf0b0822f7dcf2d0bbf037257231ed` (57,716 bytes)
- It is Wrangler's bundled output, not the original authored file. That is why it has `__name` helpers and a `sourceMappingURL` line with no map. The original was not found.
- Deploying it with default Wrangler settings bundles it again, so the uploaded bytes would differ from this file.
- **The active live version is unverified.** The read-only access used does not show versions or deployments. Checking it is step 1 of the [release order](#release-order).
- `wrangler.toml` was not compared with the live settings. Check it, and the CookBook settings below, before any deployment.

CookBook settings, by name only: `COOKBOOK_SIGNUP_WEBHOOK_URL` (required), `COOKBOOK_SIGNUP_WEBHOOK_SECRET`, `COOKBOOK_SIGNUP_RATE_LIMIT_SALT` and `COOKBOOK_SIGNUP_DATA_TTL_SECONDS` (optional). Records use `cookbook_signup:<yyyy-mm-dd>:<uuid>` and `latest:cookbook_signup`.

## Call note alerts

The call form has an optional email field. If a visitor fills it in and presses "Pick a time", `site/call-note.js` posts their email and note here. The Worker saves the note, then asks Cloudflare to email 57 with the visitor as the reply address. "Sent" means Cloudflare accepted the email. It does not prove the email reached the inbox.

Each note is one row in the private `call_notes` table in `INTAKE_DB`. It starts as `pending` and changes to `sent`, `failed` or `over_limit`. Visitors can always book, whatever happens to the alert.

### See saved notes with no confirmed alert

There is no web page or public route for this. Only people who can sign in to the Cloudflare account can see it.

1. Sign in to Cloudflare and open **Storage & databases**, then **D1**, then **why57-intake**.
2. Open the data browser and choose **call_notes_to_check**. Or open the **Console** and run `SELECT * FROM call_notes_to_check;`
3. Each row shows the email, the note and the reason. Reply from your own mailbox.
4. To take a note off the list, run this with its number: `UPDATE call_notes SET checked_at = datetime('now') WHERE number = 12;`

The next alert email says how many notes are waiting. It never includes their contents. If email is down, no alert can say so, so someone must open this list on a schedule.

### Limits

- Six notes an hour from one connection. A whole IPv6 `/64` counts as one connection.
- An hourly and a daily limit on alerts across all visitors. Notes over the limit are saved and listed, but not emailed. A failed email still uses up one alert.
- The hour and day follow UTC, so the daily limit resets at 4 or 5 PM Pacific.

### Settings

All are required. If one is missing or invalid, the route answers `delivery_not_configured` and saves nothing.

- `CALL_NOTE_EMAIL`: a Cloudflare `send_email` binding, limited to one verified recipient
- `CALL_NOTE_ALERT_FROM`: a sender on a domain set up in Cloudflare Email Sending
- `CALL_NOTE_ALERT_TO`: the verified recipient
- `CALL_NOTE_RATE_LIMIT_SALT`: a long random secret
- `CALL_NOTE_ALERTS_PER_HOUR` and `CALL_NOTE_ALERTS_PER_DAY`: whole numbers, chosen by Gera
- `CALL_NOTE_DATA_TTL_SECONDS`: how long to keep notes. Deletion runs once a day, so set it one day shorter than the policy says. For "up to 180 days", use `15465600` (179 days).

Apply `migrations/0002_call_notes.sql` before deploying. A daily schedule in `wrangler.toml` deletes expired notes. Cloudflare's database backups can still hold them for up to 30 days. The mailbox copy is separate and stays until someone deletes it.

Use a subdomain such as `alerts.why57.com` for the sender. Setting up `why57.com` itself can add a strict DMARC record that affects normal mail from that domain.

### Known follow-ups

- A mistyped email stops the form until it is fixed or cleared.
- Browsers accept an address like `a@b`, but the Worker rejects it. The visitor is told the note could not be confirmed and can still book.
- A device clock running fast can make a real visitor look like a bot.
- Unusual Unicode line breaks, such as U+2028, are not quoted as new lines in the email.
- If the answer is lost after a note was saved, trying again can save and email it twice.
- Failures while saving a note or recording its alert need fuller tests.

## Prototype review flow

`ai-app-prototype-to-production.html` progressively enhances a normal HTML form:

- With JavaScript, the page posts JSON and shows an inline success or error state.
- Without JavaScript, the browser posts URL-encoded form data and the Worker redirects a successful request to `prototype-review-thank-you.html`.
- The Worker accepts requests only from `https://why57.com`, validates every field, limits the body to 48 KiB, uses a honeypot and timing trap, and can apply a hashed per-IP KV rate limit.
- A successful submission is stored in the existing `ROI_LEADS` KV namespace and accepted by the configured delivery webhook before the Worker reports success.
- The webhook receives the same normalized payload for CRM or inbox notification. If delivery fails after storage, KV remains the source of truth, but the form receives a non-success response instead of claiming the request arrived.

The form sends name, email, optional company, prototype URL, prototype description, tool, current-user range, blocker, target window, consent, and first-party attribution fields. It does not intentionally store the submitter's IP address or user agent.

## KV records and retention

ROI records keep their existing keys:

- `event:<yyyy-mm-dd>:<session_id>:<uuid>` for interactions such as calculator and booking-button clicks
- `lead:<yyyy-mm-dd>:<session_id>:<uuid>` only for standardized completed outcomes
- `latest:<session_id>`

Each ROI record also keeps the offer, page path, conversion stage, and available first-touch source fields. A booking-button click is an interaction, not a completed lead; the lead key is reserved for `prototype_review_submitted`, `lead_submitted`, `roi_report_requested`, and `calendar_booking_completed`.

Prototype review records use:

- `prototype_review:<yyyy-mm-dd>:<uuid>`
- `latest:prototype_review`
- `rate:prototype_review:<yyyy-mm-ddThh>:<salted-ip-hash>` for the optional hourly rate limit

Lead records expire after `ROI_DATA_TTL_SECONDS`, currently 180 days. `PROTOTYPE_REVIEW_DATA_TTL_SECONDS` can override that retention for prototype reviews. Rate-limit counters expire after one hour.

## Bindings and variables

- `ROI_LEADS` — required KV binding for all durable submissions
- `ROI_DATA_TTL_SECONDS` — default lead retention in seconds
- `PROTOTYPE_REVIEW_DATA_TTL_SECONDS` — optional prototype-specific retention override
- `ROI_REPORT_RATE_LIMIT_SALT` — secret used to hash an hourly report-request rate-limit key
- `ROI_REPORT_WEBHOOK_URL` — required secret URL for report email or CRM delivery
- `ROI_REPORT_WEBHOOK_SECRET` — optional report-specific webhook secret; falls back to `ROI_FORWARD_WEBHOOK_SECRET`

The existing binding is declared in `wrangler.toml`. Do not put webhook credentials or rate-limit salts in that file.

## Secrets and notification setup

Set these before releasing the prototype form:

```bash
npx wrangler secret put PROTOTYPE_REVIEW_RATE_LIMIT_SALT
npx wrangler secret put PROTOTYPE_REVIEW_FORWARD_WEBHOOK_URL
npx wrangler secret put PROTOTYPE_REVIEW_FORWARD_WEBHOOK_SECRET
npx wrangler secret put ROI_REPORT_RATE_LIMIT_SALT
npx wrangler secret put ROI_REPORT_WEBHOOK_URL
npx wrangler secret put ROI_REPORT_WEBHOOK_SECRET
```

- `PROTOTYPE_REVIEW_RATE_LIMIT_SALT` should be a long random value. Without it, submissions still validate and store, but KV rate limiting is disabled.
- `PROTOTYPE_REVIEW_FORWARD_WEBHOOK_URL` must be the real CRM, automation, or notification endpoint that will alert the team. Without it, the Worker returns `delivery_not_configured` and does not claim or store a successful submission.
- `PROTOTYPE_REVIEW_FORWARD_WEBHOOK_SECRET` is optional if the receiving endpoint uses another authentication mechanism. When set, it is sent as `X-Prototype-Review-Webhook-Secret`.

The existing ROI forwarding secrets remain `ROI_FORWARD_WEBHOOK_URL` and `ROI_FORWARD_WEBHOOK_SECRET`.

The root intake route accepts only `calendar_booking_clicked` and `roi_report_requested`. Booking clicks are stored as micro-conversion events. Report requests are counted as completed outcomes only after server-side email, consent-version, timing, origin, storage, and webhook checks succeed. The endpoint returns a non-success status when report delivery is not configured or fails, so the calculator never displays a false success state.

## Release order

The site currently points the form at the production Worker URL. Release in this order so the page never advertises a route the deployed Worker does not understand:

1. Get Gera's yes, then run `npx wrangler deployments status --name why57-roi-intake --json`. It only reads. Confirm that one version has 100% of traffic and that its source matches the SHA-256 above. If not, stop.
2. Configure the prototype rate-limit salt and real notification webhook.
3. From this directory, run `npx wrangler deploy`.
4. Check `GET /prototype-review`. It reports whether storage, rate limiting, and forwarding are configured without revealing their values.
5. Submit a non-sensitive test request and confirm both the KV record and notification destination.
6. Release the static site, including the funnel page, script, thank-you page, and privacy update.
7. Submit once with JavaScript and once with JavaScript disabled. Confirm the analytics event `prototype_review_submitted` appears only after a successful response.

Do not publish the static form before the Worker update.

## Local and remote checks

Validate the Worker bundle without deploying:

```bash
npx wrangler deploy --dry-run
```

After deployment, inspect the latest prototype review without printing all stored leads:

```bash
npx wrangler kv key get "latest:prototype_review" --binding ROI_LEADS --remote --text
```

Delete a test record by its exact key after QA if it is no longer needed:

```bash
npx wrangler kv key delete "prototype_review:<yyyy-mm-dd>:<uuid>" --binding ROI_LEADS --remote
```

## Related files

- `worker.js`
- `wrangler.toml`
- `../../ai-app-prototype-to-production.html`
- `../../prototype-funnel.js`
- `../../prototype-review-thank-you.html`
- `../../privacy.html`
- `../../ROI-INTEGRATION.md`
- `../../ANALYTICS.md`
