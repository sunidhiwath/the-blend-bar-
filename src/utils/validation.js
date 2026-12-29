'use strict';

const { z } = require('zod');

const phoneRegex = /^[+]?[\d\s()-]{8,18}$/;

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(150),
  phone: z.string().trim().regex(phoneRegex, 'Please enter a valid contact number'),
  address: z.string().trim().min(8, 'Please enter your complete delivery address').max(400),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must include at least one letter')
    .regex(/\d/, 'Password must include at least one number'),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(128),
});

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  phone: z.string().trim().regex(phoneRegex, 'Please enter a valid contact number'),
  address: z.string().trim().min(8, 'Please enter a complete delivery address').max(400),
});

const cartAddSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(25).default(1),
});

const cartUpdateSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(25),
});

const orderCreateSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name is required').max(100),
  customerEmail: z.string().trim().toLowerCase().email('Valid email address is required').max(150),
  customerPhone: z.string().trim().regex(phoneRegex, 'Valid contact number is required'),
  deliveryAddress: z.string().trim().min(8, 'Complete delivery address is required').max(400),
  city: z.string().trim().min(2, 'City is required').max(80).default('Mumbai'),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit Indian pincode'),
  notes: z.string().trim().max(300).optional().default(''),
  paymentMethod: z.enum(['COD']).default('COD'),
});

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(100),
  email: z.string().trim().toLowerCase().email('Please enter a valid email').max(150),
  phone: z.string().trim().max(20).optional().default(''),
  subject: z.string().trim().min(3, 'Please enter a subject').max(150),
  message: z.string().trim().min(10, 'Message should be at least 10 characters').max(2000),
});

const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(150),
});

const cookiePrefSchema = z.object({
  essential: z.literal(true).default(true),
  analytics: z.boolean().default(false),
  marketing: z.boolean().default(false),
  functional: z.boolean().default(true),
});

const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(500).optional().default(''),
  imageUrl: z.string().trim().max(300).optional().default(''),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(140).optional(),
  categoryId: z.coerce.number().int().positive(),
  shortDescription: z.string().trim().max(260).optional().default(''),
  description: z.string().trim().min(10).max(3000),
  price: z.coerce.number().positive().max(100000),
  comparePrice: z.union([z.coerce.number().positive().max(100000), z.literal(''), z.null()]).optional(),
  imageUrl: z.string().trim().min(1, 'Product image URL is required').max(300),
  imageAlt: z.string().trim().max(200).optional().default(''),
  volume: z.string().trim().max(60).optional().default('350 ml'),
  ingredients: z.string().trim().max(500).optional().default(''),
  isAvailable: z.coerce.boolean().default(true),
  isFeatured: z.coerce.boolean().default(false),
  isBestseller: z.coerce.boolean().default(false),
  metaTitle: z.string().trim().max(160).optional().default(''),
  metaDescription: z.string().trim().max(320).optional().default(''),
});

const blogSchema = z.object({
  title: z.string().trim().min(5).max(160),
  slug: z.string().trim().max(180).optional(),
  excerpt: z.string().trim().min(15).max(400),
  content: z.string().trim().min(50).max(30000),
  featuredImage: z.string().trim().min(1).max(300),
  imageAlt: z.string().trim().max(220).optional().default(''),
  author: z.string().trim().min(2).max(80).default('The Blend Bar Editorial'),
  category: z.string().trim().min(2).max(60).default('Guides'),
  keywords: z.string().trim().max(300).optional().default(''),
  metaTitle: z.string().trim().max(160).optional().default(''),
  metaDescription: z.string().trim().max(320).optional().default(''),
  readingTime: z.string().trim().max(40).optional().default('5 min read'),
  isPublished: z.coerce.boolean().default(true),
});

const orderStatusSchema = z.object({
  status: z.enum(['Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled']),
});

function formatZodErrors(err) {
  const fieldErrors = {};
  if (err && err.issues) {
    for (const issue of err.issues) {
      const key = issue.path.join('.') || 'form';
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
  }
  const firstMessage = err?.issues?.[0]?.message || 'Invalid input data.';
  return { message: firstMessage, fieldErrors };
}

module.exports = {
  registerSchema,
  loginSchema,
  profileUpdateSchema,
  cartAddSchema,
  cartUpdateSchema,
  orderCreateSchema,
  contactSchema,
  newsletterSchema,
  cookiePrefSchema,
  categorySchema,
  productSchema,
  blogSchema,
  orderStatusSchema,
  formatZodErrors,
};
