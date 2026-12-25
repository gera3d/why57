// Sends the call note to 57, only when the visitor leaves an email.
// Booking never waits for this: the calendar step opens straight away.
(() => {
  'use strict';
  const ENDPOINT = 'https://why57-roi-intake.gera-695.workers.dev/call-note';
  const MESSAGES = {
    sent: 'Your note is saved, and an alert is on its way to 57. You can still book below.',
    saved: 'Your note is saved, but the alert didn’t go out. Open the calendar below and paste your note into the booking.',
    unknown: 'We couldn’t confirm that your note was saved. Open the calendar below and paste it into the booking.'
  };
  const dialog = document.querySelector('#call');
  const form = document.querySelector('#call form');
  const email = document.querySelector('#callEmail');
  const note = document.querySelector('#note');
  const status = document.querySelector('#callSent');
  if (!form || !email || !note || !status) return;

  const startedAt = Date.now();
  const query = new URLSearchParams(location.search);
  const newId = () => crypto.randomUUID?.() || `note-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const sends = new Map();
  let view = 0;

  // Opening or closing the form starts a new view, so an old answer can't show on it.
  new MutationObserver(() => { view += 1; status.textContent = ''; })
    .observe(dialog, { attributes: true, attributeFilter: ['open'] });

  async function send(address, text) {
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        keepalive: true,
        signal: AbortSignal.timeout?.(15000),
        body: JSON.stringify({
          request_id: newId(),
          form_started_at: startedAt,
          email: address,
          note: text,
          page_path: location.pathname,
          referrer: document.referrer,
          utm_source: query.get('utm_source') || '',
          utm_medium: query.get('utm_medium') || '',
          utm_campaign: query.get('utm_campaign') || ''
        })
      });
      const result = await response.json();
      if (!response.ok || result.stored !== true) return 'unknown';
      return result.forwarded === true ? 'sent' : 'saved';
    } catch {
      return 'unknown';
    }
  }

  // The page's own submit handler runs first and fills in #note.
  form.addEventListener('submit', async () => {
    view += 1;
    status.textContent = '';
    const address = email.value.trim();
    if (!address) return;
    const mine = view;
    const text = note.textContent.startsWith('No note yet') ? '' : note.textContent;
    const attempt = `${address}\n${text}`;
    // The same note is sent once per page visit. Only an unconfirmed one may try again.
    if (!sends.has(attempt)) sends.set(attempt, send(address, text));
    status.textContent = 'Sending your note…';
    const outcome = await sends.get(attempt);
    if (outcome === 'unknown') sends.delete(attempt);
    if (mine === view) status.textContent = MESSAGES[outcome];
  });
})();
