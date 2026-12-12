import { z } from "zod";

// Largest value of a Postgres integer column.
const MAX_ID = 2147483647;
const id = z.coerce.number().int().positive().max(MAX_ID);
// Unsaved food items use Date.now() as their ID, which is larger than a Postgres integer.
const itemId = z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER);

const text = (max) => z.string().trim().min(1).max(max);
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const day = z.enum(DAYS);
const date = z.iso.date();
const mealType = z.enum(["Breakfast", "Lunch", "Dinner", "Snack"]);

// ExerciseDB body parts the workout planner asks for.
const BODY_PARTS = [
  "upper arms",
  "lower arms",
  "waist",
  "chest",
  "back",
  "shoulders",
  "upper legs",
  "lower legs",
  "cardio",
  "neck",
];

export const credentials = {
  // Sign-in must keep working for accounts made before the current rules.
  login: z.object({
    username: z.string("Enter a username.").min(1, "Enter a username.").max(50, "Username is too long."),
    pass: z.string("Enter a password.").min(1, "Enter a password.").max(1000, "Password is too long."),
  }),
  register: z.object({
    username: z
      .string("Enter a username.")
      .min(1, "Enter a username.")
      .max(50, "Username must be 50 characters or fewer.")
      .refine((value) => value === value.trim(), "Username cannot start or end with a space."),
    pass: z
      .string("Enter a password.")
      .min(8, "Password must be at least 8 characters.")
      // bcrypt ignores anything past 72 bytes.
      .refine((value) => Buffer.byteLength(value) <= 72, "Password is too long."),
  }),
};

export const addFood = z.object({
  food: text(200),
  time: mealType,
  index: id.nullish(),
  quantity: z.coerce.number().positive().max(100000),
  unit: text(50),
  qtychange: itemId.nullish(),
});
export const deleteFood = z.object({ id: itemId, index: id.nullish() });

export const savePlan = z.object({ planName: text(200), selectedPlanId: id.nullish() });
export const deletePlan = z.object({ index: id });
export const planParams = z.object({ planId: id });

export const exerciseQuery = z.object({ muscle: z.enum(BODY_PARTS) });

const optionalText = (max) => z.string().max(max).nullish();
const exercise = z.object({
  exerciseId: id.nullish(),
  id: z.union([z.string().max(100), z.number()]).nullish(),
  name: text(100),
  description: optionalText(5000),
  part: optionalText(255),
  bodyPart: optionalText(255),
  target: optionalText(255),
  instructions: z.array(z.string().max(2000)).max(50).nullish(),
  // An emptied input arrives as "" or null and is saved as 0.
  reps: z
    .array(z.union([z.literal(""), z.null(), z.number().int().min(0).max(10000)]))
    .max(50)
    .nullish(),
});

export const workout = z.object({
  workoutName: text(100),
  selectedDays: z.array(day).max(7).default([]),
  selectedMuscles: z.partialRecord(day, z.array(text(50)).max(20)).default({}),
  workoutList: z.partialRecord(day, z.array(exercise).max(50)).default({}),
});

export const sessionParams = z.object({ session_id: id });
export const sessionQuery = z.object({
  day: z.union([day, z.literal("")]).optional(),
  date: z.union([date, z.literal("")]).optional(),
});

const numberKey = z.string().regex(/^[1-9]\d{0,8}$/);
const emptyOr = (schema) => z.union([z.literal(""), z.null(), schema]).optional();
const loggedSet = z.object({
  weight: emptyOr(z.coerce.number().min(0).max(9999.99)),
  reps: emptyOr(z.coerce.number().int().min(0).max(10000)),
});

export const workoutLogs = z.object({
  session_id: id,
  date: date.optional(),
  dayName: day,
  // muscle -> exercise ID -> set number
  logs: z.record(text(50), z.record(numberKey, z.record(numberKey, loggedSet))).default({}),
});
