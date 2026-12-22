import { z } from "zod";

// Largest value of a Postgres integer column.
const MAX_ID = 2147483647;
export const id = z.coerce.number().int().positive().max(MAX_ID);
export const text = (max) => z.string().trim().min(1).max(max);
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const day = z.enum(DAYS);
// The format allows years the database refuses, such as 0000.
export const date = z.iso.date().refine((value) => value >= "1900-01-01", "Enter a date after 1900.");
export const mealType = z.enum(["Breakfast", "Lunch", "Dinner", "Snack"]);

// Body parts the workout planner asks for.
const BODY_PARTS = [
  "upper arms",
  "lower arms",
  "waist",
  "chest",
  "back",
  "shoulders",
  "legs",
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

export const passwordChange = z.object({ pass: credentials.login.shape.pass, newPass: credentials.register.shape.pass });
export const accountDelete = z.object({ pass: credentials.login.shape.pass });

export const foodSearch = z.object({ q: z.string().max(80).default("") });
export const foodResolve = z.object({ text: text(80) });
export const foodParams = z.object({ foodId: id });

// The column holds two decimal places.
export const quantity = z.coerce
  .number("Enter a quantity.")
  .min(0.01, "Quantity must be more than 0.")
  .max(10000, "Quantity is too large.")
  .transform((value) => Math.round(value * 100) / 100);

const planItem = z.object({
  id: id.nullish(),
  foodId: id.nullish(),
  mealType,
  quantity,
  unit: text(50),
});
export const plan = z.object({
  name: z.string().trim().min(1, "Enter a plan name.").max(200, "Plan name is too long."),
  items: z.array(planItem).min(1, "Add at least one food.").max(200, "A plan can hold 200 foods."),
});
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

const unique = (list) => [...new Set(list)];

export const workout = z
  .object({
    workoutName: z.string().trim().min(1, "Enter a workout name.").max(100, "Workout name is too long."),
    selectedDays: z.array(day).min(1, "Select at least one day.").max(7),
    selectedMuscles: z.partialRecord(day, z.array(text(50)).max(20)).default({}),
    workoutList: z.partialRecord(day, z.array(exercise).max(50)).default({}),
  })
  .superRefine(({ selectedDays, selectedMuscles, workoutList }, context) => {
    const reject = (message) => context.addIssue({ code: "custom", message });
    for (const name of selectedDays) {
      const muscles = selectedMuscles[name] ?? [];
      if (muscles.length === 0) return reject(`Add a body part to ${name}, or unselect the day.`);
      for (const muscle of muscles) {
        const used = (workoutList[name] ?? []).some((e) => e.target === muscle || (e.part || e.bodyPart) === muscle);
        if (!used) return reject(`Add an exercise for ${muscle} on ${name}, or remove it.`);
      }
    }
  })
  // A day or body part listed twice would be saved twice.
  .transform((value) => ({
    ...value,
    selectedDays: unique(value.selectedDays),
    selectedMuscles: Object.fromEntries(
      Object.entries(value.selectedMuscles).map(([name, muscles]) => [name, unique(muscles)])
    ),
  }));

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
  date,
  dayName: day,
  // muscle -> exercise ID -> set number
  logs: z.record(text(50), z.record(numberKey, z.record(numberKey, loggedSet))).default({}),
});
