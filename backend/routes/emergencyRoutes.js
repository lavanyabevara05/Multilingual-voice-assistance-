import { Router } from 'express';
import { handleGetEmergencyContacts } from '../controllers/emergencyController.js';

const router = Router();

router.get('/', handleGetEmergencyContacts);

export default router;
