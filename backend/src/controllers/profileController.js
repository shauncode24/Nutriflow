import { getProfile, saveProfile } from "../services/profileService.js";

export const read = async (req, res) => res.json(await getProfile(req.userId));
export const save = async (req, res) => res.json(await saveProfile(req.userId, req.valid.body));
