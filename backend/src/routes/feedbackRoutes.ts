import { Router } from 'express';
import { createFeedback, getFeedback, updateFeedbackStatus } from '../controllers/feedbackController';
import { validateRequest } from '../middleware/validate';
import { createFeedbackSchema, updateFeedbackStatusSchema } from '../validators/feedbackValidator';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';
import { feedbackLimiter } from '../middleware/rateLimiter';

const router = Router();

router.post('/', feedbackLimiter, validateRequest(createFeedbackSchema), createFeedback);
router.get('/', authenticate, requireAdmin, getFeedback);
router.patch('/:id/status', authenticate, requireAdmin, validateRequest(updateFeedbackStatusSchema), updateFeedbackStatus);

export default router;
