/**
 * Optional Telephony / IVR Integration Stub (Twilio Voice).
 * Owner: Keerthi (feature/communication)
 */
export function getTelephonyStatus() {
  const configured = Boolean(
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
      process.env.TWILIO_AUTH_TOKEN?.trim() &&
      process.env.TWILIO_PHONE_NUMBER?.trim()
  );

  return {
    channel: 'telephony',
    configured,
    mode: configured ? 'ready-stub' : 'mock-demo-mode',
    inDevelopment: true,
  };
}

export function buildIvrWelcomeTwiml(language = 'en') {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say language="${language}">Welcome to Pushkara Mitra demo IVR. Live telephony integration is currently in development.</Say>
</Response>`;
}
