import { Router } from 'express';
import {
  getProducts,
  getProductByIdOrSlug,
  getProductBrands,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';
import { validateRequest } from '../middleware/validate';
import { createProductSchema, updateProductSchema } from '../validators/productValidator';

const router = Router();

router.get('/', getProducts);
router.get('/meta/brands', getProductBrands);
router.get('/:idOrSlug', getProductByIdOrSlug);
router.post('/', authenticate, requireAdmin, validateRequest(createProductSchema), createProduct);
router.put('/:id', authenticate, requireAdmin, validateRequest(updateProductSchema), updateProduct);
router.delete('/:id', authenticate, requireAdmin, deleteProduct);

export default router;
