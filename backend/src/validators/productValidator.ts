import { z } from 'zod';

const productImageSchema = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    if (/^\/uploads\/products\/[a-f0-9-]{36}\.(?:png|jpe?g|webp)$/i.test(value)) return true;
    try {
      const url = new URL(value);
      return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
    } catch {
      return false;
    }
  }, 'Images must use an HTTP(S) URL or a locally uploaded product image.');

const priceSchema = z
  .number()
  .finite()
  .min(0, 'Price must be greater than or equal to 0')
  .max(999999999.99, 'Price exceeds the supported range.')
  .refine(
    (value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.0000001,
    'Price must have no more than two decimal places.'
  );

const specificationsSchema = z
  .record(
    z.string().trim().min(1).max(100),
    z.string().trim().max(500)
  )
  .refine((value) => Object.keys(value).length <= 50, 'A product can have at most 50 specifications.');

export const createProductSchema = z.object({
  name: z.string().min(2, 'Product name is required').max(200),
  category: z.string().min(1, 'Category ID or slug is required').max(100),
  brand: z.string().trim().min(1, 'Brand is required').max(120),
  sku: z.string().trim().min(1).max(80).regex(/^[A-Za-z0-9._/-]+$/, 'SKU contains unsupported characters.'),
  vendorReference: z.string().trim().max(120).optional(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(10000),
  shortDescription: z.string().trim().min(5).max(300),
  images: z.array(productImageSchema).max(10).default([]),
  price: priceSchema,
  currency: z.literal('INR').default('INR'),
  packQuantity: z.string().trim().min(1, 'Pack quantity is required').max(120),
  minOrderQuantity: z.number().int().positive().max(1000000).default(1),
  stockStatus: z
    .enum(['in_stock', 'low_stock', 'made_to_order', 'out_of_stock', 'unverified'])
    .default('unverified'),
  specifications: specificationsSchema.default({}),
  isFeatured: z.boolean().default(false),
  status: z.enum(['active', 'draft', 'archived']).default('active'),
  disclaimer: z.string().trim().max(1000).optional(),
}).strict();

export const updateProductSchema = createProductSchema.partial();
