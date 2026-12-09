/**
 * Optional WhatsApp Integration Stub (Twilio WhatsApp Sandbox).
 * Owner: Keerthi (feature/communication)
 */
export function getWhatsAppStatus() {
  const configured = Boolean(
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
      process.env.TWILIO_AUTH_TOKEN?.trim() &&
      process.env.TWILIO_WHATSAPP_NUMBER?.trim()
  );

  return {
    channel: 'whatsapp',
    configured,
    mode: configured ? 'ready-stub' : 'mock-demo-mode',
    inDevelopment: true,
  };
}

export async function sendWhatsAppReplyStub({ to, message }) {
  const status = getWhatsAppStatus();
  return {
    ...status,
    delivered: false,
    to: to || 'demo-recipient',
    previewMessage: message,
    note: 'WhatsApp delivery is stubbed until Twilio sandbox webhook is connected.',
  };
}
