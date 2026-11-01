import rateLimit from 'express-rate-limit';

// Auth rate limiter (max 20 requests per 15 min per IP to prevent brute force)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Enquiry submission rate limiter (max 10 requests per 15 min per IP)
export const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: {
    success: false,
    message: 'Too many enquiry requests from this IP. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
