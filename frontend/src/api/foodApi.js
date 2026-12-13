import client, { SLOW } from "./client";

export const searchFoods = async (q, signal) => (await client.get("/foods/search", { params: { q }, signal })).data;

export const resolveFood = async (text) => (await client.post("/foods/resolve", { text }, SLOW)).data;

export const reportFood = async (foodId) => (await client.post(`/foods/${foodId}/report`)).data;
