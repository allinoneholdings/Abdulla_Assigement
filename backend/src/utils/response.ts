import { Response } from 'express';

// Utility for formatting standard API responses
export const successResponse = (res: Response, statusCode: number, data: any, message = 'Success') => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

export const errorResponse = (res: Response, statusCode: number, message = 'Error') => {
  return res.status(statusCode).json({
    success: false,
    message,
  });
};
