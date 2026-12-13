import { getProgress, logWeight, deleteWeight } from "../services/progressService.js";

export const read = async (req, res) => {
  const { to, days } = req.valid.query;
  res.json(await getProgress(req.userId, to, days));
};

export const addWeight = async (req, res) => {
  const { date, weightKg } = req.valid.body;
  await logWeight(req.userId, date, weightKg);
  res.status(201).json({ message: "Weight saved" });
};

export const removeWeight = async (req, res) => {
  if (!(await deleteWeight(req.userId, req.valid.params.weightId))) {
    return res.status(404).json({ error: "Weight not found" });
  }
  res.json({ message: "Weight deleted" });
};
