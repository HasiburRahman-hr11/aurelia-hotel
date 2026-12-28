import { z } from "zod";

export const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format");

export const availabilityQuerySchema = z.object({
  checkIn: dateStringSchema,
  checkOut: dateStringSchema,
  adults: z.coerce.number().int().min(1).max(12).default(2),
  children: z.coerce.number().int().min(0).max(8).default(0),
  roomsCount: z.coerce.number().int().min(1).max(5).default(1),
  roomId: z.string().optional(),
});

export const guestInfoSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Please enter a valid email address").max(160),
  phone: z
    .string()
    .trim()
    .min(6, "Please enter a valid phone number")
    .max(40),
  country: z.string().trim().min(2, "Country is required").max(80),
  special_requests: z.string().trim().max(1000).optional().default(""),
});

export const createBookingSchema = z.object({
  room_id: z.string().min(1, "Please select a room"),
  check_in: dateStringSchema,
  check_out: dateStringSchema,
  adults: z.coerce.number().int().min(1, "At least 1 adult is required").max(12),
  children: z.coerce.number().int().min(0).max(8).default(0),
  rooms_count: z.coerce.number().int().min(1).max(5).default(1),
  service_ids: z.array(z.string()).default([]),
  payment_method: z.enum(["stripe", "pay_at_hotel"]),
  guest: guestInfoSchema,
});

export const signupSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().max(40).optional().default(""),
  country: z.string().trim().max(80).optional().default(""),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(120),
  phone: z.string().trim().max(40).default(""),
  country: z.string().trim().max(80).default(""),
});

export const roomMutationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens"),
  category: z.enum(["deluxe", "premium", "executive", "presidential"]),
  short_description: z.string().trim().min(10).max(260),
  description: z.string().trim().min(20).max(3000),
  price_per_night: z.coerce.number().positive().max(100000),
  max_adults: z.coerce.number().int().min(1).max(12),
  max_children: z.coerce.number().int().min(0).max(10),
  total_inventory: z.coerce.number().int().min(0).max(100),
  size_sqm: z.coerce.number().int().min(15).max(2000),
  bed_type: z.string().trim().min(2).max(100),
  view_type: z.string().trim().min(2).max(100),
  floor_range: z.string().trim().min(1).max(60).default("Floors 10 – 20"),
  highlights: z.array(z.string().trim().min(1)).default([]),
  is_active: z.boolean().default(true),
  image_url: z.string().url().optional().or(z.literal("")),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum([
    "pending_payment",
    "confirmed",
    "checked_in",
    "checked_out",
    "cancellation_requested",
    "cancelled",
  ]),
  payment_status: z
    .enum(["unpaid", "pending", "paid", "failed", "refunded"])
    .optional(),
  cancellation_reason: z.string().trim().max(500).optional(),
});

export const cancelRequestSchema = z.object({
  reason: z.string().trim().max(500).optional().default("Guest requested cancellation"),
});
