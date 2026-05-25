import express from 'express';
import {
  createResource,
  getResources,
  updateResource,
} from '../controllers/resourceController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router
  .route('/')
  .get(getResources)
  .post(protect, authorize('ADMIN'), createResource);

router
  .route('/:id')
  .put(protect, authorize('ADMIN'), updateResource);

export default router;
