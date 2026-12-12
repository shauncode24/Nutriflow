import axios from "axios";
import { env } from "../config/env.js";

export const fetchExercisesByMuscle = async (muscle) => {
  const response = await axios.get(
    `https://exercisedb.p.rapidapi.com/exercises/bodyPart/${encodeURIComponent(muscle)}?limit=10`,
    {
      headers: {
        "X-RapidAPI-Key": env.rapidApiKey,
        "X-RapidAPI-Host": "exercisedb.p.rapidapi.com",
      },
    }
  );
  return response.data;
};