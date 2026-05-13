import { Router } from 'express';
import { getCashbox, updateCashbox } from '../controllers/cashboxController';
import { requireAuth } from '../middleware/requireAuth';
import { requireCompany } from '../middleware/requireCompany';

export const cashboxRouter = Router();

cashboxRouter.use(requireAuth, requireCompany);

cashboxRouter.get('/:id',    getCashbox);
cashboxRouter.patch('/:id',  updateCashbox);
