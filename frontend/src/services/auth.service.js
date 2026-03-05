import api, { ensureCsrfToken, resetCsrfToken, unwrapEnvelope } from "./api";

export const login = async (payload) => {
  await ensureCsrfToken();
  const { data } = await api.post("/auth/login", payload);
  return unwrapEnvelope(data);
};

export const register = async (payload) => {
  await ensureCsrfToken();
  const { data } = await api.post("/auth/register", payload);
  return unwrapEnvelope(data);
};

export const me = async () => {
  try {
    const { data } = await api.get("/auth/me");
    return unwrapEnvelope(data);
  } catch (error) {
    if (error?.response?.status !== 401) {
      throw error;
    }

    await refresh();
    const { data } = await api.get("/auth/me");
    return unwrapEnvelope(data);
  }
};

export const updateMe = async (payload) => {
  await ensureCsrfToken();
  const { data } = await api.put("/auth/me", payload);
  return unwrapEnvelope(data);
};

export const changePassword = async (payload) => {
  await ensureCsrfToken();
  const { data } = await api.put("/auth/me/password", payload);
  return unwrapEnvelope(data);
};

export const logout = async () => {
  await ensureCsrfToken();
  const { data } = await api.post("/auth/logout");
  resetCsrfToken();
  return unwrapEnvelope(data);
};

export const refresh = async () => {
  await ensureCsrfToken();
  const { data } = await api.post("/auth/refresh");
  return unwrapEnvelope(data);
};

export const createInvite = async (payload) => {
  await ensureCsrfToken();
  const { data } = await api.post("/auth/invites", payload);
  return unwrapEnvelope(data);
};

export const acceptInvite = async (payload) => {
  await ensureCsrfToken();
  const { data } = await api.post("/auth/invites/accept", payload);
  return unwrapEnvelope(data);
};
