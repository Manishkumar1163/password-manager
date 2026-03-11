import axios from "axios";

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

/* -----------------------------
   Attach JWT token automatically
----------------------------- */

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

/* -----------------------------
   Handle API errors globally
----------------------------- */

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API Error:", error.response || error);

    // If token expired or unauthorized
    if (error.response?.status === 401) {
      console.warn("Unauthorized request - token may be invalid");
    }

    return Promise.reject(error);
  }
);

/* =============================
   AUTH APIs
============================= */

export const authAPI = {
  register: async (email, masterPasswordHash, salt) => {
    const response = await api.post("/auth/register", {
      email,
      masterPasswordHash,
      salt,
    });

    return response.data;
  },

  login: async (email, masterPasswordHash) => {
    const response = await api.post("/auth/login", {
      email,
      masterPasswordHash,
    });

    return response.data;
  },

  verify: async () => {
    const response = await api.post("/auth/verify");
    return response.data;
  },
};

/* =============================
   VAULT APIs
============================= */

export const vaultAPI = {
  get: async () => {
    const response = await api.get("/vault");
    return response.data;
  },

  save: async (encryptedData) => {
    const response = await api.post("/vault", {
      encryptedData,
    });

    return response.data;
  },

  getHistory: async (limit = 50) => {
    const response = await api.get(`/vault/history?limit=${limit}`);
    return response.data;
  },
};

export default api;