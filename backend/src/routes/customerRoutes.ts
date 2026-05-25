import express from 'express';
import {
  createCustomer,
  getCustomers,
  getCustomerById,
  searchCustomer,
} from '../controllers/customerController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(authorize('ADMIN', 'CASHIER'));


router.get('/search', searchCustomer);

router
  .route('/')
  .get(getCustomers)
  .post(createCustomer);

router
  .route('/:id')
  .get(getCustomerById);

export default router;
