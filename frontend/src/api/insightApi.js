import client from "./client";

export const fetchInsights = async (planId) => {
  const res = await client.get(`/getinsights/${planId}`);
  return res.data;
};
