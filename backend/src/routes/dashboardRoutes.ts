import express from 'express';
import {
  getDashboardStats,
  getBookingsOverview,
} from '../controllers/dashboardController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// All dashboard routes are restricted to ADMIN only
router.use(protect);
router.use(authorize('ADMIN'));

router.get('/stats', getDashboardStats);
router.get('/bookings-overview', getBookingsOverview);

export default router;
