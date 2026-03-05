import api, { unwrapEnvelope } from "./api";

export const getDashboardAnalytics = async () => {
  const { data } = await api.get("/dashboard/analytics");
  return unwrapEnvelope(data).data;
};
