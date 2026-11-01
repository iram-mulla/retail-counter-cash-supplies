import { Router } from 'express';
import {
  getAllCategories,
  getCategoryByIdOrSlug,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';
import { validateRequest } from '../middleware/validate';
import { createCategorySchema, updateCategorySchema } from '../validators/categoryValidator';

const router = Router();

router.get('/', getAllCategories);
router.get('/:idOrSlug', getCategoryByIdOrSlug);
router.post('/', authenticate, requireAdmin, validateRequest(createCategorySchema), createCategory);
router.put('/:id', authenticate, requireAdmin, validateRequest(updateCategorySchema), updateCategory);
router.delete('/:id', authenticate, requireAdmin, deleteCategory);

export default router;
