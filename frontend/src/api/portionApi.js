import client from "./client";

export const fetchPortions = async () => (await client.get("/portions")).data;
export const savePortions = async (portions) => (await client.put("/portions", portions)).data;
