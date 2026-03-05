import api, { unwrapEnvelope } from "./api";

export const getActivityLogs = async (params = {}) => {
  const { data } = await api.get("/activity-logs", { params });
  const envelope = unwrapEnvelope(data);
  return { data: envelope.data || [], meta: envelope.meta };
};
