import { Request, Response } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  createCustomerService,
  getCustomersService,
  getCustomerByIdService,
  searchCustomerService,
} from '../services/customerService.js';
import { successResponse } from '../utils/response.js';

// @desc    Create a new customer
// @route   POST /api/customers
// @access  Private (Admin & Cashier)
export const createCustomer = asyncHandler(async (req: Request, res: Response) => {
  const data = await createCustomerService(req.body);
  return successResponse(res, 201, data, 'Customer created successfully');
});

// @desc    Get all customers
// @route   GET /api/customers
// @access  Private (Admin & Cashier)
export const getCustomers = asyncHandler(async (req: Request, res: Response) => {
  const data = await getCustomersService();
  return successResponse(res, 200, data, 'Customers retrieved successfully');
});

// @desc    Get customer by ID
// @route   GET /api/customers/:id
// @access  Private (Admin & Cashier)
export const getCustomerById = asyncHandler(async (req: Request, res: Response) => {
  const data = await getCustomerByIdService(req.params.id as string);
  return successResponse(res, 200, data, 'Customer retrieved successfully');
});

// @desc    Search customer by email or phone
// @route   GET /api/customers/search?q=value
// @access  Private (Admin & Cashier)
export const searchCustomer = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query.q as string;
  const data = await searchCustomerService(query);
  return successResponse(res, 200, data, 'Search completed');
});
