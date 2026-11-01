import { z } from 'zod';

export const createEnquirySchema = z.object({
  customerName: z.string().min(2, 'Customer name is required').max(100),
  businessName: z.string().min(2, 'Business name is required').max(150),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().min(5, 'Phone number must be at least 5 digits'),
  productId: z.string().optional(),
  productName: z.string().optional(),
  requiredQuantity: z.number().int().positive('Quantity must be at least 1'),
  message: z.string().min(10, 'Message must be at least 10 characters').max(2000),
});

export const updateEnquiryStatusSchema = z.object({
  status: z.enum(['pending', 'reviewed', 'quoted', 'resolved', 'cancelled']),
  adminNotes: z.string().max(1000).optional(),
});
