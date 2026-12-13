import client, { SLOW } from "./client";

// One request per plan at a time, so a double render does not ask for the analysis twice.
const pending = new Map();

export const fetchInsights = (planId) => {
  if (!pending.has(planId)) {
    const request = client
      .get(`/insights/${planId}`, SLOW)
      .then((res) => res.data)
      .finally(() => pending.delete(planId));
    pending.set(planId, request);
  }
  return pending.get(planId);
};
