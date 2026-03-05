import AuditLog from "../models/AuditLog.js";

const extractRequestMeta = (req) => {
  if (!req) {
    return { ip: null, userAgent: null };
  }

  return {
    ip: req.ip || req.headers?.["x-forwarded-for"] || null,
    userAgent: req.get?.("user-agent") || req.headers?.["user-agent"] || null,
  };
};

export const writeAuditLog = async ({
  tenantId,
  userId,
  action,
  targetId = null,
  details = {},
  session = null,
  req = null,
  ip = null,
  userAgent = null,
}) => {
  const requestMeta = extractRequestMeta(req);

  const payload = {
    tenantId,
    userId,
    action,
    targetId,
    details,
    ip: ip || requestMeta.ip,
    userAgent: userAgent || requestMeta.userAgent,
    date: new Date(),
  };

  if (session) {
    await AuditLog.create([payload], { session });
    return;
  }

  await AuditLog.create(payload);
};

