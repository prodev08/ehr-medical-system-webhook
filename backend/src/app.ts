import express from 'express';
import { webhookRoutes } from './routes/webhookRoutes';
import { apiRoutes } from './routes/apiRoutes';

const app = express();

app.use(express.json());

app.use('/webhooks', webhookRoutes);
app.use('/api', apiRoutes);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

export default app;
