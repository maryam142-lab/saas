import { z } from "zod";

export const updateSubscriptionSchema = z.object({
  subscriptionPlan: z.enum(["free", "pro", "enterprise"]),
  subscriptionStatus: z.enum(["active", "grace", "suspended"]).optional(),
  planExpiry: z.coerce.date().optional().nullable(),
});

export const updateTenantProfileSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  category: z.enum(["retail", "food", "tech", "health", "education", "other"]),
});
