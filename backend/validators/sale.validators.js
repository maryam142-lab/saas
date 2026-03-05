import { z } from "zod";

const objectIdLike = /^[a-f0-9]{24}$/i;

const saleItemSchema = z.object({
  product: z.string().regex(objectIdLike).optional(),
  productId: z.string().regex(objectIdLike).optional(),
  quantity: z.number().int().min(1),
});

export const createSaleSchema = z.object({
  products: z.array(saleItemSchema).min(1),
  date: z.coerce.date().optional(),
  customerName: z.preprocess((value) => {
    if (typeof value !== "string") return value;
    const trimmed = value.trim();
    return trimmed === "" ? undefined : trimmed;
  }, z.string().max(120).optional()),
  customerEmail: z.preprocess((value) => {
    if (typeof value !== "string") return value;
    const trimmed = value.trim();
    return trimmed === "" ? undefined : trimmed;
  }, z.string().email().optional()),
});

export const emailInvoiceSchema = z.preprocess(
  (payload) => (payload == null ? {} : payload),
  z.object({
    customerEmail: z.preprocess((value) => {
      if (typeof value !== "string") return value;
      const trimmed = value.trim();
      return trimmed === "" ? undefined : trimmed;
    }, z.string().email().optional()),
    email: z.preprocess((value) => {
      if (typeof value !== "string") return value;
      const trimmed = value.trim();
      return trimmed === "" ? undefined : trimmed;
    }, z.string().email().optional()),
    saleId: z.preprocess((value) => {
      if (typeof value !== "string") return value;
      const trimmed = value.trim();
      return trimmed === "" ? undefined : trimmed;
    }, z.string().regex(objectIdLike).optional()),
    message: z.preprocess((value) => {
      if (typeof value !== "string") return value;
      const trimmed = value.trim();
      return trimmed === "" ? undefined : trimmed;
    }, z.string().max(1000).optional()),
    customerName: z.preprocess((value) => {
      if (typeof value !== "string") return value;
      const trimmed = value.trim();
      return trimmed === "" ? undefined : trimmed;
    }, z.string().max(120).optional()),
  }).superRefine((value, ctx) => {
    if (value.customerEmail && value.email && value.customerEmail !== value.email) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customerEmail"],
        message: "customerEmail and email must match when both are provided",
      });
    }
  })
);
