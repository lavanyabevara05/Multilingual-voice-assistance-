import { Router } from 'express';
import { handleLogin, handleGetMe } from '../controllers/authController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/login', handleLogin);
router.get('/me', authenticateJwt, handleGetMe);

export default router;
