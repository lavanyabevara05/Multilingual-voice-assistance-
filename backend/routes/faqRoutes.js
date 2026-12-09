import { Router } from 'express';
import { handleGetFaqs, handleCreateFaq } from '../controllers/faqController.js';
import { requireAuthPlaceholder } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', handleGetFaqs);
router.post('/', requireAuthPlaceholder, handleCreateFaq);

export default router;
