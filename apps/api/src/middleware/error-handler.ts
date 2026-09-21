import { Request, Response, NextFunction } from 'express';
import type { ApiResponse } from '@polyhub/types';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code?: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response<ApiResponse<null>>,
  _next: NextFunction,
) {
  console.error('[Error]', err.message);

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      data: null,
      error: err.message,
      timestamp: Date.now(),
    });
  }

  return res.status(500).json({
    success: false,
    data: null,
    error: 'Internal server error',
    timestamp: Date.now(),
  });
}
