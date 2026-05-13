import { Router } from 'express';
import {
  registerCompany,
  registerEmployee,
  loginEmployee,
  loginCompany,
  logout,
  protection,
} from '../controllers/authController';
import { requireAuth } from '../middleware/requireAuth';

export const authRouter = Router();

authRouter.post('/register/company', registerCompany);
authRouter.post('/register',         registerEmployee);
authRouter.post('/login',            loginEmployee);
authRouter.post('/login/company',    loginCompany);
authRouter.post('/logout',           logout);
authRouter.get('/protection',        requireAuth, protection);
