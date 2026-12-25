// Sends the call note to 57, only when the visitor leaves an email.
// Booking never waits for this: the calendar step opens straight away.
(() => {
  'use strict';
  const ENDPOINT = 'https://why57-roi-intake.gera-695.workers.dev/call-note';
  const form = document.querySelector('#call form');
  const email = document.querySelector('#callEmail');
  const note = document.querySelector('#note');
  const status = document.querySelector('#callSent');
  if (!form || !email || !note || !status) return;

  const startedAt = Date.now();
  const query = new URLSearchParams(location.search);
  const newId = () => crypto.randomUUID?.() || `note-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  let last = '';

  // The page's own submit handler runs first and fills in #note.
  form.addEventListener('submit', async () => {
    const address = email.value.trim();
    const text = note.textContent.startsWith('No note yet') ? '' : note.textContent;
    const attempt = `${address}\n${text}`;
    if (!address) { last = ''; status.textContent = ''; return; }
    if (attempt === last) return;
    last = attempt;
    status.textContent = 'Sending your note…';
    let sent = false;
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
      sent = response.ok && result.ok === true && result.stored === true && result.forwarded === true;
    } catch { /* handled below */ }
    if (last !== attempt) return;
    if (!sent) last = '';
    status.textContent = sent
      ? 'Sent. Gera has your note, so you can book now or wait for a reply.'
      : 'Your note didn’t send. Open the calendar below and paste it into your booking.';
  });
})();
