import { Router } from 'express';
import {
  getAllCategories,
  getCategoryByIdOrSlug,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController';
import { authenticate, optionalAuthenticate, requireAdmin } from '../middleware/authMiddleware';
import { validateRequest } from '../middleware/validate';
import { createCategorySchema, updateCategorySchema } from '../validators/categoryValidator';
import { requireAdminForQuery } from '../middleware/adminQueryAuth';

const router = Router();

router.get('/', requireAdminForQuery((req) => req.query.includeInactive === 'true'), getAllCategories);
router.get('/:idOrSlug', optionalAuthenticate, getCategoryByIdOrSlug);
router.post('/', authenticate, requireAdmin, validateRequest(createCategorySchema), createCategory);
router.put('/:id', authenticate, requireAdmin, validateRequest(updateCategorySchema), updateCategory);
router.delete('/:id', authenticate, requireAdmin, deleteCategory);

export default router;
