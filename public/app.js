(() => {
  const $ = (id) => document.getElementById(id);
  const form = $('form'), done = $('done'), alertBox = $('alert'), submitBtn = $('submit');
  const fields = {
    name: { input: $('name'), msg: $('nameMsg') },
    email: { input: $('email'), msg: $('emailMsg') },
    password: { input: $('password'), msg: $('passwordMsg') },
  };
  const hint = fields.password.msg.textContent;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* ---------- Validation (mirrors the server rules) ---------- */
  const rules = {
    name: (v) => (v.trim().length >= 2 && v.trim().length <= 100) ? '' : 'Enter your full name (2 to 100 characters).',
    email: (v) => EMAIL_RE.test(v.trim()) ? '' : 'Enter a valid email address.',
    password: (v) => (v.length >= 8 && v.length <= 72) ? '' : 'Use 8 to 72 characters.',
  };

  function setError(key, text) {
    const { input, msg } = fields[key];
    if (text) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', msg.id);
      msg.textContent = text;
      msg.classList.add('error');
    } else {
      input.removeAttribute('aria-invalid');
      msg.classList.remove('error');
      msg.textContent = key === 'password' ? hint : '';
    }
  }

  const validateField = (key) => { const e = rules[key](fields[key].input.value); setError(key, e); return !e; };

  /* ---------- Live account tag ---------- */
  const tag = $('tag');
  function setText(el, value, placeholder) {
    el.textContent = value || placeholder;
    el.classList.toggle('empty', !value);
  }
  function updateTag() {
    setText($('tagName'), fields.name.input.value.trim(), 'Your full name');
    setText($('tagEmail'), fields.email.input.value.trim().toLowerCase(), 'you@example.com');
    const ready = !rules.name(fields.name.input.value) && !rules.email(fields.email.input.value) && !rules.password(fields.password.input.value);
    tag.dataset.state = ready ? 'ready' : 'draft';
    $('tagStatus').textContent = ready ? 'Ready to register' : 'Draft';
  }

  /* ---------- Password strength + toggle ---------- */
  function strength(pw) {
    if (!pw) return 0;
    let s = 0;
    if (pw.length >= 8) s++;
    if (pw.length >= 12) s++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
    if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
    return Math.max(1, Math.min(4, s));
  }

  $('toggle').addEventListener('click', (e) => {
    const input = fields.password.input;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    e.currentTarget.textContent = show ? 'Hide' : 'Show';
    e.currentTarget.setAttribute('aria-pressed', String(show));
  });

  Object.entries(fields).forEach(([key, { input }]) => {
    input.addEventListener('input', () => {
      if (input.hasAttribute('aria-invalid')) validateField(key);
      if (key === 'password') $('meter').dataset.level = strength(input.value);
      alertBox.hidden = true;
      updateTag();
    });
    input.addEventListener('blur', () => { if (input.value) validateField(key); });
  });

  /* ---------- Submit ---------- */
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.hidden = true;

    const valid = Object.keys(fields).map(validateField).every(Boolean);
    if (!valid) {
      const firstBad = Object.values(fields).find((f) => f.input.hasAttribute('aria-invalid'));
      if (firstBad) firstBad.input.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.querySelector('.label').textContent = 'Creating account';

    try {
      const res = await fetch('/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fields.name.input.value,
          email: fields.email.input.value,
          password: fields.password.input.value,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 201) return showSuccess(data);

      if (data.errors) {
        Object.entries(data.errors).forEach(([k, text]) => fields[k] && setError(k, text));
        const firstBad = Object.values(fields).find((f) => f.input.hasAttribute('aria-invalid'));
        if (firstBad) firstBad.input.focus();
      } else {
        showAlert('Something went wrong on our side. Try again in a moment.');
      }
    } catch {
      showAlert('We could not reach the server. Check your connection and try again.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.querySelector('.label').textContent = 'Create account';
    }
  });

  function showAlert(text) { alertBox.textContent = text; alertBox.hidden = false; }

  function showSuccess(user) {
    form.hidden = true;
    done.hidden = false;
    $('doneText').textContent = `Welcome, ${user.name}. Your account for ${user.email} is ready.`;
    setText($('tagName'), user.name);
    setText($('tagEmail'), user.email);
    setText($('tagId'), '#' + String(user.id).padStart(6, '0'));
    tag.dataset.state = 'done';
    $('tagStatus').textContent = 'Registered';
    $('doneTitle').focus?.();
  }

  $('again').addEventListener('click', () => {
    form.reset();
    Object.keys(fields).forEach((k) => setError(k, ''));
    $('meter').dataset.level = 0;
    setText($('tagId'), '', 'Assigned on sign-up');
    done.hidden = true;
    form.hidden = false;
    updateTag();
    fields.name.input.focus();
  });

  updateTag();
})();
