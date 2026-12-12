import client from "./client";

export const fetchUsername = async () => {
  const res = await client.get(`/getusername`);
  return res.data;
};
