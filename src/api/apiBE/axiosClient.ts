import axios from "axios";

export const axiosClient = axios.create({
  // baseURL: process.env.REACT_APP_API_URL || "https://alta-api:5094/api"
  baseURL: "https://localhost:7058/api",
  headers: {
    "Content-Type": "application/json",
  },
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      !String(error.config?.url ?? "")
        .toLowerCase()
        .includes("/auth/login")
    ) {
      localStorage.removeItem("accessToken");
      if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }
    return Promise.reject(error);
  },
);
