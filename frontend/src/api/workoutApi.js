import client from "./client";

export const fetchExercises = async (muscle) => {
  const res = await client.get(`/getexercise?muscle=${muscle}`);
  return res.data;
};

export const fetchWorkouts = async () => {
  const res = await client.get(`/getworkouts`);
  return res.data;
};

export const fetchWorkoutSession = async (sessionId, day = "", date = "") => {
  const res = await client.get(
    `/getworkoutsession/${sessionId}?day=${day}&date=${date}`
  );
  return res.data;
};

export const saveWorkout = async (payload) => {
  const res = await client.post("/addworkout", payload);
  return res.data;
};

export const updateWorkout = async (sessionId, payload) => {
  const res = await client.put(
    `/updateworkout/${sessionId}`,
    payload
  );
  return res.data;
};

export const deleteWorkout = async (sessionId) => {
  const res = await client.delete(`/deletesession/${sessionId}`);
  return res.data;
};

export const saveWorkoutLogs = async (payload) => {
  const res = await client.post(`/saveworkoutlogs`, payload);
  return res.data;
};
