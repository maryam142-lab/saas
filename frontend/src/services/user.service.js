import api, { unwrapEnvelope } from "./api";
import { createInvite } from "./auth.service";

export const listUsers = async () => {
  const { data } = await api.get("/users");
  return unwrapEnvelope(data).data || [];
};

export const updateUserRole = async (id, role) => {
  const { data } = await api.put(`/users/${id}/role`, { role });
  return unwrapEnvelope(data).data;
};

export const deleteUser = async (id) => {
  const { data } = await api.delete(`/users/${id}`);
  return unwrapEnvelope(data).data;
};

export const inviteUser = async (payload) => {
  return createInvite(payload);
};

