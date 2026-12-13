import client from "./client";

export const fetchCustomFoods = async () => (await client.get("/foods/custom")).data;
export const createCustomFood = async (food) => (await client.post("/foods/custom", food)).data;
export const updateCustomFood = async (id, food) => (await client.put(`/foods/custom/${id}`, food)).data;
export const deleteCustomFood = async (id) => (await client.delete(`/foods/custom/${id}`)).data;
