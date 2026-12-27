import { Router } from 'express';
import { getDashboardStats } from '../controllers/adminController';
import { importProductsCsv, uploadProductImage } from '../controllers/adminProductController';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';
import { receiveProductCsv, receiveProductImage } from '../middleware/fileUpload';
import { adminUploadLimiter } from '../middleware/rateLimiter';

const router = Router();

router.get('/stats', authenticate, requireAdmin, getDashboardStats);
router.post(
  '/product-images',
  authenticate,
  requireAdmin,
  adminUploadLimiter,
  receiveProductImage,
  uploadProductImage
);
router.post(
  '/products/import',
  authenticate,
  requireAdmin,
  adminUploadLimiter,
  receiveProductCsv,
  importProductsCsv
);

export default router;
