const LWB_EMAILJS_OTP = {
  publicKey: 'uGwwqgL8ZBmNbw4Q6',
  serviceId: 'service_e68eqqs',
  templateId: 'template_0qqs0bv',
  expiryMinutes: 5
};

(function setupEmailJsOtp() {
  let initialized = false;

  function getEmail(payload) {
    return (payload?.email || '').trim();
  }

  function getName(payload) {
    const email = getEmail(payload);
    return (payload?.fullName || payload?.name || email.split('@')[0] || 'User').trim();
  }

  function getRole(prefix) {
    return prefix === 'ts' || prefix === 'tch' ? 'Teacher' : 'Student';
  }

  function storageKey(prefix) {
    return `${prefix}-emailjs-signup-otp`;
  }

  function ensureEmailJs() {
    if (!window.emailjs) {
      throw new Error('EmailJS SDK not loaded. Check your internet connection.');
    }

    if (!initialized) {
      if (typeof window.emailjs.init === 'function') {
        try {
          window.emailjs.init({ publicKey: LWB_EMAILJS_OTP.publicKey });
        } catch (_) {
          window.emailjs.init(LWB_EMAILJS_OTP.publicKey);
        }
      }
      initialized = true;
    }
  }

  function buildTemplateParams(prefix, payload, otp) {
    const email = getEmail(payload);
    const name = getName(payload);
    const role = getRole(prefix);
    const title = `${role} Signup OTP`;

    return {
      title,
      to_email: email,
      recipient_email: email,
      user_email: email,
      reply_to: email,
      email,
      to_name: name,
      user_name: name,
      from_name: 'Learn With Binary Battle',
      name,
      role,
      otp,
      otp_code: otp,
      verification_code: otp,
      passcode: otp,
      code: otp,
      expiry_minutes: LWB_EMAILJS_OTP.expiryMinutes,
      time: `${LWB_EMAILJS_OTP.expiryMinutes} minutes`,
      message: `Your ${role} signup OTP is ${otp}. It expires in ${LWB_EMAILJS_OTP.expiryMinutes} minutes.`
    };
  }

  window.lwbEmailJsCanSendSignupOtp = function lwbEmailJsCanSendSignupOtp() {
    return Boolean(LWB_EMAILJS_OTP.publicKey && LWB_EMAILJS_OTP.serviceId && LWB_EMAILJS_OTP.templateId);
  };

  window.lwbEmailJsHasSignupOtp = function lwbEmailJsHasSignupOtp(prefix, email) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey(prefix)) || 'null');
      return Boolean(saved && saved.email === email && Date.now() <= saved.expiresAt);
    } catch (_) {
      return false;
    }
  };

  window.lwbEmailJsSendSignupOtp = async function lwbEmailJsSendSignupOtp(prefix, payload) {
    const email = getEmail(payload);
    if (!email) throw new Error('Enter email first');

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + LWB_EMAILJS_OTP.expiryMinutes * 60 * 1000;
    const templateParams = buildTemplateParams(prefix, payload, otp);

    if (window.emailjs) {
      ensureEmailJs();
      await window.emailjs.send(
        LWB_EMAILJS_OTP.serviceId,
        LWB_EMAILJS_OTP.templateId,
        templateParams,
        LWB_EMAILJS_OTP.publicKey
      );
    } else {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: LWB_EMAILJS_OTP.serviceId,
          template_id: LWB_EMAILJS_OTP.templateId,
          user_id: LWB_EMAILJS_OTP.publicKey,
          template_params: templateParams
        })
      });

      if (!res.ok) {
        const errorText = await res.text().catch(() => '');
        throw new Error(errorText || 'EmailJS could not send OTP');
      }
    }

    sessionStorage.setItem(storageKey(prefix), JSON.stringify({ email, otp, expiresAt }));
    return { emailSent: true, expiresInMinutes: LWB_EMAILJS_OTP.expiryMinutes };
  };

  window.lwbEmailJsVerifySignupOtp = function lwbEmailJsVerifySignupOtp(prefix, email, otp) {
    const saved = JSON.parse(sessionStorage.getItem(storageKey(prefix)) || 'null');
    if (!saved || saved.email !== email) throw new Error('Please send OTP first');
    if (Date.now() > saved.expiresAt) {
      sessionStorage.removeItem(storageKey(prefix));
      throw new Error('OTP expired. Please resend code.');
    }
    if (saved.otp !== otp) throw new Error('Invalid verification code');

    sessionStorage.removeItem(storageKey(prefix));
    return Promise.resolve({ success: true });
  };
})();
