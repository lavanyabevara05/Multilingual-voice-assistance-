import { Router } from 'express';
import {
  handleGetFaqs,
  handleCreateFaq,
  handleUpdateFaq,
  handleDeleteFaq,
} from '../controllers/faqController.js';
import { authenticateJwt, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', handleGetFaqs);
router.post('/', authenticateJwt, requireRole('admin'), handleCreateFaq);
router.patch('/:id', authenticateJwt, requireRole('admin'), handleUpdateFaq);
router.delete('/:id', authenticateJwt, requireRole('admin'), handleDeleteFaq);

export default router;
