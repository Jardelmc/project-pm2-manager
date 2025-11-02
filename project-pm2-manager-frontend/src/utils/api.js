import axios from "axios";

// Get the base URL from environment variables
// In Vite, this is import.meta.env.VITE_API_BASE_URL
// In Create React App, this is process.env.REACT_APP_API_BASE_URL
// For this project, let's assume a default for development
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:9797/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add a request interceptor to include the token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor to handle 401 Unauthorized
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token is invalid or expired
      localStorage.removeItem("token");
      // Reload the page to trigger auth state check
      // This will redirect to login via ProtectedRoute
      window.location.href = "/auth/signin";
    }
    return Promise.reject(error);
  }
);

export default api;
