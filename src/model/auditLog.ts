import mongoose from "mongoose";

const adminAuditLogSchema = new mongoose.Schema(
  {
    adminClerkId: { type: String, required: true, index: true },
    adminEmail: { type: String, required: true },
    action: { type: String, required: true, index: true },
    targetType: { type: String, required: true },
    targetId: { type: String, default: "" },
    details: { type: String, default: "" },
  },
  { timestamps: true }
);

const AdminAuditLog =
  mongoose.models.adminAuditLog ||
  mongoose.model("adminAuditLog", adminAuditLogSchema);

export default AdminAuditLog;
