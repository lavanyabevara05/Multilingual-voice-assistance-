export function normalizeText(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function generateTicketCode() {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `PM-${Date.now().toString().slice(-4)}-${rand}`;
}
