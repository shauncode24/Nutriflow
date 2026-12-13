import client from "./client";

export const fetchDay = async (date) => (await client.get("/diary", { params: { date } })).data;
export const addToDiary = async (date, items) => (await client.post("/diary", { date, items })).data;
export const updateEntry = async (id, entry) => (await client.put(`/diary/${id}`, entry)).data;
export const deleteEntry = async (id) => (await client.delete(`/diary/${id}`)).data;
export const copyPlan = async (date, planId) => (await client.post("/diary/from-plan", { date, planId })).data;
export const addSavedMealToDiary = async (date, savedMealId, mealType) =>
  (await client.post("/diary/from-saved-meal", { date, savedMealId, mealType })).data;
