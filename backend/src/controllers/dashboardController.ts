import { Request, Response } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  getDashboardStatsService,
  getBookingsOverviewService,
} from '../services/dashboardService.js';
import { successResponse } from '../utils/response.js';

// @desc    Get dashboard key statistics
// @route   GET /api/dashboard/stats
// @access  Private/Admin
export const getDashboardStats = asyncHandler(async (req: Request, res: Response) => {
  const data = await getDashboardStatsService();
  return successResponse(res, 200, data, 'Stats retrieved successfully');
});

// @desc    Get bookings overview/recent bookings for dashboard
// @route   GET /api/dashboard/bookings-overview
// @access  Private/Admin
export const getBookingsOverview = asyncHandler(async (req: Request, res: Response) => {
  const data = await getBookingsOverviewService();
  return successResponse(res, 200, data, 'Overview retrieved successfully');
});
