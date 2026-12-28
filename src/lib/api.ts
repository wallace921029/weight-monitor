import axios from "axios";
import { getLanguage } from "@/lib/i18n";

export const api = axios.create({
  baseURL: "/api",
});

// Error messages of the server follow the language of the app
api.interceptors.request.use((config) => {
  config.headers["Accept-Language"] = getLanguage();
  return config;
});
