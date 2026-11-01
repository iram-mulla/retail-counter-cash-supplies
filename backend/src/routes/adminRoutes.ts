import { Router } from 'express';
import { getDashboardStats } from '../controllers/adminController';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';

const router = Router();

router.get('/stats', authenticate, requireAdmin, getDashboardStats);

export default router;
