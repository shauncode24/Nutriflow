import client from "./client";

export const loginUser = async (username, pass) => {
  const res = await client.post(`/login`, { username, pass });
  return res.data;
};

export const registerUser = async (username, pass) => {
  const res = await client.post(`/register`, { username, pass });
  return res.data;
};

export const logoutUser = async () => {
  await client.post(`/auth/logout`);
};
