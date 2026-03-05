import api, { unwrapEnvelope } from "./api";

export const getTenantProfile = async () => {
  const { data } = await api.get("/tenants/me");
  return unwrapEnvelope(data).data;
};

export const updateTenantSubscription = async (payload) => {
  const { data } = await api.put("/tenants/me/subscription", payload);
  return unwrapEnvelope(data).data;
};

export const updateTenantProfile = async (payload) => {
  const { data } = await api.put("/tenants/me", payload);
  return unwrapEnvelope(data).data;
};
