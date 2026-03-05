import api, { unwrapEnvelope } from "./api";

export const getCustomers = async () => {
  const { data } = await api.get("/customers");
  return unwrapEnvelope(data).data || [];
};
