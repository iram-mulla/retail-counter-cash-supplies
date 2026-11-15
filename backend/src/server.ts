import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { ENV } from './config/env';
import { connectDB } from './config/db';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware';

import authRoutes from './routes/authRoutes';
import categoryRoutes from './routes/categoryRoutes';
import productRoutes from './routes/productRoutes';
import enquiryRoutes from './routes/enquiryRoutes';
import adminRoutes from './routes/adminRoutes';

const app = express();

// Security and utility middleware
app.use(helmet());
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
app.use(morgan(ENV.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Health check endpoint
app.get('/api/health', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'ok' : 'unavailable',
    database: databaseConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
    service: 'Retail Counter & Cash Handling Supplies API',
    environment: ENV.NODE_ENV,
  });
});

// Mount modular API routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/admin', adminRoutes);

// Error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

// Bootstrap server
const startServer = async () => {
  try {
    if (ENV.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET must be configured with at least 32 characters before starting the API.');
    }
    if (ENV.NODE_ENV === 'production' && !ENV.MONGODB_URI) {
      throw new Error('MONGODB_URI must be configured before starting the API in production.');
    }
    if (ENV.NODE_ENV === 'production' && !ENV.CLIENT_URL.trim()) {
      throw new Error('CLIENT_URL must contain the deployed frontend origin in production.');
    }
    await connectDB();
    const port = parseInt(ENV.PORT, 10) || 5000;
    app.listen(port, '0.0.0.0', () => {
      console.log(`====================================================`);
      console.log(`Retail Cash Handling API Server running on port ${port}`);
      console.log(`Environment: ${ENV.NODE_ENV}`);
      console.log(`Health check: http://localhost:${port}/api/health`);
      console.log(`====================================================`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

if (require.main === module) {
  void startServer();
}

export default app;
