import { Router } from 'express';
import {
  createCar,
  listCars,
  getCar,
  searchCars,
  updateCar,
  deleteCar,
} from '../controllers/carController';
import { requireAuth } from '../middleware/requireAuth';
import { requireCompany } from '../middleware/requireCompany';

export const carRouter = Router();

// All car routes require both authentication and x-company-id header
carRouter.use(requireAuth, requireCompany);

carRouter.post('/',                       createCar);
carRouter.get('/',                        listCars);
carRouter.get('/search/:mark/:model',     searchCars);
carRouter.get('/:carID',                  getCar);
carRouter.patch('/:carID',                updateCar);
carRouter.delete('/:carID',               deleteCar);
