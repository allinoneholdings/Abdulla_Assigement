import express from 'express';
import {
  createBooking,
  getBookings,
  getBookingById,
  deleteBooking,
} from '../controllers/bookingController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(authorize('ADMIN', 'CASHIER'), getBookings)
  .post(authorize('CASHIER'), createBooking);

router
  .route('/:id')
  .get(authorize('ADMIN', 'CASHIER'), getBookingById)
  .delete(authorize('CASHIER'), deleteBooking);

export default router;
