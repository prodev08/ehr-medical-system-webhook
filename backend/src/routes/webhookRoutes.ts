import { Router } from 'express';
import { handleWebhook } from '../controllers/webhookController';

export const webhookRoutes = Router();

webhookRoutes.post('/events', handleWebhook);
