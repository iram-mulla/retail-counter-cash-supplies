import { Router } from 'express';
import {
  createEnquiry,
  getMyEnquiries,
  getMyEnquiryById,
  getEnquiries,
  getEnquiryById,
  updateEnquiryStatus,
} from '../controllers/enquiryController';
import { authenticate, optionalAuthenticate, requireAdmin } from '../middleware/authMiddleware';
import { validateRequest } from '../middleware/validate';
import { createEnquirySchema, updateEnquiryStatusSchema } from '../validators/enquiryValidator';
import { enquiryLimiter } from '../middleware/rateLimiter';

const router = Router();

router.post('/', enquiryLimiter, optionalAuthenticate, validateRequest(createEnquirySchema), createEnquiry);
router.get('/my', authenticate, getMyEnquiries);
router.get('/my/:id', authenticate, getMyEnquiryById);
router.get('/', authenticate, requireAdmin, getEnquiries);
router.get('/:id', authenticate, requireAdmin, getEnquiryById);
router.patch('/:id/status', authenticate, requireAdmin, validateRequest(updateEnquiryStatusSchema), updateEnquiryStatus);

export default router;
