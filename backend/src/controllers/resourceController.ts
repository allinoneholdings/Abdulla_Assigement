import { Request, Response } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  createResourceService,
  getResourcesService,
  updateResourceService,
} from '../services/resourceService.js';
import { successResponse } from '../utils/response.js';

// @desc    Create a new resource
// @route   POST /api/resources
// @access  Private/Admin
export const createResource = asyncHandler(async (req: Request, res: Response) => {
  const data = await createResourceService(req.body);
  return successResponse(res, 201, data, 'Resource created successfully');
});

// @desc    Get all resources
// @route   GET /api/resources
// @access  Public
export const getResources = asyncHandler(async (req: Request, res: Response) => {
  const data = await getResourcesService();
  return successResponse(res, 200, data, 'Resources retrieved successfully');
});

// @desc    Update a resource
// @route   PUT /api/resources/:id
// @access  Private/Admin
export const updateResource = asyncHandler(async (req: Request, res: Response) => {
  const data = await updateResourceService(req.params.id as string, req.body);
  return successResponse(res, 200, data, 'Resource updated successfully');
});
