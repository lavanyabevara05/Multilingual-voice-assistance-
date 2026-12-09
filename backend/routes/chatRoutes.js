import { Router } from 'express';
import { handleChat, handleListLanguages } from '../controllers/chatController.js';

const router = Router();

router.post('/', handleChat);
router.get('/languages', handleListLanguages);

export default router;
