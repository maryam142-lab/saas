import { z } from "zod";

export const productPayloadSchema = z.object({
  name: z.string().trim().min(1).max(120),
  sku: z.string().trim().min(1).max(80),
  category: z.string().trim().min(1).max(80),
  priceCents: z.coerce.number().int().min(0).optional(),
  price: z.coerce.number().min(0).optional(),
  quantity: z.coerce.number().int().min(0),
  lowStockThreshold: z.coerce.number().int().min(0),
});
