import { z } from 'zod';
import { isValidGSTIN, isValidIndianPinCode, isValidPhone, INDIAN_STATES_AND_UTS, MARKET_CONFIG } from '../config/market';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Invalid email address').max(254),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  companyName: z.string().min(2).max(150),
  phone: z.string().refine(isValidPhone, 'Enter a valid Indian mobile number or international number with country code'),
  country: z.string().default(MARKET_CONFIG.countryName),
  state: z.enum(INDIAN_STATES_AND_UTS),
  city: z.string().min(2).max(100),
  postalCode: z.string().refine(isValidIndianPinCode, 'Enter a valid six-digit Indian PIN code'),
  businessAddress: z.string().min(5).max(500),
  gstin: z.string().optional().refine((value) => !value || isValidGSTIN(value), 'Enter a valid GSTIN format'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address').max(254),
  password: z.string().min(1, 'Password is required'),
});

const emailActionTokenSchema = z.string().regex(/^[a-f0-9]{64}$/i, 'Invalid or expired link.');

export const emailAddressSchema = z.string().trim().email('Invalid email address').max(254);

export const verifyEmailSchema = z.object({
  token: emailActionTokenSchema,
}).strict();

export const requestEmailActionSchema = z.object({
  email: emailAddressSchema,
}).strict();

export const resetPasswordSchema = z.object({
  token: emailActionTokenSchema,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(128, 'Password cannot exceed 128 characters.'),
}).strict();

export const seedAdminSchema = z
  .object({
    name: z.string().min(2).max(100),
    email: z.string().trim().email('Invalid email address').max(254),
    password: z.string().min(8).max(128),
    setupSecret: z.string().min(1, 'Setup secret is required').max(512),
  })
  .strict();

export const updateProfileSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(100).optional(),
    companyName: z.string().min(2, 'Company name must be at least 2 characters').max(150).optional(),
    phone: z
      .string()
      .refine(isValidPhone, 'Enter a valid Indian mobile number or international number with country code')
      .optional(),
    country: z.string().min(2).max(100).optional(),
    state: z.enum(INDIAN_STATES_AND_UTS).optional(),
    city: z.string().min(2, 'City must be at least 2 characters').max(100).optional(),
    postalCode: z.string().refine(isValidIndianPinCode, 'Enter a valid six-digit Indian PIN code').optional(),
    businessAddress: z.string().min(5, 'Business address must be at least 5 characters').max(500).optional(),
    gstin: z
      .string()
      .optional()
      .refine((value) => !value || isValidGSTIN(value), 'Enter a valid GSTIN format'),
  })
  .strict();
