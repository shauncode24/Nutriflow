import axios from "axios";

// Sign-in is an httpOnly cookie, which the browser sends by itself.
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
  timeout: 20000,
});

// Earlier versions kept the token here.
localStorage.removeItem("token");

// A session that has expired part-way through sends the person back to sign in.
let onSessionExpired = () => {};
export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler;
};

client.interceptors.response.use(undefined, (error) => {
  const url = error.config?.url ?? "";
  if (error.response?.status === 401 && url !== "/login") onSessionExpired();
  return Promise.reject(error);
});

// For the two requests that wait on an outside service.
export const SLOW = { timeout: 90000 };

export default client;
