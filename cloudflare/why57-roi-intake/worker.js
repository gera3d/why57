var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.js
var ALLOWED_ORIGINS = /* @__PURE__ */ new Set([
  "https://roi.why57.com",
  "https://why57.com"
]);
var SITE_ORIGIN = "https://why57.com";
var PROTOTYPE_REVIEW_PATH = "/prototype-review";
var PROTOTYPE_NO_JS_FORM_PATH = "/prototype-review/form";
var COOKBOOK_SIGNUP_PATH = "/cookbook-signup";
var COOKBOOK_SIGNUP_NO_JS_FORM_PATH = "/cookbook-signup/form";
var CALL_NOTE_PATH = "/call-note";
var CONVERSION_RECEIPT_PATH = "/conversion-receipt";
var DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 180;
var MAX_BODY_BYTES = 48 * 1024;
var RATE_LIMIT_ATTEMPTS = 6;
var RATE_LIMIT_TTL_SECONDS = 60 * 60;
var CONSENT_TEXT_VERSION = "2026-07-15";
var ROI_REPORT_CONSENT_VERSION = "roi-report-v1-2026-07-15";
var COOKBOOK_SIGNUP_CONSENT_VERSION = "cookbook-signup-v1-2026-08-02";
var MIN_REPORT_FORM_TIME_MS = 1500;
var REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{8,120}$/;
var ALLOWED_ROI_EVENTS = /* @__PURE__ */ new Set([
  "calendar_booking_clicked",
  "roi_report_requested"
]);
var COMPLETED_OUTCOME_EVENTS = /* @__PURE__ */ new Set([
  "prototype_review_submitted",
  "lead_submitted",
  "roi_report_requested",
  "calendar_booking_completed"
]);
var ALLOWED_TOOLS = /* @__PURE__ */ new Set([
  "claude",
  "chatgpt",
  "lovable",
  "replit",
  "bolt",
  "v0",
  "cursor",
  "other"
]);
var ALLOWED_USER_STAGES = /* @__PURE__ */ new Set([
  "none",
  "just_me",
  "testers_1_10",
  "active_11_100",
  "active_100_plus"
]);
var ALLOWED_TARGET_DATES = /* @__PURE__ */ new Set([
  "asap",
  "within_30_days",
  "one_to_three_months",
  "three_to_six_months",
  "exploring"
]);
var RequestError = class extends Error {
  static {
    __name(this, "RequestError");
  }
  constructor(status, code, message, fields = void 0) {
    super(message);
    this.name = "RequestError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
};
function corsHeaders(origin = SITE_ORIGIN) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}
__name(corsHeaders, "corsHeaders");
function json(data, { status = 200, origin = SITE_ORIGIN } = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders(origin),
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
__name(json, "json");
function compactObject(value) {
  return Object.fromEntries(
    Object.entries(value).filter(([, item]) => item !== "" && item !== null && item !== void 0)
  );
}
__name(compactObject, "compactObject");
function cleanText(value, maxLength) {
  if (typeof value !== "string" && typeof value !== "number") return "";
  return String(value).replace(/\u0000/g, "").trim().slice(0, maxLength);
}
__name(cleanText, "cleanText");
function isAllowedUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch (_error) {
    return false;
  }
}
__name(isAllowedUrl, "isAllowedUrl");
function isEmail(value) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
__name(isEmail, "isEmail");
function isConsentGranted(value) {
  if (value === true) return true;
  return ["1", "on", "true", "yes"].includes(cleanText(value, 8).toLowerCase());
}
__name(isConsentGranted, "isConsentGranted");
function getRequestOrigin(request) {
  return request.headers.get("origin") || "";
}
__name(getRequestOrigin, "getRequestOrigin");
function getAllowedCorsOrigin(request) {
  const origin = getRequestOrigin(request);
  return ALLOWED_ORIGINS.has(origin) ? origin : SITE_ORIGIN;
}
__name(getAllowedCorsOrigin, "getAllowedCorsOrigin");
function hasAllowedSiteContext(request, { allowWorkerOrigin = false } = {}) {
  const origin = getRequestOrigin(request);
  if (ALLOWED_ORIGINS.has(origin)) return true;
  if (allowWorkerOrigin && origin === new URL(request.url).origin) return true;
  if (origin) return false;
  const referer = request.headers.get("referer");
  if (!referer) return false;
  try {
    const refererOrigin = new URL(referer).origin;
    return ALLOWED_ORIGINS.has(refererOrigin) || allowWorkerOrigin && refererOrigin === new URL(request.url).origin;
  } catch (_error) {
    return false;
  }
}
__name(hasAllowedSiteContext, "hasAllowedSiteContext");
function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
__name(randomToken, "randomToken");
function prototypeNoJsFormResponse(request) {
  const requestId = crypto.randomUUID();
  const action = `${new URL(request.url).origin}${PROTOTYPE_REVIEW_PATH}`;
  const body = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>Send your prototype | 57</title>
  <style>body{margin:0;background:#07070d;color:#ededee;font:16px/1.55 Inter,-apple-system,BlinkMacSystemFont,sans-serif}main{max-width:720px;margin:0 auto;padding:48px 20px 72px}h1{font-size:clamp(2rem,8vw,3.4rem);line-height:1.05;margin:0 0 12px}p{color:rgba(237,237,239,.7)}form{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:32px;padding:24px;border:1px solid rgba(255,255,255,.12);border-radius:16px;background:rgba(255,255,255,.04)}label{display:grid;gap:7px;font-weight:650;font-size:.88rem}.full{grid-column:1/-1}input,select,textarea{width:100%;box-sizing:border-box;border:1px solid rgba(255,255,255,.18);border-radius:8px;background:#111119;color:#fff;font:inherit;padding:12px}textarea{min-height:112px;resize:vertical}.consent{display:grid;grid-template-columns:20px 1fr;gap:10px;align-items:start}.consent input{width:18px;height:18px}button{border:0;border-radius:8px;background:#e04c28;color:#fff;font:inherit;font-weight:700;padding:14px 18px;cursor:pointer}a{color:#ffb090}@media(max-width:640px){main{padding-top:30px}form{grid-template-columns:1fr;padding:18px}.full{grid-column:1}}</style>
</head>
<body><main>
  <p>57 prototype review</p>
  <h1>Send the prototype. Get a five-point readiness review.</h1>
  <p>This secure fallback works without JavaScript. Do not include passwords, API keys, private customer data, or access we have not agreed to review.</p>
  <form action="${action}" method="post">
    <input type="hidden" name="request_id" value="${requestId}">
    <input type="hidden" name="event_type" value="prototype_review_submitted">
    <input type="hidden" name="site_source" value="why57_prototype_no_js">
    <input type="hidden" name="page_url" value="${SITE_ORIGIN}/ai-app-prototype-to-production.html">
    <label>Your name *<input name="name" autocomplete="name" minlength="2" maxlength="100" required></label>
    <label>Work email *<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
    <label>Built with *<select name="tool" required><option value="">Choose a tool</option><option value="claude">Claude</option><option value="chatgpt">ChatGPT</option><option value="lovable">Lovable</option><option value="replit">Replit</option><option value="bolt">Bolt</option><option value="v0">v0</option><option value="cursor">Cursor</option><option value="other">Another or mixed stack</option></select></label>
    <label>Current users *<select name="current_users" required><option value="">Choose one</option><option value="none">None yet</option><option value="just_me">Only me or my team</option><option value="testers_1_10">1\u201310 testers</option><option value="active_11_100">11\u2013100 active users</option><option value="active_100_plus">More than 100 active users</option></select></label>
    <label class="full">What does it help someone do? *<textarea name="prototype_description" minlength="20" maxlength="2000" required></textarea></label>
    <label>Target date *<select name="target_date" required><option value="">Choose a window</option><option value="asap">As soon as responsibly possible</option><option value="within_30_days">Within 30 days</option><option value="one_to_three_months">1\u20133 months</option><option value="three_to_six_months">3\u20136 months</option><option value="exploring">Exploring</option></select></label>
    <label>Prototype URL (optional)<input name="prototype_url" type="url" maxlength="500"></label>
    <label class="full">What is blocking the next step? *<textarea name="blocker" minlength="10" maxlength="1500" required></textarea></label>
    <input name="website" tabindex="-1" autocomplete="off" hidden>
    <label class="full consent"><input name="consent" type="checkbox" value="yes" required><span>I agree that 57 may use this information to review my prototype and contact me about this request. I have not included secrets or private customer data. See the <a href="${SITE_ORIGIN}/privacy.html">Privacy Policy</a>. *</span></label>
    <button class="full" type="submit">Send My Prototype</button>
  </form>
</main></body></html>`;
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
__name(prototypeNoJsFormResponse, "prototypeNoJsFormResponse");
function cookbookSignupNoJsFormResponse(request) {
  const requestId = crypto.randomUUID();
  const action = `${new URL(request.url).origin}${COOKBOOK_SIGNUP_PATH}`;
  const body = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>Follow the AI Executive Cookbook | 57</title>
  <style>body{margin:0;background:#090a12;color:#f3f1ef;font:16px/1.55 Inter,-apple-system,BlinkMacSystemFont,sans-serif}main{max-width:640px;margin:0 auto;padding:52px 20px 72px}h1{font-size:clamp(2rem,8vw,3.6rem);line-height:1.03;margin:0 0 14px;letter-spacing:-.05em}p{color:rgba(243,241,239,.7)}form{display:grid;gap:16px;margin-top:30px;padding:24px;border:1px solid rgba(255,255,255,.14);border-radius:16px;background:rgba(255,255,255,.04)}label{display:grid;gap:7px;font-weight:650;font-size:.88rem}input{width:100%;box-sizing:border-box;border:1px solid rgba(255,255,255,.2);border-radius:8px;background:#11121d;color:#fff;font:inherit;padding:12px}.consent{grid-template-columns:20px 1fr;gap:10px;align-items:start;font-weight:400;line-height:1.55}.consent input{width:18px;height:18px;margin:2px 0 0}button{border:0;border-radius:8px;background:#ff7748;color:#1b1113;font:inherit;font-weight:700;padding:14px 18px;cursor:pointer}a{color:#ffc36d}</style>
</head>
<body><main>
  <p>57 \xB7 AI Executive Cookbook</p>
  <h1>Follow the cookbook.</h1>
  <p>Get new, practical recipes for teaching the AI systems you already use the context, rules, and review points that make real work move.</p>
  <form action="${action}" method="post">
    <input type="hidden" name="request_id" value="${requestId}">
    <input type="hidden" name="form_started_at" value="${Date.now()}">
    <input type="hidden" name="site_source" value="why57_ai_execution_cookbook_no_js">
    <input type="hidden" name="page_url" value="${SITE_ORIGIN}/ai-execution-cookbook.html">
    <input name="website" tabindex="-1" autocomplete="off" hidden>
    <label>Work email *<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
    <label class="consent"><input name="consent" type="checkbox" value="yes" required><span>I want to receive AI Executive Cookbook updates from 57. I can unsubscribe at any time. See the <a href="${SITE_ORIGIN}/privacy.html">Privacy Policy</a>.</span></label>
    <button type="submit">Follow the cookbook</button>
  </form>
</main></body></html>`;
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
__name(cookbookSignupNoJsFormResponse, "cookbookSignupNoJsFormResponse");
function isHtmlFormRequest(request) {
  const contentType = request.headers.get("content-type") || "";
  const accept = request.headers.get("accept") || "";
  return contentType.includes("application/x-www-form-urlencoded") && !accept.includes("application/json");
}
__name(isHtmlFormRequest, "isHtmlFormRequest");
function htmlErrorResponse({ status, title, message, returnUrl = `${SITE_ORIGIN}/ai-app-prototype-to-production.html#send-prototype`, returnLabel = "Return to your prototype request" }) {
  const body = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>${title} | 57</title>
  <style>body{margin:0;background:#07070d;color:#ededee;font:16px/1.65 Inter,-apple-system,BlinkMacSystemFont,sans-serif}main{max-width:660px;margin:12vh auto;padding:32px}div{padding:32px;border:1px solid rgba(255,255,255,.12);border-radius:16px;background:rgba(255,255,255,.04)}h1{font-size:2rem;line-height:1.15;margin:0 0 14px}p{color:rgba(237,237,239,.66);margin:0 0 24px}a{display:inline-block;padding:12px 18px;border-radius:8px;background:#e04c28;color:#fff;text-decoration:none;font-weight:650}a:focus{outline:3px solid #ff7940;outline-offset:3px}</style>
</head>
<body><main><div><h1>${title}</h1><p>${message}</p><a href="${returnUrl}">${returnLabel}</a></div></main></body>
</html>`;
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
__name(htmlErrorResponse, "htmlErrorResponse");
function prototypeErrorResponse(request, error) {
  if (isHtmlFormRequest(request)) {
    const content = error.status === 429 ? {
      title: "Please try again later",
      message: "We have received several requests from this connection. Wait an hour, then return to the form and try again."
    } : error.status >= 500 ? {
      title: "The review service is temporarily unavailable",
      message: "Your prototype was not submitted. Please return to the form and try again in a few minutes."
    } : {
      title: "Please check your prototype request",
      message: "One or more answers could not be accepted. Return to the form, check each required field, and submit again."
    };
    return htmlErrorResponse({ status: error.status, ...content });
  }
  return json({
    ok: false,
    error: error.code,
    message: error.message,
    ...error.fields ? { fields: error.fields } : {}
  }, {
    status: error.status,
    origin: getAllowedCorsOrigin(request)
  });
}
__name(prototypeErrorResponse, "prototypeErrorResponse");
async function readBoundedBody(request) {
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    throw new RequestError(413, "payload_too_large", "The submitted form is too large.");
  }
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytesRead = 0;
  let body = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytesRead += value.byteLength;
    if (bytesRead > MAX_BODY_BYTES) {
      await reader.cancel("payload_too_large");
      throw new RequestError(413, "payload_too_large", "The submitted form is too large.");
    }
    body += decoder.decode(value, { stream: true });
  }
  return body + decoder.decode();
}
__name(readBoundedBody, "readBoundedBody");
async function parseRequestPayload(request) {
  const contentType = request.headers.get("content-type") || "";
  const body = await readBoundedBody(request);
  if (contentType.includes("application/json")) {
    let payload;
    try {
      payload = JSON.parse(body);
    } catch (_error) {
      throw new RequestError(400, "invalid_json", "The request body is not valid JSON.");
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new RequestError(400, "invalid_payload", "The request body must be an object.");
    }
    return payload;
  }
  if (contentType.includes("application/x-www-form-urlencoded")) {
    return Object.fromEntries(new URLSearchParams(body));
  }
  throw new RequestError(415, "unsupported_media_type", "Use JSON or a standard HTML form submission.");
}
__name(parseRequestPayload, "parseRequestPayload");
function normalizePayload(payload = {}, request) {
  const context = payload?.context || {};
  const detail = payload?.detail || {};
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return compactObject({
    id: crypto.randomUUID(),
    received_at: now,
    sent_at: cleanText(payload?.sent_at, 40) || now,
    event_type: cleanText(payload?.event_type, 80) || "unclassified_event",
    site_source: cleanText(detail.site_source || context.site_source, 120) || null,
    page_url: cleanText(detail.page_url, 1e3) || null,
    referrer: cleanText(detail.referrer, 1e3) || null,
    session_id: cleanText(context.session_id, 120) || null,
    recommendation: cleanText(context.recommendation, 120) || null,
    readiness_score: Number.isFinite(Number(context.readiness_score)) ? Number(context.readiness_score) : null,
    break_even_months: Number.isFinite(Number(context.break_even_months)) ? Number(context.break_even_months) : null,
    project_type: cleanText(context.project_type, 120) || null,
    build_estimate_mid: Number.isFinite(Number(context.build_estimate_mid)) ? Number(context.build_estimate_mid) : null,
    utm_source: cleanText(context.utm_source, 120) || null,
    utm_medium: cleanText(context.utm_medium, 120) || null,
    utm_campaign: cleanText(context.utm_campaign, 160) || null,
    cta_location: cleanText(detail.cta_location, 120) || null,
    offer: cleanText(detail.offer, 120) || null,
    page_path: cleanText(detail.page_path || context.page_path, 500) || null,
    conversion_stage: cleanText(detail.conversion_stage, 40) || null,
    first_touch_source: cleanText(detail.first_touch?.source || context.first_touch_source, 120) || null,
    first_touch_medium: cleanText(detail.first_touch?.medium || context.first_touch_medium, 120) || null,
    first_touch_campaign: cleanText(detail.first_touch?.utm_campaign || context.first_touch_campaign, 160) || null,
    origin: request.headers.get("origin") || null
  });
}
__name(normalizePayload, "normalizePayload");
function validateRoiPayload(payload, request) {
  const eventType = cleanText(payload?.event_type, 80);
  if (!ALLOWED_ROI_EVENTS.has(eventType)) {
    throw new RequestError(400, "unsupported_event", "This ROI event is not supported.");
  }
  const normalized = normalizePayload(payload, request);
  if (eventType !== "roi_report_requested") return normalized;
  const detail = payload?.detail || {};
  const email = cleanText(detail.email, 254).toLowerCase();
  const requestId = cleanText(detail.request_id, 120);
  const consentVersion = cleanText(detail.consent_version, 80);
  const formElapsedMs = Number(detail.form_elapsed_ms);
  if (!isEmail(email)) throw new RequestError(422, "invalid_email", "Enter a valid email address.");
  if (!REQUEST_ID_PATTERN.test(requestId)) {
    throw new RequestError(422, "invalid_request_id", "A valid request identifier is required.");
  }
  if (!isConsentGranted(detail.consent) || consentVersion !== ROI_REPORT_CONSENT_VERSION) {
    throw new RequestError(422, "consent_required", "Consent is required before the report can be sent.");
  }
  if (!Number.isFinite(formElapsedMs) || formElapsedMs < MIN_REPORT_FORM_TIME_MS) {
    throw new RequestError(429, "request_too_fast", "Please wait a moment before sending the report request.");
  }
  return compactObject({
    ...normalized,
    request_id: requestId,
    email,
    consent: true,
    consent_version: consentVersion,
    result_summary: cleanText(detail.result_summary, 2e3),
    recommended_plan: cleanText(JSON.stringify(detail.recommended_plan || {}), 4e3)
  });
}
__name(validateRoiPayload, "validateRoiPayload");
function validatePrototypePayload(payload, request) {
  const data = {
    request_id: cleanText(payload.request_id, 120),
    name: cleanText(payload.name, 100),
    email: cleanText(payload.email, 254).toLowerCase(),
    company: cleanText(payload.company, 160),
    prototype_url: cleanText(payload.prototype_url, 500),
    prototype_description: cleanText(payload.prototype_description, 2e3),
    tool: cleanText(payload.tool, 40).toLowerCase(),
    current_users: cleanText(payload.current_users, 40).toLowerCase(),
    blocker: cleanText(payload.blocker, 1500),
    target_date: cleanText(payload.target_date, 40).toLowerCase(),
    consent: isConsentGranted(payload.consent),
    site_source: cleanText(payload.site_source, 120) || "why57_ai_prototype_page",
    page_url: cleanText(payload.page_url, 1e3),
    referrer: cleanText(payload.referrer, 1e3),
    session_id: cleanText(payload.session_id, 120),
    utm_source: cleanText(payload.utm_source, 120),
    utm_medium: cleanText(payload.utm_medium, 120),
    utm_campaign: cleanText(payload.utm_campaign, 160)
  };
  const fields = {};
  if (!REQUEST_ID_PATTERN.test(data.request_id)) fields.request_id = "Reload the form to create a valid request identifier.";
  if (data.name.length < 2) fields.name = "Enter your name.";
  if (!isEmail(data.email)) fields.email = "Enter a valid email address.";
  if (data.prototype_url && !isAllowedUrl(data.prototype_url)) fields.prototype_url = "Enter a full http:// or https:// URL.";
  if (data.prototype_description.length < 20) fields.prototype_description = "Describe who the prototype is for and what it does.";
  if (!ALLOWED_TOOLS.has(data.tool)) fields.tool = "Choose the tool you used.";
  if (!ALLOWED_USER_STAGES.has(data.current_users)) fields.current_users = "Choose the closest current-user range.";
  if (data.blocker.length < 10) fields.blocker = "Tell us what is blocking the next step.";
  if (!ALLOWED_TARGET_DATES.has(data.target_date)) fields.target_date = "Choose a target window.";
  if (!data.consent) fields.consent = "Consent is required before we can review and respond.";
  if (Object.keys(fields).length) {
    throw new RequestError(422, "validation_failed", "Please check the highlighted fields.", fields);
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return compactObject({
    id: crypto.randomUUID(),
    received_at: now,
    event_type: "prototype_review_submitted",
    ...data,
    consent_text_version: CONSENT_TEXT_VERSION,
    origin: getRequestOrigin(request) || null
  });
}
__name(validatePrototypePayload, "validatePrototypePayload");
function validateCookbookSignupPayload(payload, request) {
  const data = {
    request_id: cleanText(payload.request_id, 120),
    email: cleanText(payload.email, 254).toLowerCase(),
    consent: isConsentGranted(payload.consent),
    site_source: cleanText(payload.site_source, 120) || "why57_ai_execution_cookbook",
    page_url: cleanText(payload.page_url, 1e3),
    referrer: cleanText(payload.referrer, 1e3),
    session_id: cleanText(payload.session_id, 120),
    utm_source: cleanText(payload.utm_source, 120),
    utm_medium: cleanText(payload.utm_medium, 120),
    utm_campaign: cleanText(payload.utm_campaign, 160)
  };
  const fields = {};
  if (!REQUEST_ID_PATTERN.test(data.request_id)) fields.request_id = "Reload the form to create a valid request identifier.";
  if (!isEmail(data.email)) fields.email = "Enter a valid email address.";
  if (!data.consent) fields.consent = "Consent is required before we can send cookbook updates.";
  if (Object.keys(fields).length) {
    throw new RequestError(422, "validation_failed", "Please check the highlighted fields.", fields);
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return compactObject({
    id: crypto.randomUUID(),
    received_at: now,
    event_type: "cookbook_signup_submitted",
    ...data,
    consent_text_version: COOKBOOK_SIGNUP_CONSENT_VERSION,
    origin: getRequestOrigin(request) || null
  });
}
__name(validateCookbookSignupPayload, "validateCookbookSignupPayload");
function looksAutomated(payload) {
  if (cleanText(payload.website, 200)) return true;
  const startedAt = Number(payload.form_started_at);
  if (!Number.isFinite(startedAt) || startedAt <= 0) return false;
  const elapsed = Date.now() - startedAt;
  return elapsed < 1200 || elapsed < -1e4;
}
__name(looksAutomated, "looksAutomated");
async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
__name(sha256Hex, "sha256Hex");
function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}
__name(stableStringify, "stableStringify");
async function payloadHash(normalized) {
  const stablePayload = { ...normalized };
  delete stablePayload.id;
  delete stablePayload.received_at;
  delete stablePayload.sent_at;
  delete stablePayload.origin;
  return sha256Hex(stableStringify(stablePayload));
}
__name(payloadHash, "payloadHash");
async function getRequestRecord(env, requestId) {
  return env.INTAKE_DB.prepare(
    "SELECT request_id, event_type, submission_id, payload_hash, status, stored, forwarded, receipt_token, receipt_consumed_at, response_status, error_code, error_message, created_at, updated_at FROM intake_requests WHERE request_id = ?1 LIMIT 1"
  ).bind(requestId).first();
}
__name(getRequestRecord, "getRequestRecord");
async function claimRequest(env, normalized) {
  if (!env.INTAKE_DB) {
    throw new RequestError(503, "idempotency_unavailable", "Submission idempotency is not configured.");
  }
  const hash = await payloadHash(normalized);
  const receiptToken = randomToken();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const inserted = await env.INTAKE_DB.prepare(`
    INSERT INTO intake_requests (
      request_id, event_type, submission_id, payload_hash, status,
      stored, forwarded, receipt_token, created_at, updated_at
    ) VALUES (?1, ?2, ?3, ?4, 'processing', 0, 0, ?5, ?6, ?6)
    ON CONFLICT(request_id) DO NOTHING
    RETURNING request_id, event_type, submission_id, payload_hash, status, stored, forwarded, receipt_token, receipt_consumed_at, response_status, error_code, error_message, created_at, updated_at
  `).bind(
    normalized.request_id,
    normalized.event_type,
    normalized.id,
    hash,
    receiptToken,
    now
  ).first();
  if (inserted) return { owner: true, record: inserted };
  const existing = await getRequestRecord(env, normalized.request_id);
  if (!existing) {
    throw new RequestError(503, "idempotency_unavailable", "The prior request outcome could not be read.");
  }
  if (existing.event_type !== normalized.event_type || existing.payload_hash !== hash) {
    throw new RequestError(409, "idempotency_conflict", "This request identifier was already used for different submission data.");
  }
  return { owner: false, record: existing };
}
__name(claimRequest, "claimRequest");
async function markRequestDelivered(env, requestId) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const record = await env.INTAKE_DB.prepare(`
    UPDATE intake_requests
    SET status = 'delivered', stored = 1, forwarded = 1, response_status = 200,
        error_code = NULL, error_message = NULL, updated_at = ?1
    WHERE request_id = ?2 AND status = 'processing'
    RETURNING request_id, event_type, submission_id, payload_hash, status, stored, forwarded, receipt_token, receipt_consumed_at, response_status, error_code, error_message, created_at, updated_at
  `).bind(now, requestId).first();
  if (!record) {
    throw new RequestError(500, "delivery_state_unknown", "Delivery succeeded but its authoritative state could not be finalized.");
  }
  return record;
}
__name(markRequestDelivered, "markRequestDelivered");
async function markRequestFailed(env, requestId, error) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await env.INTAKE_DB.prepare(`
    UPDATE intake_requests
    SET status = 'failed', stored = 0, forwarded = 0, response_status = ?1,
        error_code = ?2, error_message = ?3, updated_at = ?4
    WHERE request_id = ?5 AND status = 'processing'
  `).bind(error.status, error.code, error.message, now, requestId).run();
}
__name(markRequestFailed, "markRequestFailed");
async function consumeRateLimit(env, request, prefix, salt, ip = request.headers.get("cf-connecting-ip")) {
  if (!ip || !salt) return { enabled: false, limited: false };
  if (!env.INTAKE_DB) {
    throw new RequestError(503, "idempotency_unavailable", "Submission idempotency is not configured.");
  }
  const now = Date.now();
  const windowKey = new Date(now).toISOString().slice(0, 13);
  const hash = await sha256Hex(`${salt}:${ip}`);
  const key = `${prefix}:${windowKey}:${hash}`;
  const updatedAt = new Date(now).toISOString();
  await env.INTAKE_DB.prepare("DELETE FROM intake_rate_limits WHERE expires_at < ?1").bind(now).run();
  const counter = await env.INTAKE_DB.prepare(`
    INSERT INTO intake_rate_limits (rate_key, request_count, expires_at, updated_at)
    VALUES (?1, 1, ?2, ?3)
    ON CONFLICT(rate_key) DO UPDATE SET
      request_count = intake_rate_limits.request_count + 1,
      expires_at = excluded.expires_at,
      updated_at = excluded.updated_at
    RETURNING request_count
  `).bind(key, now + RATE_LIMIT_TTL_SECONDS * 1e3, updatedAt).first();
  const count = Number(counter?.request_count || 0);
  return { enabled: true, limited: count > RATE_LIMIT_ATTEMPTS, count };
}
__name(consumeRateLimit, "consumeRateLimit");
function consumePrototypeRateLimit(env, request) {
  return consumeRateLimit(env, request, "prototype_review", env.PROTOTYPE_REVIEW_RATE_LIMIT_SALT);
}
__name(consumePrototypeRateLimit, "consumePrototypeRateLimit");
function consumeRoiReportRateLimit(env, request) {
  return consumeRateLimit(env, request, "roi_report", env.ROI_REPORT_RATE_LIMIT_SALT);
}
__name(consumeRoiReportRateLimit, "consumeRoiReportRateLimit");
function consumeCookbookSignupRateLimit(env, request) {
  return consumeRateLimit(env, request, "cookbook_signup", env.COOKBOOK_SIGNUP_RATE_LIMIT_SALT);
}
__name(consumeCookbookSignupRateLimit, "consumeCookbookSignupRateLimit");
async function persistLead(env, normalized) {
  if (!env.ROI_LEADS) return { stored: false, reason: "missing_kv_binding" };
  const timestamp = Date.parse(normalized.sent_at || normalized.received_at || (/* @__PURE__ */ new Date()).toISOString());
  const day = new Date(Number.isFinite(timestamp) ? timestamp : Date.now()).toISOString().slice(0, 10);
  const sessionId = normalized.session_id || "anonymous";
  const recordType = COMPLETED_OUTCOME_EVENTS.has(normalized.event_type) ? "lead" : "event";
  const key = `${recordType}:${day}:${sessionId}:${normalized.id}`;
  const latestKey = `latest:${sessionId}`;
  const expirationTtl = Number(env.ROI_DATA_TTL_SECONDS || DEFAULT_TTL_SECONDS);
  const body = JSON.stringify(normalized);
  await Promise.all([
    env.ROI_LEADS.put(key, body, { expirationTtl }),
    env.ROI_LEADS.put(latestKey, body, { expirationTtl })
  ]);
  return { stored: true, key, latest_key: latestKey, expiration_ttl: expirationTtl };
}
__name(persistLead, "persistLead");
async function persistPrototypeReview(env, normalized) {
  if (!env.ROI_LEADS) {
    throw new RequestError(503, "service_unavailable", "The review service is not configured.");
  }
  const day = normalized.received_at.slice(0, 10);
  const key = `prototype_review:${day}:${normalized.id}`;
  const latestKey = "latest:prototype_review";
  const expirationTtl = Number(env.PROTOTYPE_REVIEW_DATA_TTL_SECONDS || env.ROI_DATA_TTL_SECONDS || DEFAULT_TTL_SECONDS);
  const body = JSON.stringify(normalized);
  await Promise.all([
    env.ROI_LEADS.put(key, body, { expirationTtl }),
    env.ROI_LEADS.put(latestKey, body, { expirationTtl })
  ]);
  return { key, latest_key: latestKey, expiration_ttl: expirationTtl };
}
__name(persistPrototypeReview, "persistPrototypeReview");
async function persistCookbookSignup(env, normalized) {
  if (!env.ROI_LEADS) {
    throw new RequestError(503, "service_unavailable", "The cookbook signup service is not configured.");
  }
  const day = normalized.received_at.slice(0, 10);
  const key = `cookbook_signup:${day}:${normalized.id}`;
  const latestKey = "latest:cookbook_signup";
  const expirationTtl = Number(env.COOKBOOK_SIGNUP_DATA_TTL_SECONDS || env.ROI_DATA_TTL_SECONDS || DEFAULT_TTL_SECONDS);
  const body = JSON.stringify(normalized);
  await Promise.all([
    env.ROI_LEADS.put(key, body, { expirationTtl }),
    env.ROI_LEADS.put(latestKey, body, { expirationTtl })
  ]);
  return { key, latest_key: latestKey, expiration_ttl: expirationTtl };
}
__name(persistCookbookSignup, "persistCookbookSignup");
async function forwardLead(env, normalized) {
  const isReport = normalized.event_type === "roi_report_requested";
  const webhookUrl = isReport ? env.ROI_REPORT_WEBHOOK_URL : env.ROI_FORWARD_WEBHOOK_URL;
  if (!webhookUrl) {
    if (isReport) throw new RequestError(503, "delivery_not_configured", "Report delivery is not configured.");
    return { forwarded: false, configured: false };
  }
  const headers = {
    "Content-Type": "application/json"
  };
  if (normalized.request_id) {
    headers["Idempotency-Key"] = normalized.request_id;
    headers["X-Why57-Request-Id"] = normalized.request_id;
  }
  const webhookSecret = isReport ? env.ROI_REPORT_WEBHOOK_SECRET || env.ROI_FORWARD_WEBHOOK_SECRET : env.ROI_FORWARD_WEBHOOK_SECRET;
  if (webhookSecret) {
    headers["X-ROI-Webhook-Secret"] = webhookSecret;
  }
  const response = await fetch(webhookUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(normalized)
  });
  return {
    forwarded: response.ok,
    configured: true,
    status: response.status
  };
}
__name(forwardLead, "forwardLead");
async function forwardPrototypeReview(env, normalized) {
  if (!env.PROTOTYPE_REVIEW_FORWARD_WEBHOOK_URL) return { forwarded: false, configured: false };
  const headers = {
    "Content-Type": "application/json"
  };
  headers["Idempotency-Key"] = normalized.request_id;
  headers["X-Why57-Request-Id"] = normalized.request_id;
  if (env.PROTOTYPE_REVIEW_FORWARD_WEBHOOK_SECRET) {
    headers["X-Prototype-Review-Webhook-Secret"] = env.PROTOTYPE_REVIEW_FORWARD_WEBHOOK_SECRET;
  }
  const response = await fetch(env.PROTOTYPE_REVIEW_FORWARD_WEBHOOK_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(normalized)
  });
  return {
    forwarded: response.ok,
    configured: true,
    status: response.status
  };
}
__name(forwardPrototypeReview, "forwardPrototypeReview");
async function forwardCookbookSignup(env, normalized) {
  if (!env.COOKBOOK_SIGNUP_WEBHOOK_URL) return { forwarded: false, configured: false };
  const headers = {
    "Content-Type": "application/json",
    "Idempotency-Key": normalized.request_id,
    "X-Why57-Request-Id": normalized.request_id
  };
  if (env.COOKBOOK_SIGNUP_WEBHOOK_SECRET) {
    headers["X-Cookbook-Signup-Webhook-Secret"] = env.COOKBOOK_SIGNUP_WEBHOOK_SECRET;
  }
  const response = await fetch(env.COOKBOOK_SIGNUP_WEBHOOK_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(normalized)
  });
  return {
    forwarded: response.ok,
    configured: true,
    status: response.status
  };
}
__name(forwardCookbookSignup, "forwardCookbookSignup");
function successPayload(record, { replayed = false } = {}) {
  return {
    ok: true,
    id: record.submission_id,
    request_id: record.request_id,
    stored: Boolean(record.stored),
    forwarded: Boolean(record.forwarded),
    receipt: record.receipt_token,
    replayed
  };
}
__name(successPayload, "successPayload");
function prototypeSuccessResponse(request, record, options = {}) {
  if (isHtmlFormRequest(request)) {
    const location = `${SITE_ORIGIN}/prototype-review-thank-you.html?receipt=${encodeURIComponent(record.receipt_token)}`;
    return new Response(null, {
      status: 303,
      headers: {
        "Location": location,
        "Cache-Control": "no-store"
      }
    });
  }
  return json(successPayload(record, options), {
    origin: getAllowedCorsOrigin(request)
  });
}
__name(prototypeSuccessResponse, "prototypeSuccessResponse");
function roiSuccessResponse(request, record, options = {}) {
  return json(successPayload(record, options), {
    origin: getAllowedCorsOrigin(request)
  });
}
__name(roiSuccessResponse, "roiSuccessResponse");
function cookbookSignupSuccessResponse(request, record, options = {}) {
  if (isHtmlFormRequest(request)) {
    return new Response(null, {
      status: 303,
      headers: {
        "Location": `${SITE_ORIGIN}/ai-execution-cookbook.html?signup=success#follow`,
        "Cache-Control": "no-store"
      }
    });
  }
  return json(successPayload(record, options), {
    origin: getAllowedCorsOrigin(request)
  });
}
__name(cookbookSignupSuccessResponse, "cookbookSignupSuccessResponse");
function cookbookSignupErrorResponse(request, error) {
  if (isHtmlFormRequest(request)) {
    const content = error.status === 429 ? {
      title: "Please try again later",
      message: "We have received several signup requests from this connection. Wait an hour, then return to the form and try again."
    } : error.status >= 500 ? {
      title: "The signup service is temporarily unavailable",
      message: "Your address was not added. Please return to the form and try again in a few minutes."
    } : {
      title: "Please check your signup",
      message: "Enter a valid email address, confirm your consent, and submit again."
    };
    return htmlErrorResponse({
      status: error.status,
      ...content,
      returnUrl: `${SITE_ORIGIN}/ai-execution-cookbook.html#follow`,
      returnLabel: "Return to the cookbook signup"
    });
  }
  return json({
    ok: false,
    error: error.code,
    message: error.message,
    ...error.fields ? { fields: error.fields } : {}
  }, {
    status: error.status,
    origin: getAllowedCorsOrigin(request)
  });
}
__name(cookbookSignupErrorResponse, "cookbookSignupErrorResponse");
function filteredResponse(request) {
  return json({
    ok: true,
    stored: false,
    forwarded: false,
    filtered: true
  }, {
    status: 202,
    origin: getAllowedCorsOrigin(request)
  });
}
__name(filteredResponse, "filteredResponse");
function previousRequestResponse(request, record, kind) {
  if (record.status === "delivered") {
    if (kind === "prototype") return prototypeSuccessResponse(request, record, { replayed: true });
    if (kind === "cookbook") return cookbookSignupSuccessResponse(request, record, { replayed: true });
    return roiSuccessResponse(request, record, { replayed: true });
  }
  if (record.status === "failed") {
    const error = new RequestError(
      Number(record.response_status || 500),
      record.error_code || "submission_failed",
      record.error_message || "The prior submission attempt failed."
    );
    if (kind === "prototype") return prototypeErrorResponse(request, error);
    if (kind === "cookbook") return cookbookSignupErrorResponse(request, error);
    return json({ ok: false, error: error.code, message: error.message, replayed: true }, {
      status: error.status,
      origin: getAllowedCorsOrigin(request)
    });
  }
  const pending = new RequestError(202, "request_processing", "This request is already being processed.");
  if (kind === "prototype" && isHtmlFormRequest(request)) {
    return htmlErrorResponse({ status: 409, title: "Your request is still processing", message: "Do not submit it again. Return in a moment and check your email." });
  }
  if (kind === "cookbook" && isHtmlFormRequest(request)) {
    return htmlErrorResponse({
      status: 409,
      title: "Your signup is still processing",
      message: "Do not submit it again. Return in a moment and check your email.",
      returnUrl: `${SITE_ORIGIN}/ai-execution-cookbook.html#follow`,
      returnLabel: "Return to the cookbook signup"
    });
  }
  return json({ ok: false, pending: true, replayed: true, error: pending.code, message: pending.message }, {
    status: pending.status,
    origin: getAllowedCorsOrigin(request)
  });
}
__name(previousRequestResponse, "previousRequestResponse");
// One home or office usually controls a whole IPv6 /64, so count it as one sender.
function clientNetwork(request) {
  const ip = (request.headers.get("cf-connecting-ip") || "").trim().toLowerCase();
  if (!ip) return "unknown";
  if (!ip.includes(":")) return ip;
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return mapped[1];
  const [head, tail] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = tail === void 0 ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return `${groups.slice(0, 4).map((group) => (parseInt(group, 16) || 0).toString(16)).join(":")}::/64`;
}
// Our own pages are not a source, and other sites' query strings can hold personal data.
function externalReferrer(value) {
  try {
    const url = new URL(cleanText(value, 1e3));
    if (!/^https?:$/.test(url.protocol) || /(^|\.)why57\.com$/.test(url.hostname)) return "";
    return `${url.origin}${url.pathname}`.slice(0, 300);
  } catch (_error) {
    return "";
  }
}
function validateCallNotePayload(payload) {
  const oneLine = (value, maxLength) => cleanText(value, maxLength).replace(/\s+/g, " ");
  const campaign = [payload.utm_source, payload.utm_medium, payload.utm_campaign].map((value) => oneLine(value, 120)).filter(Boolean).join(" / ");
  const startedAt = Number(payload.form_started_at);
  const data = {
    request_id: cleanText(payload.request_id, 120),
    email: cleanText(payload.email, 254).toLowerCase(),
    note: cleanText(payload.note, 2e3).replace(/\r\n?/g, "\n"),
    page_path: oneLine(payload.page_path, 300).split(/[?#]/)[0],
    found_through: campaign || externalReferrer(payload.referrer)
  };
  const fields = {};
  if (!REQUEST_ID_PATTERN.test(data.request_id)) fields.request_id = "Reload the page to create a valid request identifier.";
  if (!isEmail(data.email)) fields.email = "Enter a valid email address.";
  if (!Number.isFinite(startedAt) || startedAt <= 0) fields.form_started_at = "Reload the page and try again.";
  if (Object.keys(fields).length) {
    throw new RequestError(422, "validation_failed", "Please check the highlighted fields.", fields);
  }
  return data;
}
// Every setting is required, so a missing limit can never mean "no limit".
function callNoteSettings(env) {
  const [perHour, perDay, keepSeconds] = [env.CALL_NOTE_ALERTS_PER_HOUR, env.CALL_NOTE_ALERTS_PER_DAY, env.CALL_NOTE_DATA_TTL_SECONDS].map(Number);
  const complete = env.INTAKE_DB && env.CALL_NOTE_EMAIL?.send && env.CALL_NOTE_ALERT_FROM && env.CALL_NOTE_ALERT_TO && env.CALL_NOTE_RATE_LIMIT_SALT;
  if (!complete || ![perHour, perDay, keepSeconds].every((value) => Number.isSafeInteger(value) && value > 0)) return null;
  return { perHour, perDay, keepSeconds };
}
// One statement checks both limits and counts both, so simultaneous notes cannot slip past.
async function reserveCallNoteAlert(env, settings) {
  const now = Date.now();
  const iso = new Date(now).toISOString();
  const reserved = await env.INTAKE_DB.prepare(`
    INSERT INTO intake_rate_limits (rate_key, request_count, expires_at, updated_at)
    SELECT column1, 1, column2, ?5
    FROM (VALUES (?1, ?2), (?3, ?4))
    WHERE COALESCE((SELECT request_count FROM intake_rate_limits WHERE rate_key = ?1), 0) < ?6
      AND COALESCE((SELECT request_count FROM intake_rate_limits WHERE rate_key = ?3), 0) < ?7
    ON CONFLICT(rate_key) DO UPDATE SET
      request_count = intake_rate_limits.request_count + 1,
      updated_at = excluded.updated_at
    RETURNING rate_key
  `).bind(
    `call_note_alerts:hour:${iso.slice(0, 13)}`,
    now + 2 * 60 * 60 * 1e3,
    `call_note_alerts:day:${iso.slice(0, 10)}`,
    now + 48 * 60 * 60 * 1e3,
    iso,
    settings.perHour,
    settings.perDay
  ).first();
  return Boolean(reserved);
}
function buildCallNoteEmail(env, record, waiting) {
  // Visitor text is quoted and stays plain text, so it cannot pass for our own lines.
  const sent = new Date(record.received_at).toLocaleString("en-US", {
    timeZone: "America/Los_Angeles",
    dateStyle: "medium",
    timeStyle: "short"
  });
  const backlog = waiting === null
    ? ["", "The list of saved notes without an alert could not be counted. Please check it."]
    : waiting > 0
      ? ["", `${waiting} earlier saved ${waiting === 1 ? "note has" : "notes have"} no confirmed alert. Open call_notes_to_check in Cloudflare to read ${waiting === 1 ? "it" : "them"}.`]
      : [];
  return {
    from: { email: env.CALL_NOTE_ALERT_FROM, name: "57 website" },
    to: env.CALL_NOTE_ALERT_TO,
    replyTo: record.email,
    subject: `New call note from ${record.email}`,
    text: [
      "Someone left a note on why57.com and wants a reply.",
      "",
      `Email: ${record.email}`,
      "Reply to this message to answer them.",
      "",
      "Their note:",
      ...(record.note || "(No note. They only left their email.)").split("\n").map((line) => `> ${line}`),
      "",
      "They may also have booked a call. Check the calendar first.",
      "",
      `Page: ${record.page_path || "unknown"}`,
      `Found us through: ${record.found_through || "unknown"}`,
      `Sent: ${sent} Pacific`,
      `Note number: ${record.number}`,
      ...backlog
    ].join("\n")
  };
}
async function countCallNotesToCheck(env) {
  try {
    const row = await env.INTAKE_DB.prepare("SELECT COUNT(*) AS waiting FROM call_notes_to_check").first();
    return Number(row.waiting);
  } catch (_error) {
    return null;
  }
}
async function recordCallNoteAlert(env, record, alert, code = null) {
  try {
    await env.INTAKE_DB.prepare("UPDATE call_notes SET alert = ?1, alert_code = ?2 WHERE number = ?3").bind(alert, code, record.number).run();
  } catch (_error) {
    // The row stays "pending", which keeps it on the list to check.
    console.error(JSON.stringify({ message: "call note alert state could not be recorded", number: record.number }));
  }
}
async function alertAboutCallNote(env, settings, record) {
  let alert = "sent";
  let code = null;
  try {
    if (await reserveCallNoteAlert(env, settings)) {
      await env.CALL_NOTE_EMAIL.send(buildCallNoteEmail(env, record, await countCallNotesToCheck(env)));
    } else {
      alert = "over_limit";
    }
  } catch (error) {
    // Provider messages can contain addresses, so keep a plain code only.
    alert = "failed";
    code = /^[A-Za-z0-9_]{1,60}$/.test(error?.code || "") ? error.code : "unknown";
  }
  await recordCallNoteAlert(env, record, alert, code);
  if (alert !== "sent") console.error(JSON.stringify({ message: "call note saved without an alert", number: record.number, alert, code }));
  return alert;
}
async function handleCallNote(request, env) {
  const origin = getAllowedCorsOrigin(request);
  const respond = (alert, replayed = false) => json({
    ok: true,
    stored: true,
    forwarded: alert === "sent",
    alert,
    replayed
  }, { status: alert === "pending" ? 202 : 200, origin });
  try {
    if (!hasAllowedSiteContext(request)) {
      throw new RequestError(403, "forbidden_origin", "This form only accepts requests from why57.com.");
    }
    const payload = await parseRequestPayload(request);
    if (looksAutomated(payload)) return filteredResponse(request);
    const data = validateCallNotePayload(payload);
    const settings = callNoteSettings(env);
    if (!settings) throw new RequestError(503, "delivery_not_configured", "Call notes are not configured.");
    const findPrior = () => env.INTAKE_DB.prepare("SELECT * FROM call_notes WHERE request_id = ?1").bind(data.request_id).first();
    const replay = (prior) => {
      if (prior.email !== data.email || prior.note !== data.note) {
        throw new RequestError(409, "idempotency_conflict", "This request identifier was already used for a different note.");
      }
      return respond(prior.alert, true);
    };
    const prior = await findPrior();
    if (prior) return replay(prior);
    const rateLimit = await consumeRateLimit(env, request, "call_note", env.CALL_NOTE_RATE_LIMIT_SALT, clientNetwork(request));
    if (rateLimit.limited) throw new RequestError(429, "rate_limited", "Too many call notes. Please try again later.");
    // Save first as "pending". Anything that goes wrong later leaves the note on the list to check.
    const now = Date.now();
    const record = await env.INTAKE_DB.prepare(`
      INSERT INTO call_notes (request_id, received_at, email, note, page_path, found_through, alert, expires_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'pending', ?7)
      ON CONFLICT(request_id) DO NOTHING
      RETURNING *
    `).bind(data.request_id, new Date(now).toISOString(), data.email, data.note, data.page_path, data.found_through, now + settings.keepSeconds * 1e3).first();
    if (!record) return replay(await findPrior());
    return respond(await alertAboutCallNote(env, settings, record));
  } catch (error) {
    const responseError = error instanceof RequestError ? error : new RequestError(500, "submission_failed", "The call note could not be saved.");
    if (!(error instanceof RequestError)) console.error(JSON.stringify({ message: "call note could not be saved" }));
    return json({
      ok: false,
      error: responseError.code,
      message: responseError.message,
      ...responseError.fields ? { fields: responseError.fields } : {}
    }, { status: responseError.status, origin });
  }
}
async function handleConversionReceipt(request, env) {
  if (!hasAllowedSiteContext(request)) {
    return json({ ok: false, error: "forbidden_origin" }, { status: 403, origin: getAllowedCorsOrigin(request) });
  }
  if (!env.INTAKE_DB) {
    return json({ ok: false, error: "idempotency_unavailable" }, { status: 503, origin: getAllowedCorsOrigin(request) });
  }
  try {
    const payload = await parseRequestPayload(request);
    const receipt = cleanText(payload.receipt, 128);
    if (!/^[a-f0-9]{64}$/.test(receipt)) {
      throw new RequestError(404, "invalid_receipt", "This conversion receipt is not valid.");
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const claimed = await env.INTAKE_DB.prepare(`
      UPDATE intake_requests
      SET receipt_consumed_at = ?1, updated_at = ?1
      WHERE receipt_token = ?2 AND status = 'delivered' AND stored = 1 AND forwarded = 1
        AND receipt_consumed_at IS NULL
      RETURNING request_id, event_type, submission_id
    `).bind(now, receipt).first();
    if (claimed) {
      return json({
        ok: true,
        claimed: true,
        event_type: claimed.event_type,
        submission_id: claimed.submission_id,
        reference: String(claimed.submission_id).slice(0, 8).toUpperCase()
      }, { origin: getAllowedCorsOrigin(request) });
    }
    const existing = await env.INTAKE_DB.prepare(
      "SELECT event_type, submission_id, status, stored, forwarded, receipt_consumed_at FROM intake_requests WHERE receipt_token = ?1 LIMIT 1"
    ).bind(receipt).first();
    if (!existing) throw new RequestError(404, "invalid_receipt", "This conversion receipt is not valid.");
    if (existing.status !== "delivered" || !existing.stored || !existing.forwarded) {
      throw new RequestError(409, "receipt_not_delivered", "This receipt does not represent a delivered submission.");
    }
    return json({
      ok: true,
      claimed: false,
      already_consumed: Boolean(existing.receipt_consumed_at),
      event_type: existing.event_type,
      submission_id: existing.submission_id,
      reference: String(existing.submission_id).slice(0, 8).toUpperCase()
    }, { origin: getAllowedCorsOrigin(request) });
  } catch (error) {
    const responseError = error instanceof RequestError ? error : new RequestError(500, "receipt_failed", "The conversion receipt could not be validated.");
    return json({ ok: false, error: responseError.code, message: responseError.message }, {
      status: responseError.status,
      origin: getAllowedCorsOrigin(request)
    });
  }
}
__name(handleConversionReceipt, "handleConversionReceipt");
async function handlePrototypeReview(request, env) {
  if (!hasAllowedSiteContext(request, { allowWorkerOrigin: true })) {
    return prototypeErrorResponse(request, new RequestError(403, "forbidden_origin", "This form only accepts requests from why57.com."));
  }
  let requestClaim = null;
  let deliveryAccepted = false;
  try {
    const payload = await parseRequestPayload(request);
    if (looksAutomated(payload)) {
      return filteredResponse(request);
    }
    const normalized = validatePrototypePayload(payload, request);
    if (!env.INTAKE_DB) {
      throw new RequestError(503, "idempotency_unavailable", "Prototype review idempotency is not configured.");
    }
    if (!env.ROI_LEADS) {
      throw new RequestError(503, "service_unavailable", "The review service is not configured.");
    }
    if (!env.PROTOTYPE_REVIEW_FORWARD_WEBHOOK_URL) {
      throw new RequestError(503, "delivery_not_configured", "Prototype review delivery is not configured.");
    }
    requestClaim = await claimRequest(env, normalized);
    if (!requestClaim.owner) return previousRequestResponse(request, requestClaim.record, "prototype");
    const rateLimit = await consumePrototypeRateLimit(env, request);
    if (rateLimit.limited) {
      throw new RequestError(429, "rate_limited", "Too many prototype review requests. Please try again later.");
    }
    let storage;
    try {
      storage = await persistPrototypeReview(env, normalized);
    } catch (_error) {
      throw new RequestError(500, "storage_failed", "The prototype review request could not be stored.");
    }
    let forwarding;
    try {
      forwarding = await forwardPrototypeReview(env, normalized);
    } catch (error) {
      console.error(JSON.stringify({
        message: "prototype review forwarding failed",
        submission_id: normalized.id,
        error: error instanceof Error ? error.message : "unknown_error"
      }));
      throw new RequestError(502, "delivery_state_unknown", "Delivery could not be confirmed. This request will not be forwarded again automatically.");
    }
    if (!forwarding.forwarded) {
      throw new RequestError(502, "delivery_failed", "The prototype review request could not be delivered.");
    }
    deliveryAccepted = true;
    const deliveredRecord = await markRequestDelivered(env, normalized.request_id);
    console.log(JSON.stringify({
      message: "prototype review accepted",
      request_id: normalized.request_id,
      submission_id: normalized.id,
      storage_key: storage.key,
      rate_limit_enabled: rateLimit.enabled,
      forwarded: forwarding.forwarded
    }));
    return prototypeSuccessResponse(request, deliveredRecord);
  } catch (error) {
    const responseError = error instanceof RequestError ? error : new RequestError(500, "submission_failed", "The prototype review request could not be stored.");
    if (requestClaim?.owner && !deliveryAccepted && responseError.code !== "delivery_state_unknown") {
      try {
        await markRequestFailed(env, requestClaim.record.request_id, responseError);
      } catch (stateError) {
        console.error(JSON.stringify({
          message: "prototype review failure state could not be recorded",
          request_id: requestClaim.record.request_id,
          error: stateError instanceof Error ? stateError.message : "unknown_error"
        }));
      }
    }
    console.error(JSON.stringify({
      message: "prototype review request failed",
      path: PROTOTYPE_REVIEW_PATH,
      request_id: requestClaim?.record?.request_id || null,
      error: responseError.message
    }));
    return prototypeErrorResponse(request, responseError);
  }
}
__name(handlePrototypeReview, "handlePrototypeReview");
async function handleCookbookSignup(request, env) {
  if (!hasAllowedSiteContext(request, { allowWorkerOrigin: true })) {
    return cookbookSignupErrorResponse(request, new RequestError(403, "forbidden_origin", "This form only accepts requests from why57.com."));
  }
  let requestClaim = null;
  let deliveryAccepted = false;
  try {
    const payload = await parseRequestPayload(request);
    if (looksAutomated(payload)) {
      return filteredResponse(request);
    }
    const normalized = validateCookbookSignupPayload(payload, request);
    if (!env.INTAKE_DB) {
      throw new RequestError(503, "idempotency_unavailable", "Cookbook signup idempotency is not configured.");
    }
    if (!env.ROI_LEADS) {
      throw new RequestError(503, "service_unavailable", "The cookbook signup service is not configured.");
    }
    if (!env.COOKBOOK_SIGNUP_WEBHOOK_URL) {
      throw new RequestError(503, "delivery_not_configured", "Cookbook signup delivery is not configured.");
    }
    requestClaim = await claimRequest(env, normalized);
    if (!requestClaim.owner) return previousRequestResponse(request, requestClaim.record, "cookbook");
    const rateLimit = await consumeCookbookSignupRateLimit(env, request);
    if (rateLimit.limited) {
      throw new RequestError(429, "rate_limited", "Too many cookbook signup requests. Please try again later.");
    }
    let storage;
    try {
      storage = await persistCookbookSignup(env, normalized);
    } catch (_error) {
      throw new RequestError(500, "storage_failed", "The cookbook signup could not be stored.");
    }
    let forwarding;
    try {
      forwarding = await forwardCookbookSignup(env, normalized);
    } catch (error) {
      console.error(JSON.stringify({
        message: "cookbook signup forwarding failed",
        submission_id: normalized.id,
        error: error instanceof Error ? error.message : "unknown_error"
      }));
      throw new RequestError(502, "delivery_state_unknown", "Delivery could not be confirmed. This signup will not be forwarded again automatically.");
    }
    if (!forwarding.forwarded) {
      throw new RequestError(502, "delivery_failed", "The cookbook signup could not be delivered.");
    }
    deliveryAccepted = true;
    const deliveredRecord = await markRequestDelivered(env, normalized.request_id);
    console.log(JSON.stringify({
      message: "cookbook signup accepted",
      request_id: normalized.request_id,
      submission_id: normalized.id,
      storage_key: storage.key,
      rate_limit_enabled: rateLimit.enabled,
      forwarded: forwarding.forwarded
    }));
    return cookbookSignupSuccessResponse(request, deliveredRecord);
  } catch (error) {
    const responseError = error instanceof RequestError ? error : new RequestError(500, "submission_failed", "The cookbook signup could not be stored.");
    if (requestClaim?.owner && !deliveryAccepted && responseError.code !== "delivery_state_unknown") {
      try {
        await markRequestFailed(env, requestClaim.record.request_id, responseError);
      } catch (stateError) {
        console.error(JSON.stringify({
          message: "cookbook signup failure state could not be recorded",
          request_id: requestClaim.record.request_id,
          error: stateError instanceof Error ? stateError.message : "unknown_error"
        }));
      }
    }
    console.error(JSON.stringify({
      message: "cookbook signup request failed",
      path: COOKBOOK_SIGNUP_PATH,
      request_id: requestClaim?.record?.request_id || null,
      error: responseError.message
    }));
    return cookbookSignupErrorResponse(request, responseError);
  }
}
__name(handleCookbookSignup, "handleCookbookSignup");
async function handleRoiLead(request, env) {
  if (!hasAllowedSiteContext(request)) {
    return json({ ok: false, error: "forbidden_origin" }, {
      status: 403,
      origin: getAllowedCorsOrigin(request)
    });
  }
  let requestClaim = null;
  let deliveryAccepted = false;
  try {
    const payload = await parseRequestPayload(request);
    const detail = payload?.detail || {};
    if (payload?.event_type === "roi_report_requested" && cleanText(detail.website, 200)) {
      return filteredResponse(request);
    }
    const normalized = validateRoiPayload(payload, request);
    if (normalized.event_type !== "roi_report_requested") {
      const storage2 = await persistLead(env, normalized);
      const forwarding2 = await forwardLead(env, normalized);
      return json({
        ok: true,
        id: normalized.id,
        stored: storage2.stored,
        forwarded: forwarding2.forwarded
      }, { origin: getAllowedCorsOrigin(request) });
    }
    if (!env.INTAKE_DB) throw new RequestError(503, "idempotency_unavailable", "Report idempotency is not configured.");
    if (!env.ROI_LEADS) throw new RequestError(503, "service_unavailable", "Report storage is not configured.");
    if (!env.ROI_REPORT_WEBHOOK_URL) {
      throw new RequestError(503, "delivery_not_configured", "Report delivery is not configured.");
    }
    requestClaim = await claimRequest(env, normalized);
    if (!requestClaim.owner) return previousRequestResponse(request, requestClaim.record, "roi");
    const rateLimit = await consumeRoiReportRateLimit(env, request);
    if (rateLimit.limited) throw new RequestError(429, "rate_limited", "Too many report requests. Please try again later.");
    let storage;
    try {
      storage = await persistLead(env, normalized);
    } catch (_error) {
      throw new RequestError(500, "storage_failed", "The report request could not be stored.");
    }
    let forwarding;
    try {
      forwarding = await forwardLead(env, normalized);
    } catch (_error) {
      throw new RequestError(502, "delivery_state_unknown", "Delivery could not be confirmed. This request will not be forwarded again automatically.");
    }
    if (!forwarding.forwarded) throw new RequestError(502, "delivery_failed", "The report could not be delivered.");
    deliveryAccepted = true;
    const deliveredRecord = await markRequestDelivered(env, normalized.request_id);
    console.log(JSON.stringify({
      message: "ROI report accepted",
      request_id: normalized.request_id,
      submission_id: normalized.id,
      storage_key: storage.key,
      forwarded: forwarding.forwarded
    }));
    return roiSuccessResponse(request, deliveredRecord);
  } catch (error) {
    const responseError = error instanceof RequestError ? error : new RequestError(500, "storage_failed", "The report request could not be stored.");
    if (requestClaim?.owner && !deliveryAccepted && responseError.code !== "delivery_state_unknown") {
      try {
        await markRequestFailed(env, requestClaim.record.request_id, responseError);
      } catch (stateError) {
        console.error(JSON.stringify({
          message: "ROI report failure state could not be recorded",
          request_id: requestClaim.record.request_id,
          error: stateError instanceof Error ? stateError.message : "unknown_error"
        }));
      }
    }
    console.error(JSON.stringify({
      message: "ROI intake request failed",
      request_id: requestClaim?.record?.request_id || null,
      error: responseError.message
    }));
    return json({ ok: false, error: responseError.code, message: responseError.message }, {
      status: responseError.status,
      origin: getAllowedCorsOrigin(request)
    });
  }
}
__name(handleRoiLead, "handleRoiLead");
var worker_default = {
  // Runs once a day (see wrangler.toml) and deletes call notes past their keep-until date.
  async scheduled(_controller, env) {
    await env.INTAKE_DB.prepare("DELETE FROM call_notes WHERE expires_at <= ?1").bind(Date.now()).run();
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = getRequestOrigin(request);
    const originAllowed = !origin || ALLOWED_ORIGINS.has(origin);
    const allowOrigin = originAllowed ? origin || SITE_ORIGIN : SITE_ORIGIN;
    if (request.method === "OPTIONS") {
      if (!origin || !ALLOWED_ORIGINS.has(origin)) {
        return json({ ok: false, error: "forbidden_origin" }, {
          status: 403,
          origin: SITE_ORIGIN
        });
      }
      return new Response(null, {
        status: 204,
        headers: corsHeaders(allowOrigin)
      });
    }
    if (request.method === "GET") {
      if (url.pathname === PROTOTYPE_NO_JS_FORM_PATH) {
        return prototypeNoJsFormResponse(request);
      }
      if (url.pathname === COOKBOOK_SIGNUP_NO_JS_FORM_PATH) {
        return cookbookSignupNoJsFormResponse(request);
      }
      return json({
        ok: true,
        service: "why57-roi-intake",
        path: url.pathname,
        has_storage: Boolean(env.ROI_LEADS),
        has_idempotency_db: Boolean(env.INTAKE_DB),
        ...url.pathname === PROTOTYPE_REVIEW_PATH ? {
          prototype_review: {
            rate_limit_configured: Boolean(env.PROTOTYPE_REVIEW_RATE_LIMIT_SALT),
            forwarding_configured: Boolean(env.PROTOTYPE_REVIEW_FORWARD_WEBHOOK_URL),
            max_body_bytes: MAX_BODY_BYTES
          }
        } : url.pathname === COOKBOOK_SIGNUP_PATH ? {
          cookbook_signup: {
            rate_limit_configured: Boolean(env.COOKBOOK_SIGNUP_RATE_LIMIT_SALT),
            forwarding_configured: Boolean(env.COOKBOOK_SIGNUP_WEBHOOK_URL),
            max_body_bytes: MAX_BODY_BYTES
          }
        } : url.pathname === CALL_NOTE_PATH ? {
          call_note: { alert_configured: Boolean(callNoteSettings(env)) }
        } : {},
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      }, {
        origin: allowOrigin
      });
    }
    if (request.method !== "POST") {
      return json({ ok: false, error: "method_not_allowed" }, {
        status: 405,
        origin: allowOrigin
      });
    }
    if (url.pathname === CONVERSION_RECEIPT_PATH) {
      return handleConversionReceipt(request, env);
    }
    if (url.pathname === PROTOTYPE_REVIEW_PATH) {
      return handlePrototypeReview(request, env);
    }
    if (url.pathname === COOKBOOK_SIGNUP_PATH) {
      return handleCookbookSignup(request, env);
    }
    if (url.pathname === CALL_NOTE_PATH) {
      return handleCallNote(request, env);
    }
    if (url.pathname !== "/") {
      return json({ ok: false, error: "not_found" }, {
        status: 404,
        origin: allowOrigin
      });
    }
    return handleRoiLead(request, env);
  }
};
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map
