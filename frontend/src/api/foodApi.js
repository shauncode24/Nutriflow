import client from "./client";

export const addFood = async ({ food, time, index, quantity, unit, qtychange }) => {
  const res = await client.post(
    `/addfood`,
    { food, time, index, quantity, unit, qtychange }
  );
  return res.data;
};

export const getFood = async () => {
  const res = await client.get(`/getfood`);
  return res.data;
};

export const deleteFood = async ({ food, meal, id, index }) => {
  await client.delete(`/deletefood`, {
    data: { food, meal, id, ...(index !== undefined ? { index } : {}) },
  });
};

export const clearFoods = async () => {
  await client.post(
    `/clearfoods`,
    {}
  );
};
