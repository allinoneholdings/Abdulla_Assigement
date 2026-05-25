import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError.js';
import { errorResponse } from '../utils/response.js';

export const notFound = (req: Request, res: Response, next: NextFunction) => {
  const error = new AppError(`Not Found - ${req.originalUrl}`, 404);
  next(error);
};

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  let statusCode = err.statusCode || (res.statusCode === 200 ? 500 : res.statusCode);
  let message = err.message;

  // Handle Mongoose CastError (e.g., invalid ObjectId)
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    statusCode = 404;
    message = 'Resource not found';
  }

  // Handle Mongoose Validation Error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e: any) => e.message)
      .join(', ');
  }

  // Handle Mongoose Duplicate Key Error
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue)[0];
    message = `Duplicate value: a record with this ${field} already exists`;
  }

  // Set the response status and use the uniform errorResponse
  res.status(statusCode);
  
  const data = process.env.NODE_ENV === 'production' ? null : { stack: err.stack };
  
  // Note: We bypass errorResponse utility temporarily just to include the stack trace properly for debugging,
  // or we can just send it directly using the exact format.
  return res.json({
    success: false,
    message,
    ...(data && { data }),
  });
};
