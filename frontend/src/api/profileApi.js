import client from "./client";

export const fetchProfile = async () => (await client.get("/profile")).data;
export const saveProfile = async (profile) => (await client.put("/profile", profile)).data;
