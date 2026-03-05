import api, { unwrapEnvelope } from "./api";

export const getSales = async (params = {}) => {
  const { data } = await api.get("/sales", { params });
  const envelope = unwrapEnvelope(data);
  return { data: envelope.data || [], meta: envelope.meta };
};

export const createSale = async (payload) => {
  const normalizedPayload = {
    ...payload,
    ...(payload.customerName ? { customerName: String(payload.customerName).trim() } : {}),
    ...(payload.customerEmail ? { customerEmail: String(payload.customerEmail).trim() } : {}),
  };
  const { data } = await api.post("/sales", normalizedPayload);
  return unwrapEnvelope(data).data;
};

export const exportSalesCsv = async (params = {}) => {
  const response = await api.get("/sales/export/csv", { responseType: "blob", params });
  return response.data;
};

export const downloadSaleInvoice = async (saleId) => {
  const response = await api.get(`/sales/${saleId}/invoice`, { responseType: "blob" });
  return response.data;
};

export const emailSaleInvoice = async (saleId, payload = {}) => {
  const normalizedSaleId = String(saleId || "").trim();
  const isObjectId = /^[a-f0-9]{24}$/i.test(normalizedSaleId);
  const body = {
    ...(isObjectId ? { saleId: normalizedSaleId } : {}),
    ...(payload.customerEmail ? { customerEmail: String(payload.customerEmail).trim() } : {}),
    ...(payload.customerName ? { customerName: String(payload.customerName).trim() } : {}),
    ...(payload.email ? { email: String(payload.email).trim() } : {}),
    ...(payload.message ? { message: String(payload.message).trim() } : {}),
  };

  const { data } = await api.post(`/sales/${normalizedSaleId}/invoice/email`, body);
  return unwrapEnvelope(data).data;
};
