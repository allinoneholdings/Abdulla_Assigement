import { Request, Response } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  registerUserService,
  loginUserService,
  getUserProfileService,
  getUsersService,
} from '../services/authService.js';
import { successResponse } from '../utils/response.js';

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = asyncHandler(async (req: Request, res: Response) => {
  const data = await registerUserService(req.body);
  return successResponse(res, 201, data, 'User registered successfully');
});

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = asyncHandler(async (req: Request, res: Response) => {
  const data = await loginUserService(req.body);
  return successResponse(res, 200, data, 'Login successful');
});

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
export const getUserProfile = asyncHandler(async (req: Request, res: Response) => {
  const data = await getUserProfileService(req.user._id as string);
  return successResponse(res, 200, data, 'Profile retrieved successfully');
});

// @desc    Get all users (Admin only example)
// @route   GET /api/auth/users
// @access  Private/Admin
export const getUsers = asyncHandler(async (req: Request, res: Response) => {
  const data = await getUsersService();
  return successResponse(res, 200, data, 'Users retrieved successfully');
});
