import client from "./client";

export const fetchExercises = async (muscle) => (await client.get("/getexercise", { params: { muscle } })).data;

export const fetchWorkouts = async () => (await client.get("/getworkouts")).data;

export const fetchWorkoutSession = async (sessionId, day = "", date = "") =>
  (await client.get(`/getworkoutsession/${sessionId}`, { params: { day, date } })).data;

export const saveWorkout = async (payload) => (await client.post("/addworkout", payload)).data;

export const updateWorkout = async (sessionId, payload) =>
  (await client.put(`/updateworkout/${sessionId}`, payload)).data;

export const deleteWorkout = async (sessionId) => (await client.delete(`/deletesession/${sessionId}`)).data;

export const saveWorkoutLogs = async (payload) => (await client.post("/saveworkoutlogs", payload)).data;
