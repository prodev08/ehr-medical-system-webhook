import { Router, Response } from 'express';
import { store } from '../config/store';

export const apiRoutes = Router();

apiRoutes.get('/patients', (_req, res: Response) => {
  res.json(store.getAllPatients());
});

apiRoutes.get('/sessions', (_req, res: Response) => {
  res.json(store.getAllSessions());
});

apiRoutes.get('/snapshot', (_req, res: Response) => {
  res.json(store.getSnapshot());
});
