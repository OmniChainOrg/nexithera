(function () {
  const forms = document.querySelectorAll('[data-inquiry-form]');
  if (!forms.length) return;

  function setStatus(form, message, kind) {
    const status = form.querySelector('[data-form-status]');
    if (!status) return;
    status.textContent = message;
    status.dataset.state = kind || '';
  }

  function updateObjective(form, objective) {
    form.querySelectorAll('[data-objective-fields]').forEach((group) => {
      const active = group.dataset.objectiveFields === objective;
      group.hidden = !active;
      group.querySelectorAll('input, select, textarea').forEach((field) => {
        field.disabled = !active;
        if (field.dataset.required === 'true') field.required = active;
      });
    });
  }

  forms.forEach((form) => {
    const objective = form.querySelector('[name="objective"]');
    if (objective) {
      updateObjective(form, objective.value);
      objective.addEventListener('change', () => updateObjective(form, objective.value));
      const requested = new URLSearchParams(window.location.search).get('objective');
      if (requested && Array.from(objective.options).some((option) => option.value === requested)) {
        objective.value = requested;
        updateObjective(form, requested);
      }
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const submit = form.querySelector('[data-submit]');
      if (submit) { submit.disabled = true; submit.dataset.originalLabel = submit.textContent; submit.textContent = 'Sending…'; }
      setStatus(form, 'Sending your inquiry securely…', 'pending');
      const values = Object.fromEntries(new FormData(form).entries());
      const details = {};
      form.querySelectorAll('[data-detail]').forEach((field) => {
        if (!field.disabled && field.value) details[field.dataset.detail] = field.value;
      });
      const payload = {
        ...values,
        kind: form.dataset.formKind || 'partnership',
        consent: form.querySelector('[name="consent"]')?.checked === true,
        details,
      };
      try {
        const response = await fetch(form.action || '/api/v1/partnership-inquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        });
        const result = await response.json();
        if (!response.ok || result.accepted !== true || !result.inquiryId) {
          throw new Error(result.error || 'The inquiry was not saved. Please try again.');
        }
        form.reset();
        if (objective) updateObjective(form, objective.value);
        setStatus(form, result.message || 'Your inquiry has been received. NexiThera will be in touch.', 'success');
      } catch (error) {
        setStatus(form, error.message || 'Unable to send your inquiry. Please try again.', 'error');
      } finally {
        if (submit) { submit.disabled = false; submit.textContent = submit.dataset.originalLabel || 'Submit inquiry'; }
      }
    });
  });
})();
