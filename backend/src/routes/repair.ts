import { Router } from 'express';
import {
  createRepair,
  listRepairs,
  getRepair,
  updateRepair,
  finishRepair,
  deleteRepair,
} from '../controllers/repairController';
import { requireAuth } from '../middleware/requireAuth';
import { requireCompany } from '../middleware/requireCompany';

export const repairRouter = Router();

repairRouter.use(requireAuth, requireCompany);

repairRouter.get('/',                            listRepairs);
// Register the finished route BEFORE :repairID so it isn't shadowed
repairRouter.post('/finished/:repairID',         finishRepair);
repairRouter.post('/:carID',                     createRepair);
repairRouter.get('/:repairID',                   getRepair);
repairRouter.patch('/:repairID',                 updateRepair);
repairRouter.delete('/:repairID',                deleteRepair);
