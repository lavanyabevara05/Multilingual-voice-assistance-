import api from './api';

export async function getHealthStatus() {
  const response = await api.get('/health');
  return response.data;
}

export async function sendChatMessage({ message, language, sessionId }) {
  const response = await api.post('/chat', {
    message,
    language,
    sessionId,
  });
  return response.data;
}

export async function fetchFaqs({ category, language, q } = {}) {
  const response = await api.get('/faqs', {
    params: { category, language, q },
  });
  return response.data;
}

export async function createFaq(payload) {
  const response = await api.post('/faqs', payload);
  return response.data;
}

export async function fetchEmergencyContacts() {
  const response = await api.get('/emergency');
  return response.data;
}

export async function createHelpdeskTicket(payload) {
  const response = await api.post('/tickets', payload);
  return response.data;
}

export async function fetchHelpdeskTickets() {
  const response = await api.get('/tickets');
  return response.data;
}

export async function updateHelpdeskTicket(id, payload) {
  const response = await api.patch(`/tickets/${id}`, payload);
  return response.data;
}
