import { Router } from 'express';
import { handleChat, handleListLanguages } from '../controllers/chatController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', optionalAuth, handleChat);
router.get('/languages', handleListLanguages);

export default router;
