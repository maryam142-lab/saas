import axios from "axios";

const resolveBaseUrl = () => {
  const envBase = import.meta.env.VITE_API_URL;
  if (envBase) {
    return envBase;
  }

  return "http://localhost:5000/api/v1";
};

const api = axios.create({
  baseURL: resolveBaseUrl(),
  withCredentials: true,
});

let csrfToken = null;
let csrfTokenPromise = null;
let refreshPromise = null;

export const resetCsrfToken = () => {
  csrfToken = null;
  csrfTokenPromise = null;
  delete api.defaults.headers.common["X-CSRF-Token"];
};

export const unwrapEnvelope = (payload) => {
  if (payload && typeof payload === "object" && "error" in payload && "data" in payload) {
    return payload;
  }

  return {
    data: payload,
    meta: null,
    error: null,
  };
};

export const ensureCsrfToken = async () => {
  if (csrfToken) return csrfToken;

  if (!csrfTokenPromise) {
    csrfTokenPromise = api
      .get("/csrf-token")
      .then((response) => {
        const envelope = unwrapEnvelope(response.data);
        csrfToken = envelope.data?.csrfToken;
        if (csrfToken) {
          api.defaults.headers.common["X-CSRF-Token"] = csrfToken;
        }
        return csrfToken;
      })
      .finally(() => {
        csrfTokenPromise = null;
      });
  }

  return csrfTokenPromise;
};

api.interceptors.request.use(async (config) => {
  const method = (config.method || "get").toLowerCase();
  const requiresCsrf = ["post", "put", "patch", "delete"].includes(method);

  if (requiresCsrf) {
    const token = await ensureCsrfToken();
    if (token) {
      config.headers["X-CSRF-Token"] = token;
    }
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config || {};
    const status = error?.response?.status;
    const requestUrl = String(originalRequest?.url || "");
    const isAuthRoute =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register") ||
      requestUrl.includes("/auth/refresh") ||
      requestUrl.includes("/auth/logout");

    if (status === 401 && !originalRequest._retry && !isAuthRoute) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = ensureCsrfToken()
            .then(() => api.post("/auth/refresh"))
            .finally(() => {
              refreshPromise = null;
            });
        }

        await refreshPromise;
        return api(originalRequest);
      } catch {
        localStorage.removeItem("stock_saas_auth");
      }
    } else if (status === 401 && isAuthRoute) {
      localStorage.removeItem("stock_saas_auth");
    }

    const serverMessage =
      error?.response?.data?.error?.message || error?.response?.data?.message || "";
    const message = String(serverMessage).toLowerCase();
    if (error?.response?.status === 403 && message.includes("csrf")) {
      resetCsrfToken();
    }

    return Promise.reject(error);
  }
);

export default api;
