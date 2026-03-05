import mongoose from "mongoose";

const saleItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    sku: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitPriceCents: {
      type: Number,
      required: true,
      min: 0,
    },
    lineTotalCents: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const saleSchema = new mongoose.Schema(
  {
    products: {
      type: [saleItemSchema],
      required: true,
      validate: [(items) => items.length > 0, "Sale must include at least one product"],
    },
    totalAmountCents: {
      type: Number,
      required: true,
      min: 0,
    },
    customerName: {
      type: String,
      trim: true,
      default: null,
    },
    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
      index: true,
    },
    date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  { timestamps: true }
);

saleSchema.index({ tenantId: 1, date: -1 });
saleSchema.index({ tenantId: 1, createdAt: -1 });

const Sale = mongoose.model("Sale", saleSchema);

export default Sale;
