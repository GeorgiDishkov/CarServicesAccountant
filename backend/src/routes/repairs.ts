import { Router } from 'express';
import { batchUpdate } from '../controllers/repairsController';
import { requireAuth } from '../middleware/requireAuth';
import { requireCompany } from '../middleware/requireCompany';

export const repairsRouter = Router();

repairsRouter.use(requireAuth, requireCompany);

repairsRouter.post('/updates', batchUpdate);
