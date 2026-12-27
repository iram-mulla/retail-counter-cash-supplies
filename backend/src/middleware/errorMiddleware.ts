import { Request, Response, NextFunction } from 'express';
import { ENV } from '../config/env';
import { redactMongoUris } from '../config/db';

export interface AppError extends Error {
  statusCode?: number;
  code?: number;
  keyValue?: Record<string, any>;
  errors?: Record<string, any>;
}

export const errorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let statusCode = err.statusCode || 500;
  let message = redactMongoUris(err.message || 'Internal Server Error');
  const isProduction = ENV.NODE_ENV === 'production';
  const requestId: string | undefined = res.locals.requestId;

  if (err.code === 11000) {
    statusCode = 409;
    message = 'A record with those details already exists.';
  }

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Resource not found or invalid identifier format';
  }

  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val: any) => val.message)
      .join(', ');
  }

  if (isProduction && statusCode >= 500) {
    message = 'Internal Server Error';
    console.error(
      JSON.stringify({
        level: 'error',
        requestId,
        method: req.method,
        path: req.path,
        statusCode,
        errorName: err.name,
      })
    );
  } else {
    console.error(
      JSON.stringify({
        level: statusCode >= 500 ? 'error' : 'warn',
        requestId,
        method: req.method,
        path: req.path,
        statusCode,
        message: redactMongoUris(message),
      })
    );
  }
  if (!isProduction && statusCode >= 500) {
    console.error(redactMongoUris(err.stack || ''));
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(requestId ? { requestId } : {}),
    ...(ENV.NODE_ENV === 'development' && { stack: redactMongoUris(err.stack || '') }),
  });
};

export const notFoundHandler = (req: Request, res: Response): void => {
  const requestId: string | undefined = res.locals.requestId;
  // Do not reflect req.originalUrl: query strings may contain tokens or PII.
  res.status(404).json({
    success: false,
    message: 'Resource not found.',
    ...(requestId ? { requestId } : {}),
  });
};
