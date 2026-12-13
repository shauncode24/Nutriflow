import client from "./client";

export const fetchSavedMeals = async () => (await client.get("/saved-meals")).data;
export const createSavedMeal = async (meal) => (await client.post("/saved-meals", meal)).data;
export const updateSavedMeal = async (id, meal) => (await client.put(`/saved-meals/${id}`, meal)).data;
export const deleteSavedMeal = async (id) => (await client.delete(`/saved-meals/${id}`)).data;
