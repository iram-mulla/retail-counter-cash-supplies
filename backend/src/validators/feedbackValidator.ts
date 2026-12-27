import { z } from 'zod';

const optionalTrimmed = (max: number) => z.string().trim().max(max).optional().or(z.literal(''));

export const createFeedbackSchema = z.object({
  name: z.string().trim().min(2, 'Name is required.').max(100),
  email: z.string().trim().email('Please provide a valid email.').max(254).optional().or(z.literal('')),
  phone: optionalTrimmed(20),
  companyName: optionalTrimmed(150),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  message: z.string().trim().min(10, 'Feedback message must be at least 10 characters.').max(2000),
  page: optionalTrimmed(200),
});

export const updateFeedbackStatusSchema = z.object({
  status: z.enum(['new', 'reviewed', 'resolved']),
});
