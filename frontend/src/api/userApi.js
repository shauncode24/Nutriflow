import client from "./client";

export const fetchUsername = async () => {
  const res = await client.get(`/auth/me`);
  return res.data;
};
