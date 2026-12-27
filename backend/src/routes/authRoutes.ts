import { Router } from 'express';
import {
  register,
  login,
  logout,
  getMe,
  updateMe,
  seedAdmin,
  verifyEmail,
  resendVerificationEmail,
  requestPasswordReset,
  resetPassword,
} from '../controllers/authController';
import { authenticate } from '../middleware/authMiddleware';
import { validateRequest } from '../middleware/validate';
import {
  registerSchema,
  loginSchema,
  seedAdminSchema,
  updateProfileSchema,
  verifyEmailSchema,
  requestEmailActionSchema,
  resetPasswordSchema,
} from '../validators/authValidator';
import { authLimiter, emailRequestLimiter, emailTokenLimiter } from '../middleware/rateLimiter';

const router = Router();

router.post('/register', authLimiter, validateRequest(registerSchema), register);
router.post('/login', authLimiter, validateRequest(loginSchema), login);
router.post('/verify-email', emailTokenLimiter, validateRequest(verifyEmailSchema), verifyEmail);
router.post(
  '/resend-verification',
  emailRequestLimiter,
  validateRequest(requestEmailActionSchema),
  resendVerificationEmail
);
router.post(
  '/forgot-password',
  emailRequestLimiter,
  validateRequest(requestEmailActionSchema),
  requestPasswordReset
);
router.post('/reset-password', emailTokenLimiter, validateRequest(resetPasswordSchema), resetPassword);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.patch('/me', authenticate, validateRequest(updateProfileSchema), updateMe);
router.post('/seed-admin', authLimiter, validateRequest(seedAdminSchema), seedAdmin);

export default router;
