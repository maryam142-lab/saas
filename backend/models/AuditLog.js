import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    action: { type: String, required: true, index: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, default: null },
    details: { type: Object, default: {} },
    ip: { type: String, default: null },
    userAgent: { type: String, default: null },
    date: { type: Date, default: Date.now, index: true },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

auditLogSchema.index({ tenantId: 1, date: -1 });

const AuditLog = mongoose.model("AuditLog", auditLogSchema);

export default AuditLog;
