import { createTicket, listTickets, updateTicket } from '../services/escalationService.js';

export async function handleListTickets(_req, res, next) {
  try {
    const tickets = await listTickets();
    return res.json({
      success: true,
      count: tickets.length,
      data: tickets,
    });
  } catch (error) {
    return next(error);
  }
}

export async function handleCreateTicket(req, res, next) {
  try {
    const { pilgrimName, contactInfo, language, question, category, channel } = req.body || {};

    if (!question || !String(question).trim()) {
      return res.status(400).json({
        success: false,
        error: 'Question is required to create a helpdesk ticket.',
      });
    }

    const ticket = await createTicket({
      pilgrimName,
      contactInfo,
      language,
      question: String(question).trim(),
      category,
      channel,
    });

    return res.status(201).json({
      success: true,
      data: ticket,
    });
  } catch (error) {
    return next(error);
  }
}

export async function handleUpdateTicket(req, res, next) {
  try {
    const { id } = req.params;
    const { status, resolutionNotes } = req.body || {};

    const updated = await updateTicket(id, { status, resolutionNotes });
    if (!updated) {
      return res.status(404).json({
        success: false,
        error: 'Helpdesk ticket not found.',
      });
    }

    return res.json({
      success: true,
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
}
