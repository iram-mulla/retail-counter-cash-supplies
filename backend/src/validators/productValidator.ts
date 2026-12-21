import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().min(2, 'Product name is required').max(200),
  category: z.string().min(1, 'Category ID is required'),
  brand: z.string().min(1, 'Brand is required'),
  sku: z.string().min(1, 'SKU is required'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  shortDescription: z.string().min(5).max(300),
  images: z.array(z.string()).default([]),
  price: z.number().nonnegative('Price must be greater than or equal to 0'),
  currency: z.literal('INR').default('INR'),
  packQuantity: z.string().min(1, 'Pack quantity is required'),
  minOrderQuantity: z.number().int().positive().default(1),
  stockStatus: z
    .enum(['in_stock', 'low_stock', 'made_to_order', 'out_of_stock', 'unverified'])
    .default('unverified'),
  specifications: z.record(z.string()).default({}),
  isFeatured: z.boolean().default(false),
  status: z.enum(['active', 'draft', 'archived']).default('active'),
  disclaimer: z.string().optional(),
});

export const updateProductSchema = createProductSchema.partial();
