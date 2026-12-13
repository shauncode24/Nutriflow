import client from "./client";

export const fetchSuggestions = async (date, nutrient) =>
  (
    await client.get("/suggestions", {
      params: { date, nutrient: nutrient || undefined },
    })
  ).data;
