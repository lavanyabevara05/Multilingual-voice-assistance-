import HelpdeskTicket from '../models/HelpdeskTicket.js';
import { isDatabaseConnected } from '../config/database.js';
import { generateTicketCode } from '../utils/textUtils.js';

let inMemoryTickets = [];

export async function createTicket(payload) {
  const ticketData = {
    ticketCode: generateTicketCode(),
    pilgrimName: payload.pilgrimName || 'Anonymous Pilgrim',
    contactInfo: payload.contactInfo || 'Not provided',
    language: payload.language || 'en',
    question: payload.question,
    category: payload.category || 'general',
    status: 'open',
    resolutionNotes: '',
    channel: payload.channel || 'web',
    createdAt: new Date().toISOString(),
  };

  if (isDatabaseConnected()) {
    const created = await HelpdeskTicket.create(ticketData);
    return created.toObject();
  }

  const memTicket = { _id: ticketData.ticketCode, ...ticketData };
  inMemoryTickets = [memTicket, ...inMemoryTickets];
  return memTicket;
}

export async function listTickets() {
  if (isDatabaseConnected()) {
    return HelpdeskTicket.find({}).sort({ createdAt: -1 }).lean();
  }
  return inMemoryTickets;
}

export async function updateTicket(id, updates) {
  const allowed = {};
  if (updates.status) allowed.status = updates.status;
  if (updates.resolutionNotes !== undefined) allowed.resolutionNotes = updates.resolutionNotes;

  if (isDatabaseConnected()) {
    return HelpdeskTicket.findByIdAndUpdate(id, allowed, { new: true }).lean();
  }

  let updatedTicket = null;
  inMemoryTickets = inMemoryTickets.map((ticket) => {
    if (ticket._id === id || ticket.ticketCode === id) {
      updatedTicket = { ...ticket, ...allowed, updatedAt: new Date().toISOString() };
      return updatedTicket;
    }
    return ticket;
  });

  return updatedTicket;
}
