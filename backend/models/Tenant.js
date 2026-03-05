import mongoose from "mongoose";

const tenantSchema = new mongoose.Schema(
  {
    businessName: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      enum: ["retail", "food", "tech", "health", "education", "other"],
    },
    subscriptionPlan: {
      type: String,
      required: true,
      trim: true,
      enum: ["free", "pro", "enterprise", "basic"],
      default: "free",
    },
    subscriptionStatus: {
      type: String,
      required: true,
      enum: ["active", "grace", "suspended"],
      default: "active",
    },
    planExpiry: {
      type: Date,
      default: null,
    },
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

const Tenant = mongoose.model("Tenant", tenantSchema);

export default Tenant;
