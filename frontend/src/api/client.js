import axios from "axios";

// Sign-in is an httpOnly cookie, which the browser sends by itself.
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
});

// Earlier versions kept the token here.
localStorage.removeItem("token");

export default client;
