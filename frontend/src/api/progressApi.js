import client from "./client";

export const fetchProgress = async (to, days) => (await client.get("/progress", { params: { to, days } })).data;
export const logWeight = async (date, weightKg) => (await client.post("/weights", { date, weightKg })).data;
export const deleteWeight = async (id) => (await client.delete(`/weights/${id}`)).data;
