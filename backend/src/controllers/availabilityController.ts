import { Request, Response } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';
import { checkAvailabilityService, getMonthAvailabilityService, getDayAvailabilityService } from '../services/availabilityService.js';
import { successResponse } from '../utils/response.js';

// @desc    Get resource availability for a specific date
// @route   GET /api/availability
// @access  Private (Admin & Cashier)
export const checkAvailability = asyncHandler(async (req: Request, res: Response) => {
  const { date, resourceType } = req.query as { date?: string, resourceType?: string };
  const data = await checkAvailabilityService(date as string, resourceType);
  return successResponse(res, 200, data, 'Availability retrieved successfully');
});

// @desc    Get month-level availability for a resource (day statuses: free/partial/full)
// @route   GET /api/availability/month?resourceId=xxx&year=2024&month=6&tzOffset=-330
// @access  Private (Admin & Cashier)
export const getMonthAvailability = asyncHandler(async (req: Request, res: Response) => {
  const { resourceId, year, month, tzOffset } = req.query as { resourceId: string; year: string; month: string; tzOffset?: string };
  const data = await getMonthAvailabilityService(resourceId, parseInt(year), parseInt(month), tzOffset ? parseInt(tzOffset) : 0);
  return successResponse(res, 200, data, 'Month availability retrieved successfully');
});

// @desc    Get booked slots for a specific resource on a specific day
// @route   GET /api/availability/day?resourceId=xxx&dayStart=ISO&dayEnd=ISO
// @access  Private (Admin & Cashier)
export const getDayAvailability = asyncHandler(async (req: Request, res: Response) => {
  const { resourceId, dayStart, dayEnd } = req.query as { resourceId: string; dayStart: string; dayEnd: string };
  const data = await getDayAvailabilityService(resourceId, dayStart, dayEnd);
  return successResponse(res, 200, data, 'Day availability retrieved successfully');
});
