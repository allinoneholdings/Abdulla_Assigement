import { Request, Response } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  createBookingService,
  getBookingsService,
  getBookingByIdService,
  cancelBookingService,
} from '../services/bookingService.js';
import { successResponse } from '../utils/response.js';

// @desc    Create a new booking
// @route   POST /api/bookings
// @access  Private (Cashier only)
export const createBooking = asyncHandler(async (req: Request, res: Response) => {
  const data = await createBookingService(req.body, req.user._id as string);
  return successResponse(res, 201, data, 'Booking created successfully');
});

// @desc    Get all bookings
// @route   GET /api/bookings
// @access  Private (Admin only)
export const getBookings = asyncHandler(async (req: Request, res: Response) => {
  const data = await getBookingsService();
  return successResponse(res, 200, data, 'Bookings retrieved successfully');
});

// @desc    Get booking by ID
// @route   GET /api/bookings/:id
// @access  Private
export const getBookingById = asyncHandler(async (req: Request, res: Response) => {
  const data = await getBookingByIdService(req.params.id as string);
  return successResponse(res, 200, data, 'Booking retrieved successfully');
});

// @desc    Cancel booking
// @route   DELETE /api/bookings/:id
// @access  Private
export const deleteBooking = asyncHandler(async (req: Request, res: Response) => {
  const { reason } = req.body;
  const data = await cancelBookingService(req.params.id as string, reason);
  return successResponse(res, 200, data, 'Booking cancelled successfully');
});
