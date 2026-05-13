import { Router } from 'express';
import {
  listEmployers,
  getEmployer,
  updateEmployer,
  deleteEmployer,
} from '../controllers/employerController';
import { requireAuth } from '../middleware/requireAuth';
import { requireCompany } from '../middleware/requireCompany';

export const employersRouter = Router();

employersRouter.use(requireAuth, requireCompany);

employersRouter.get('/',                listEmployers);
employersRouter.get('/:empId',          getEmployer);
employersRouter.patch('/:employerID',   updateEmployer);
employersRouter.delete('/:employerID',  deleteEmployer);
