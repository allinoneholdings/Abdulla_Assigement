import express from 'express';
import { checkAvailability, getMonthAvailability, getDayAvailability } from '../controllers/availabilityController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Route is protected, available to both CASHIER and ADMIN
router.use(protect);
router.use(authorize('ADMIN', 'CASHIER'));

router.get('/', checkAvailability);
router.get('/month', getMonthAvailability);
router.get('/day', getDayAvailability);


export default router;
