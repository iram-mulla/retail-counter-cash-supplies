import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { randomUUID } from 'crypto';
import { ENV } from './config/env';
import { connectDB, redactMongoUris } from './config/db';
import { assertSigningSecret } from './utils/jwt';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware';
import { getProductImageDirectory, isLocalProductImageStorageAvailable } from './services/images/productImageService';

import authRoutes from './routes/authRoutes';
import categoryRoutes from './routes/categoryRoutes';
import productRoutes from './routes/productRoutes';
import enquiryRoutes from './routes/enquiryRoutes';
import adminRoutes from './routes/adminRoutes';
import feedbackRoutes from './routes/feedbackRoutes';

const app = express();

// Security and utility middleware
// Only enable bounded proxy trust when TRUST_PROXY_HOPS is explicitly set (1 for a
// single reverse proxy such as Render). Never use `true`/unbounded trust.
if (ENV.TRUST_PROXY_HOPS > 0) {
  app.set('trust proxy', ENV.TRUST_PROXY_HOPS);
}
app.use(helmet());
app.use((req, res, next) => {
  const requestId = randomUUID();
  res.setHeader('X-Request-Id', requestId);
  res.locals.requestId = requestId;
  next();
});
app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = ENV.CLIENT_URL.split(',').map((url) => url.trim()).filter(Boolean);
      const isDevelopmentOrigin =
        ENV.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');
      callback(null, !origin || allowedOrigins.includes(origin) || isDevelopmentOrigin);
    },
    credentials: true,
  })
);
// Include the request correlation ID in access logs so client/server errors
// can be matched to the X-Request-Id header and error response bodies.
app.use(
  morgan(
    (tokens, req, res) =>
      JSON.stringify({
        level: 'access',
        requestId: res.locals.requestId || '-',
        method: tokens.method(req, res),
        // Path only: avoid logging query strings that may carry tokens or PII.
        path: req.path,
        status: Number(tokens.status(req, res)) || undefined,
        durationMs: Number(tokens['response-time'](req, res)),
        ...(ENV.NODE_ENV === 'production'
          ? {
              remoteAddress: tokens['remote-addr'](req, res),
              userAgent: tokens['user-agent'](req, res),
              bytes: tokens.res(req, res, 'content-length'),
            }
          : {}),
      }),
    { stream: { write: (line: string) => console.log(line.trim()) } }
  )
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

if (isLocalProductImageStorageAvailable(ENV.NODE_ENV)) {
  app.use(
    '/uploads/products',
    express.static(getProductImageDirectory(), {
      fallthrough: true,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
      },
    })
  );
}

const serviceName = 'Retail Counter & Cash Handling Supplies API';

app.get('/api/health/live', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: serviceName,
  });
});

const checkReadiness = async (_req: express.Request, res: express.Response): Promise<void> => {
  try {
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
      throw new Error('Database connection is unavailable.');
    }
    await mongoose.connection.db.admin().ping();
    res.status(200).json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
      service: serviceName,
      environment: ENV.APP_ENVIRONMENT,
    });
  } catch (error) {
    console.warn(
      JSON.stringify({
        level: 'warn',
        event: 'readiness_check_failed',
        requestId: res.locals.requestId,
        errorName: error instanceof Error ? error.name : 'UnknownError',
      })
    );
    res.status(503).json({
      status: 'unavailable',
      database: 'unavailable',
      timestamp: new Date().toISOString(),
      service: serviceName,
      environment: ENV.APP_ENVIRONMENT,
    });
  }
};

app.get('/api/health/ready', checkReadiness);
app.get('/api/health', checkReadiness);

// Mount modular API routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/feedback', feedbackRoutes);

// Error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

// Bootstrap server
const startServer = async () => {
  try {
    assertSigningSecret();
    if (ENV.NODE_ENV === 'production' && !ENV.MONGODB_URI) {
      throw new Error('MONGODB_URI must be configured before starting the API in production.');
    }
    if (ENV.NODE_ENV === 'production' && !ENV.CLIENT_URL.trim()) {
      throw new Error('CLIENT_URL must contain the deployed frontend origin in production.');
    }
    await connectDB();
    const port = parseInt(ENV.PORT, 10) || 5000;
    const server = app.listen(port, '0.0.0.0', () => {
      console.log(`====================================================`);
      console.log(`Retail Cash Handling API Server running on port ${port}`);
      console.log(`Environment: ${ENV.APP_ENVIRONMENT}`);
      console.log(`Health check: http://localhost:${port}/api/health`);
      console.log(`====================================================`);
    });

    let shuttingDown = false;
    const shutdown = (signal: string) => {
      if (shuttingDown) return;
      shuttingDown = true;
      console.log(JSON.stringify({ level: 'info', event: 'shutdown', signal }));
      server.close(() => {
        void mongoose.disconnect().finally(() => process.exit(0));
      });
    };
    process.once('SIGTERM', () => shutdown('SIGTERM'));
    process.once('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    const message = redactMongoUris(error instanceof Error ? error.message : String(error));
    console.error('Failed to start server:', { name: error instanceof Error ? error.name : 'UnknownError', message });
    process.exit(1);
  }
};

if (require.main === module) {
  void startServer();
}

export default app;
