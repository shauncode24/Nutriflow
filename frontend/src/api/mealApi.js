import client from "./client";

export const addMeal = async ({ calories, proteins, carbs, fats, selectedPlanId, planName }) => {
  const res = await client.post(
    `/addMeal`,
    { calories, proteins, carbs, fats, selectedPlanId, planName }
  );
  return res.data;
};

export const fetchPlans = async () => {
  const res = await client.get(`/plans`);
  return res.data;
};

export const fetchPlan = async (planId) => {
  const res = await client.get(`/getplan/${planId}`);
  return res.data;
};

export const deletePlan = async (index) => {
  await client.delete(`/deleteplan`, {
    data: { index },
  });
};
