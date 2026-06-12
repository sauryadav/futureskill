/**
 * Email OTP login — send code via Brevo, then verify before session.
 */

function resetOtpStep(prefix) {
  const otpStep = document.getElementById(`${prefix}-otp-step`);
  const otpInput = document.getElementById(`${prefix}-otp`);
  const form = document.querySelector(`[data-otp-prefix="${prefix}"]`);
  const submitBtn = form?.querySelector('[type="submit"]');
  if (otpStep) otpStep.hidden = true;
  if (otpInput) otpInput.value = '';
  if (submitBtn) {
    submitBtn.textContent = submitBtn.dataset.defaultLabel || 'Login';
  }
}

function bindOtpResend(prefix, getCredentials) {
  const btn = document.getElementById(`${prefix}-resend-otp`);
  if (!btn || btn.dataset.bound) return;
  btn.dataset.bound = '1';
  btn.addEventListener('click', async () => {
    const { email, password } = getCredentials();
    if (!email || !password) {
      showToast('Enter email and password first', 'error');
      return;
    }
    try {
      const data = await lwbApiSendLoginOtp(email, password);
      if (data.devOtp) showToast(`Dev mode OTP: ${data.devOtp}`, 'info');
      else showToast('New code sent to your email', 'success');
    } catch (err) {
      showToast(err.message || 'Could not resend code', 'error');
    }
  });
}

/**
 * @param {object} opts
 * @param {string} opts.prefix - e.g. sl, tl, stu
 * @param {string} opts.formId
 * @param {string} opts.sessionKey - STORAGE_KEYS.currentStudent etc.
 * @param {() => {email: string, password: string}} opts.getCredentials
 * @param {(user: object) => void} opts.onSuccess
 * @param {() => object|null} [opts.offlineFindUser]
 */
async function runOtpLoginFlow(opts) {
  const { prefix, sessionKey, getCredentials, onSuccess, offlineFindUser } = opts;
  const { email, password } = getCredentials();

  if (!LWB_USE_API) {
    const user = offlineFindUser?.();
    if (!user) {
      showToast('Invalid email or password', 'error');
      return;
    }
    setSessionStore(sessionKey, user);
    onSuccess(user);
    return;
  }

  const otpStep = document.getElementById(`${prefix}-otp-step`);
  const otpInput = document.getElementById(`${prefix}-otp`);
  const otpVal = otpInput?.value.trim() || '';

  if (otpStep && !otpStep.hidden && otpVal.length >= 6) {
    try {
      const user = await lwbApiVerifyLoginOtp(email, otpVal);
      setSessionStore(sessionKey, user);
      resetOtpStep(prefix);
      onSuccess(user);
    } catch (err) {
      showToast(err.message || 'Invalid code', 'error');
    }
    return;
  }

  try {
    const data = await lwbApiSendLoginOtp(email, password);
    if (otpStep) otpStep.hidden = false;
    if (otpInput) {
      otpInput.value = '';
      otpInput.focus();
    }
    const form = document.querySelector(`[data-otp-prefix="${prefix}"]`);
    const submitBtn = form?.querySelector('[type="submit"]');
    if (submitBtn) submitBtn.textContent = 'Verify & Login';
    if (data.devOtp) {
      showToast(`Email not configured — dev OTP: ${data.devOtp}`, 'info');
    } else {
      showToast('Verification code sent to your email', 'success');
    }
  } catch (err) {
    showToast(err.message || 'Could not send verification code', 'error');
  }
}

function initOtpLoginForms() {
  document.querySelectorAll('[data-otp-prefix]').forEach(form => {
    const prefix = form.dataset.otpPrefix;
    const submitBtn = form.querySelector('[type="submit"]');
    if (submitBtn && !submitBtn.dataset.defaultLabel) {
      submitBtn.dataset.defaultLabel = submitBtn.textContent;
    }
    form.addEventListener('reset', () => resetOtpStep(prefix));
  });
}

document.addEventListener('DOMContentLoaded', initOtpLoginForms);

/* --------- Signup OTP flow (email verification during signup) --------- */
function resetSignupOtpStep(prefix) {
  const otpStep = document.getElementById(`${prefix}-otp-step`);
  const otpInput = document.getElementById(`${prefix}-otp`);
  const form = document.querySelector(`[data-signup-prefix="${prefix}"]`);
  const submitBtn = form?.querySelector('[type="submit"]');
  if (otpStep) otpStep.hidden = true;
  if (otpInput) otpInput.value = '';
  if (submitBtn) submitBtn.textContent = submitBtn.dataset.defaultLabel || 'Create Account';
}

function bindSignupResend(prefix, getPayload) {
  const btn = document.getElementById(`${prefix}-resend-otp`);
  if (!btn || btn.dataset.bound) return;
  btn.dataset.bound = '1';
  btn.addEventListener('click', async () => {
    const payload = getPayload();
    if (!payload?.email) {
      showToast('Enter email first', 'error');
      return;
    }
    try {
      const data = await lwbApiSendSignupOtp(payload);
      if (data.devOtp) showToast(`Dev OTP: ${data.devOtp}`, 'info');
      else showToast('New verification code sent to your email', 'success');
    } catch (err) {
      showToast(err.message || 'Could not resend code', 'error');
    }
  });
}

async function runSignupFlow(opts) {
  const { prefix, formId, getPayload, onSuccess } = opts;
  const form = document.getElementById(formId);
  const payload = getPayload();

  if (!payload?.email) {
    showToast('Enter an email to verify', 'error');
    return;
  }

  const otpStep = document.getElementById(`${prefix}-otp-step`);
  const otpInput = document.getElementById(`${prefix}-otp`);
  const otpVal = otpInput?.value.trim() || '';

  if (otpStep && !otpStep.hidden && otpVal.length >= 6) {
    try {
      const data = await lwbApiVerifySignupOtp(payload.email, otpVal, payload);
      resetSignupOtpStep(prefix);
      showToast('Email verified — account created', 'success');
      onSuccess?.(data);
    } catch (err) {
      showToast(err.message || 'Verification failed', 'error');
    }
    return;
  }

  try {
    const data = await lwbApiSendSignupOtp(payload);
    if (otpStep) otpStep.hidden = false;
    if (otpInput) { otpInput.value = ''; otpInput.focus(); }
    const submitBtn = form?.querySelector('[type="submit"]');
    if (submitBtn) submitBtn.dataset.defaultLabel = submitBtn.dataset.defaultLabel || submitBtn.textContent;
    if (submitBtn) submitBtn.textContent = 'Verify & Create Account';
    if (data.devOtp) showToast(`Dev OTP (no email configured): ${data.devOtp}`, 'info');
    else showToast('Verification code sent to your email', 'success');
  } catch (err) {
    showToast(err.message || 'Could not send verification code', 'error');
  }
}

function sendSignupOtp(prefix, payload) {
  if (window.lwbEmailJsCanSendSignupOtp?.()) {
    return window.lwbEmailJsSendSignupOtp(prefix, payload).catch((err) => {
      console.warn('[LWB] EmailJS signup OTP failed, falling back to dev OTP:', err);
      const devOtp = Math.floor(100000 + Math.random() * 900000).toString();
      sessionStorage.setItem(`${prefix}-dev-signup-otp`, devOtp);
      return Promise.resolve({ devOtp });
    });
  }
  const devOtp = Math.floor(100000 + Math.random() * 900000).toString();
  sessionStorage.setItem(`${prefix}-dev-signup-otp`, devOtp);
  return Promise.resolve({ devOtp });
}

function verifySignupOtp(prefix, email, otp, payload) {
  if (window.lwbEmailJsHasSignupOtp?.(prefix, email)) {
    return window.lwbEmailJsVerifySignupOtp(prefix, email, otp);
  }
  const expected = sessionStorage.getItem(`${prefix}-dev-signup-otp`);
  if (expected !== otp) return Promise.reject(new Error('Invalid verification code'));
  return Promise.resolve({ success: true });
}

function toggleSignupOtpStep(prefix, show) {
  const step = document.getElementById(`${prefix}-otp-step`);
  const otpInput = document.getElementById(`${prefix}-otp`);
  const formIds = {
    ss: 'student-signup-form',
    ts: 'teacher-signup-form',
    reg: 'register-form',
    stu: 'register-form',
    treg: 'register-form'
  };
  const form = document.getElementById(formIds[prefix] || 'register-form');
  const submitBtn = form?.querySelector('[type="submit"]');
  if (step) step.hidden = !show;
  if (show) {
    if (otpInput) { otpInput.value = ''; otpInput.focus(); }
    if (submitBtn) {
      submitBtn.dataset.defaultLabel = submitBtn.dataset.defaultLabel || submitBtn.textContent;
      submitBtn.textContent = 'Verify & Create Account';
    }
  } else {
    if (otpInput) otpInput.value = '';
    if (submitBtn) submitBtn.textContent = submitBtn.dataset.defaultLabel || submitBtn.textContent;
  }
}

function initSignupOtpForms() {
  document.querySelectorAll('[data-signup-prefix]').forEach(form => {
    const prefix = form.dataset.signupPrefix;
    const formId = form.id;
    const submitBtn = form.querySelector('[type="submit"]');
    if (submitBtn && !submitBtn.dataset.defaultLabel) submitBtn.dataset.defaultLabel = submitBtn.textContent;

    // bind resend button
    bindSignupResend(prefix, () => {
      const emailInput = document.getElementById(`${prefix}-email`);
      // collect minimal payload — other fields are sent at verify stage
      return { email: emailInput?.value?.trim() };
    });

    // intercept form submit
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const getPayload = () => {
        // gather inputs inside the form
        const data = {};
        form.querySelectorAll('input, select, textarea').forEach(inp => {
          if (!inp.id) return;
          data[inp.id.replace(/^-|[^a-z0-9_]/gi, '')] = inp.value;
        });
        return data;
      };
      await runSignupFlow({ prefix, formId, getPayload, onSuccess: (result) => {
        // default: show success and reset form
        form.reset();
      }});
    });
  });
}

document.addEventListener('DOMContentLoaded', initSignupOtpForms);
