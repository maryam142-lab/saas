import { z } from "zod";

const objectIdLike = /^[a-f0-9]{24}$/i;

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  businessName: z.string().trim().min(2).max(120),
  category: z.enum(["retail", "food", "tech", "health", "education", "other"]),
  subscriptionPlan: z
    .enum(["free", "pro", "enterprise", "basic"])
    .transform((value) => (value === "basic" ? "free" : value))
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
});

export const createInviteSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum(["manager", "staff"]),
});

export const acceptInviteSchema = z.object({
  token: z.string().min(32).max(256),
  name: z.string().trim().min(2).max(100),
  password: z.string().min(8).max(128),
});

export const revokeTokenSchema = z
  .object({
    token: z.string().optional(),
    userId: z.string().regex(objectIdLike).optional(),
  })
  .optional();

export const updateMeSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
});
