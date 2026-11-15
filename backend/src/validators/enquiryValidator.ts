import { z } from 'zod';
import { isValidGSTIN, isValidIndianPinCode, isValidPhone, INDIAN_STATES_AND_UTS, MARKET_CONFIG } from '../config/market';

export const createEnquirySchema = z.object({
  customerName: z.string().min(2, 'Customer name is required').max(100),
  businessName: z.string().min(2, 'Business name is required').max(150),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().refine(isValidPhone, 'Enter a valid Indian mobile number or international number with country code'),
  country: z.string().default(MARKET_CONFIG.countryName),
  state: z.enum(INDIAN_STATES_AND_UTS),
  city: z.string().min(2).max(100),
  postalCode: z.string().refine(isValidIndianPinCode, 'Enter a valid six-digit Indian PIN code'),
  businessAddress: z.string().min(5).max(500),
  gstin: z.string().optional().refine((value) => !value || isValidGSTIN(value), 'Enter a valid GSTIN format'),
  productId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid product').optional(),
  productName: z.string().optional(),
  requiredQuantity: z.number().int().positive('Quantity must be at least 1'),
  message: z.string().min(10, 'Message must be at least 10 characters').max(2000),
});

export const updateEnquiryStatusSchema = z.object({
  status: z.enum(['pending', 'reviewed', 'quoted', 'resolved', 'cancelled']),
  adminNotes: z.string().max(1000).optional(),
});
