import { Router } from 'express';
import { register, login, logout, getMe, updateMe, seedAdmin } from '../controllers/authController';
import { authenticate } from '../middleware/authMiddleware';
import { validateRequest } from '../middleware/validate';
import { registerSchema, loginSchema, seedAdminSchema, updateProfileSchema } from '../validators/authValidator';
import { authLimiter } from '../middleware/rateLimiter';

const router = Router();

router.post('/register', authLimiter, validateRequest(registerSchema), register);
router.post('/login', authLimiter, validateRequest(loginSchema), login);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.patch('/me', authenticate, validateRequest(updateProfileSchema), updateMe);
router.post('/seed-admin', authLimiter, validateRequest(seedAdminSchema), seedAdmin);

export default router;
