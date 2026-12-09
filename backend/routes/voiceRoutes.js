import { Router } from 'express';
import { handleTranscribe, handleSynthesize } from '../controllers/voiceController.js';

const router = Router();

router.post('/transcribe', handleTranscribe);
router.post('/synthesize', handleSynthesize);

export default router;
