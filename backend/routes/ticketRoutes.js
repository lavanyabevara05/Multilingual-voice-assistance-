import { Router } from 'express';
import {
  handleListTickets,
  handleCreateTicket,
  handleUpdateTicket,
} from '../controllers/ticketController.js';
import { requireAuthPlaceholder } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', requireAuthPlaceholder, handleListTickets);
router.post('/', handleCreateTicket);
router.patch('/:id', requireAuthPlaceholder, handleUpdateTicket);

export default router;
