import api, { unwrapEnvelope } from "./api";

export const getProducts = async (params = {}) => {
  const { data } = await api.get("/products", { params });
  const envelope = unwrapEnvelope(data);
  return { data: envelope.data || [], meta: envelope.meta };
};

export const getProductById = async (id) => {
  const { data } = await api.get(`/products/${id}`);
  return unwrapEnvelope(data).data;
};

export const createProduct = async (payload) => {
  const { data } = await api.post("/products", payload);
  return unwrapEnvelope(data).data;
};

export const updateProduct = async (id, payload) => {
  const { data } = await api.put(`/products/${id}`, payload);
  return unwrapEnvelope(data).data;
};

export const deleteProduct = async (id) => {
  const { data } = await api.delete(`/products/${id}`);
  return unwrapEnvelope(data).data;
};

export const exportProductsCsv = async (params = {}) => {
  const response = await api.get("/products/export/csv", { responseType: "blob", params });
  return response.data;
};
