import client from "./client";

export const fetchPlans = async () => (await client.get("/plans")).data;

export const fetchPlan = async (planId) => (await client.get(`/plans/${planId}`)).data;

export const createPlan = async (plan) => (await client.post("/plans", plan)).data;

export const updatePlan = async (planId, plan) => (await client.put(`/plans/${planId}`, plan)).data;

export const deletePlan = async (planId) => {
  await client.delete(`/plans/${planId}`);
};
