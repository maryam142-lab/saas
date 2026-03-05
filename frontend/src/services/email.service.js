import api, { unwrapEnvelope } from "./api";

export const sendTestEmail = async (to) => {
  const { data } = await api.get("/test-email", { params: { to } });
  return unwrapEnvelope(data).data;
};
