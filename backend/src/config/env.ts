import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';

export const ENV = {
  PORT: process.env.PORT || '5000',
  NODE_ENV,
  MONGODB_URI:
    process.env.MONGODB_URI ||
    (NODE_ENV === 'production' ? '' : 'mongodb://127.0.0.1:27017/retail_cash_supplies'),
  JWT_SECRET: process.env.JWT_SECRET || '',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLIENT_URL: process.env.CLIENT_URL || (NODE_ENV === 'production' ? '' : 'http://localhost:3000'),
  ADMIN_SETUP_SECRET: process.env.ADMIN_SETUP_SECRET || '',
};
