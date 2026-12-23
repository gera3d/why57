(() => {
      const receipt = new URLSearchParams(window.location.search).get('receipt');
      const reference = document.getElementById('thanksReference');
      if (!/^[a-f0-9]{64}$/.test(String(receipt || ''))) return;

      fetch('https://why57-roi-intake.gera-695.workers.dev/conversion-receipt', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ receipt })
      })
        .then(async (response) => {
          const result = await response.json().catch(() => ({}));
          if (!response.ok || !result.ok || result.event_type !== 'prototype_review_submitted') return;
          if (result.reference) reference.textContent = `Reference ${result.reference}`;
          if (result.claimed !== true) return;

          const detail = {
            form_id: 'prototype_review',
            submission_transport: 'no_js_fallback',
            submission_id: result.submission_id
          };
          if (typeof window.gtag === 'function') {
            window.gtag('event', 'prototype_review_submitted', detail);
          }
          window.dispatchEvent(new CustomEvent('why57:prototype_review_submitted', { detail }));
        })
        .catch(() => {
          // Delivery remains complete; an unavailable receipt endpoint must fail closed for analytics.
        });
    })();
