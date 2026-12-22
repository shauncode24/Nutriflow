# NutriFlow specification

## Overview

NutriFlow is a meal and workout planner built around an Indian food database. Users plan meals, log what they eat against daily targets, plan workouts and log each set.

This spec describes the behaviour of the code on the `ui-refinement` branch as of 22 December 2026. It is written for developers working on the project.

**In scope**

- Accounts with username and password
- Diet plans with an AI analysis
- Food diary, daily targets and dish suggestions
- Custom foods, saved meals and personal bowl and roti weights
- Workout planning from an exercise catalogue, and set logging
- Progress: weight, calories, training volume and personal records

**Not built**

- Training-aware targets, food swaps, natural-language food entry, diet filters and an overload coach
- Weekly planner, grocery list, offline app, photo logging, water and sleep tracking
- Social sign-in

NutriFlow is not medical advice.

## Features and user flows

Every page except the landing page and sign-in needs a signed-in user.

| Page | Route | What the user can do |
| --- | --- | --- |
| Landing | `/` | Read about the product and go to sign-in |
| Sign in and sign up | `/login` | Create an account or sign in |
| Today | `/main` | See a greeting and go to the diary or workouts |
| Diet plans | `/dietplan` | Create, edit and delete one-day plans with four meals |
| Insights | `/insights/:planId` | Read the AI analysis of a plan |
| Diary | `/diary` | Log food by date and meal, copy a plan or saved meal, get dish suggestions |
| Workouts | `/workout` | Plan workouts by day and body part |
| Tracker | `/track/:session_id` | Log weight and reps for each set |
| Progress | `/progress` | Log body weight; view weight, calories, volume and records |
| Kitchen | `/kitchen` | Manage own foods, saved meals and bowl and roti weights |
| Profile | `/profile` | Enter body details and see daily targets |

### Finding a food

1. While the user types, search reads the database only. It returns up to 10 foods for 2 or more characters.
2. If the user submits text without picking a result, the server looks for an exact name or a food containing every word typed.
3. If there is none, Gemini estimates the food. A valid answer is saved and shared with all users.
4. Otherwise the user sees "We couldn't find that food. Check the spelling or try another name."

The interface never mentions AI here. AI foods carry the same **Estimated** label as corrected deep-fried dishes. **Looks wrong** hides an estimated food from the reporter at once, and from everyone after 3 people report it.

The wording a user typed finds that food for them. It becomes shared once a second user produces the same wording.

### Accounts and app frame

- Sign-up asks for the password twice. The user then signs in with the new account.
- Usernames ignore letter case. Signing out ends the session on every device.
- The API can change a password or delete an account. No screen offers either yet.
- An expired session returns to sign-in with "Please sign in again."
- Wide screens have a side rail with an account menu. Narrow screens have a tab bar with a **More** panel. Both offer Appearance and Sign out.
- There is an offline banner, a skip-to-content link, a title per page and a not-found page.

### Today

- A time-of-day greeting with the username, the date, a random headline and rotating motivational messages.
- Links to the food diary and workouts.

### Food entry (plans, diary and saved meals)

- Suggestions appear while typing and can be chosen with the arrow keys and Enter. They are tagged **Mine** or **Estimated**.
- A chosen food defaults to one serving, or 100 g if it has no serving. Switching between grams and servings converts the quantity.
- A slow lookup of a missing food shows progress text and can be cancelled. The result is shown for confirmation before it is added.

### Diet plans

- The list shows each plan's name, date, calories, protein and carbs, with insights, edit and delete.
- The editor has a section per meal and live daily totals of calories, protein, carbs and fat.
- Foods can be added singly or from a saved meal, then edited or removed. Each food shows its own figures.
- **Looks wrong** appears on estimated foods here only.
- A plan needs a name and 1 to 200 foods. An unsaved plan survives a page refresh.

### Insights

- A diet rating (Green, Yellow or Red) and three observations.
- Charts: protein, carbs and fat split in grams and percent; calories per meal; macros per meal.
- Each meal's foods, calories and an assessment.
- Three recommendations, a nutrient summary, and low, medium or high levels for protein, carbs, fat and calories.

### Food diary

- Move a day back or forward, or pick a date.
- Totals for calories, protein, carbs, fat, fibre and iron, with progress bars and the amount over target.
- Add by search, from a saved meal, or by copying a whole plan. The meal is preselected from the time of day.
- Change or delete any entry. Deleting needs no confirmation.
- **Complete my plate:** choose a nutrient or let the app choose, then add one serving of a suggested dish to the selected meal.

### Workout planner

- Name the workout, choose days, then give each day body parts: chest, back, shoulders, biceps, triceps, forearms, legs, abs, cardio or neck.
- Browse exercises for a day and body part, search them by name, and see a description and GIF where one exists.
- Set 0 to 50 sets per exercise and target reps for each set.
- Each chosen day needs a body part, and each body part an exercise.
- Edit, track or delete saved workouts. Deleting asks first, and keeps the logged history.
- A user can keep up to 100 workouts, and 100 diet plans.

### Workout tracker

- Move between days. Days with nothing planned show as rest days.
- Each exercise shows its description, target reps, and on request its instructions and GIF.
- Enter weight and reps per set and save. Saved figures can be changed or cleared.
- Unsaved figures are kept until the browser tab closes.

### Progress

- Log body weight for today or an earlier date, and remove a logged weight.
- Choose 30 days, 90 days or a year.
- Charts of weight, calories eaten (with the target line) and training volume, each also available as a table.
- A table of personal records.

### Kitchen

- **My foods:** add, edit and delete. Figures are per serving or per 100 g; fibre, iron and sometimes the serving details are optional.
- **Saved meals:** build a named set of up to 50 foods, then edit or delete it. Each shows its calories.
- **My katori:** set the weight of one bowl and one roti, or leave them empty for the usual size.
- Deleting a food or saved meal asks first.

### Profile

- Enter sex, age, height, weight, activity level and goal.
- See daily targets for calories, protein, carbs, fat, fibre and iron.
- Choose System, Light or Dark appearance.

### Developer tools

| Command | Does |
| --- | --- |
| `npm run dev` | Runs the frontend and API with reload |
| `npm run db:migrate` | Applies new migrations |
| `npm run db:import-foods` | Imports INDB and staple foods; safe to repeat |
| `npm run db:import-exercises` | Replaces the exercise catalogue |
| `npm run db:copy-local` | One-time copy of an old local database |
| `npm run db:review-reports` | Lists reported foods, and restores or hides them |
| `npm run gifs:check` | Lists expected and missing exercise GIF files |
| `npm run db:check-backup` | Checks that a database dump restores (needs Docker) |

## Architecture and tech stack

The repository is an npm workspace with `frontend/`, `backend/` and `db/`. Node 22.12 or later is required, and one `.env` file at the root configures everything.

```mermaid
flowchart LR
  browser["Browser<br/>React 18, React Router, axios,<br/>Recharts, lucide icons (built with Vite)"]
  server["Express 5 server, /api<br/>Helmet, CORS, cookies<br/>Sign-in check, rate limits, Zod<br/>Routes, controllers, services"]
  db[("Postgres (Neon)<br/>User data, foods,<br/>exercise catalogue")]
  gemini["Google Gemini<br/>Insights, missing foods"]
  scripts["Scripts in db/<br/>Migrations, imports, backup check"]

  browser -- HTTPS --> server
  server --> db
  server --> gemini
  scripts --> db
```

The browser only talks to the Express server. In production, that server also serves the built frontend. Scripts run by hand and work straight against Postgres.

## Data model

All data lives in Postgres, built by 21 SQL migrations in [db/migrations/](db/migrations/). Every user-owned row is removed when its user is deleted.

| Table | Holds | Key rules |
| --- | --- | --- |
| `users` | Username, password hash, token version | Username is unique, ignoring case |
| `foods` | Shared and private foods: per-100 g and per-serving figures, aliases | `status` is `verified`, `ai_estimate` or `custom`; only custom foods have an owner |
| `food_lookups` | Each AI food lookup and its outcome | Used for the daily limit and to skip rejected text |
| `food_reports`, `user_food_aliases` | Each user's reports and typed wording | One report per user and food |
| `meal_plans` | Named plans and cached AI insights | Totals come from the `meal_plan_totals` view |
| `meal_items` | Foods in a plan | Keeps its own calories and macros |
| `diary_entries` | What was eaten, by date and meal | Keeps its own calories, macros, fibre and iron |
| `saved_meals`, `saved_meal_items` | Named sets of foods | Keeps no figures; they are read from the food each time |
| `profiles` | Sex, age, height, weight, activity, goal | One per user |
| `user_portions` | Own bowl and roti weights | One per user |
| `weight_logs` | Body weight | One per user per day |
| `sessions` | Workouts | Deleting one archives it and keeps its logs |
| `workout_days`, `day_muscles` | Days of a workout and their body parts | Belong to one workout |
| `exercises`, `exercise_sets` | Exercises in a workout and target reps | Removed exercises are archived, not deleted |
| `workout_logs` | Weight and reps per set and date | One per workout, date, exercise and set number |
| `exercise_catalog` | Exercises the planner offers | Separate from `exercises`, which holds users' own copies |
| `exercise_cache` | Old ExerciseDB responses | No longer used by the code |

**Snapshots.** Plans and diary entries copy a food's figures when saved. Editing or deleting the food later does not change them.

## API and integrations

All routes sit under `/api`, take and return JSON, and limit request bodies to 100 kB. All need sign-in except health, register, login and logout. Requests that change data share a limit of 60 a minute per user.

| Area | Endpoints | Limit |
| --- | --- | --- |
| Health | `GET /health` | |
| Account | `POST /register` | 10 an hour |
| Account | `POST /login` | 10 failures in 15 minutes |
| Account | `GET /auth/me`, `POST /auth/logout` | |
| Account | `PUT /auth/password`, `DELETE /auth/account` | 10 wrong passwords in 15 minutes |
| Food search | `GET /foods/search?q=` | 120 a minute |
| Food lookup | `POST /foods/resolve` | 30 a minute, and 30 AI lookups a day |
| Food report | `POST /foods/:foodId/report` | 10 an hour |
| Custom foods | `GET`, `POST /foods/custom`; `PUT`, `DELETE /foods/custom/:foodId` | 500 foods per user |
| Diet plans | `GET`, `POST /plans`; `GET`, `PUT`, `DELETE /plans/:planId` | |
| Insights | `GET /insights/:planId` | 30 in 10 minutes |
| Diary | `GET`, `POST /diary`; `PUT`, `DELETE /diary/:entryId` | 50 foods per add |
| Diary copy | `POST /diary/from-plan`, `POST /diary/from-saved-meal` | |
| Saved meals | `GET`, `POST /saved-meals`; `PUT`, `DELETE /saved-meals/:mealId` | 50 foods each |
| Profile | `GET`, `PUT /profile` | |
| Portions | `GET`, `PUT /portions` | |
| Suggestions | `GET /suggestions?date=&nutrient=` | |
| Progress | `GET /progress?to=&days=`, `POST /weights`, `DELETE /weights/:weightId` | 7 to 365 days |
| Exercises | `GET /getexercise?muscle=` | 60 a minute |
| Workouts | `POST /addworkout`, `GET /getworkouts`, `GET /getworkoutsession/:session_id`, `PUT /updateworkout/:session_id`, `DELETE /deletesession/:session_id`, `POST /saveworkoutlogs` | |

Rate-limit counts are held in memory, per server instance, and reset on restart.

### Errors

Errors return `{ error }`, plus `field` for most validation failures. Another user's record returns 404. Unexpected failures return 500 with "Something went wrong."

### External services

- **Gemini** (optional, needs `GEMINI_API_KEY`) writes plan insights and estimates missing foods. If the main model fails, a fallback model is tried once. Prompts hold food data or the typed food name, not account details.
- **Neon** hosts Postgres. The app uses the pooled connection; scripts use the direct one.

## Business rules and calculations

### Daily targets

Calories use the Mifflin–St Jeor formula: 10 × weight (kg) + 6.25 × height (cm) − 5 × age, then +5 for men or −161 for women. The result is multiplied by an activity factor and adjusted for the goal.

| Input or target | Rule |
| --- | --- |
| Activity factor | Sedentary 1.2, light 1.375, moderate 1.55, active 1.725, very active 1.9 |
| Goal | Lose −500 kcal, maintain 0, gain +300 kcal |
| Minimum calories | 1,200 (women), 1,500 (men) |
| Protein | 1.2 g/kg to maintain, 1.6 g/kg otherwise; at most 35% of calories |
| Fat | 27% of calories |
| Carbs | The remaining calories |
| Fibre | 14 g per 1,000 kcal |
| Iron | 29 mg for women up to 50; otherwise 19 mg |

Profiles accept ages 18–100, heights 100–250 cm and weights 30–300 kg. The newest logged weight updates the profile.

### Food data

- Recipes come from the Indian Nutrient Databank (INDB); staples come from USDA FoodData Central.
- Deep-fried INDB dishes are corrected to assume 15% oil uptake and are marked Estimated.
- Search ranks hand-picked aliases and exact names first, and tolerates small typos.
- Figures can be given per 100 g or per serving. A unit a food does not have is rejected.
- Own bowl (50–600 g) and roti (15–150 g) weights resize matching servings from then on. They do not apply to custom foods.
- An AI estimate is rejected if macros exceed 100 g per 100 g or calories exceed 900. Above 30 kcal, calories must also be within 20% of 4P + 4C + 9F.
- Iron can be unknown. The diary reports how many entries the iron total leaves out.

### Complete my plate

It picks protein, fibre or iron, by default the one furthest from target. It returns up to 6 verified INDB dishes not already eaten that day.

- A serving must give at least 5 g protein, 3 g fibre or 1.5 mg iron.
- A dish must fit the remaining calories, or 250 kcal if less remains.
- Ranking favours the most of the missing nutrient per calorie.
- There is no vegetarian or other diet filter.

### Insights, workouts and progress

- Insights are cached until the plan's foods or the model change.
- Exercises come from a catalogue imported from [db/seeds/exercises.json](db/seeds/exercises.json) (1,252 complete, unique entries of 1,290).
- Editing a workout keeps exercise IDs, so logged sets survive.
- Training volume is the sum of weight × reps per date.
- A personal record is the heaviest set per exercise name, then the most reps.

## Non-functional requirements

### Security and privacy

- Passwords are 8 characters to 72 bytes, hashed with bcrypt. `JWT_SECRET` must be at least 32 bytes.
- Sign-in is a 7-day JWT in an `httpOnly`, `Secure`, `SameSite=Lax` cookie. Anywhere other than localhost needs HTTPS.
- Every query for user data filters by the signed-in user.
- Inputs are validated with Zod. Helmet sets security headers and CORS allows only `APP_ORIGIN`.
- Logs record each request's method, path, status and time, and error stacks. They never hold query strings, bodies or keys.

### Reliability and interface

- The app runs without a Gemini key; insights and missing-food lookup are then unavailable.
- Failures show plain messages, with retry where it can help. Loading uses skeletons.
- Unsaved plans are kept in `localStorage`, and tracker entries in `sessionStorage`.
- Theme is System, Light or Dark, stored per device. Colours are defined only in `theme.css`, enforced by lint.
- The layout uses a side rail on wide screens and a tab bar on narrow ones.

### Testing

| Level | Tool | Covers |
| --- | --- | --- |
| Backend | Vitest, Supertest | Ownership, security, diet, diary, food data, workouts and more |
| Frontend | Vitest, Testing Library | Error messages, plan saving, workout editing |
| Browser | Playwright | The main user journey |

Backend and browser tests use a temporary database, never the real one. CI runs lint, tests, browser tests and a Docker build on every push and pull request.

### Deployment

One Docker image serves the frontend and API from the same origin. [render.yaml](render.yaml) deploys it to Render in Singapore on the free plan, which sleeps when idle. Migrations and imports are run by hand before a release that needs them. The health check is `/api/health`.

## Status, known gaps and open questions

The features in [PLAN.md](PLAN.md) Phase 5 are built. The UI redesign in [UI_PLAN.md](UI_PLAN.md) has its theme and shared foundations committed; its screen-by-screen phases remain.

| UI phase | Work | State |
| --- | --- | --- |
| 1 | Theme and dark mode | Committed |
| 2 | Shared components, loading and errors | Committed |
| 3 | Today and Diary | Remaining |
| 4 | Diet plans and Insights | Remaining |
| 5 | Workouts and Tracker | Remaining |
| 6 | Progress, Kitchen, Profile | Remaining |
| 7 | Landing, sign-in, not found | Remaining |
| 8 | Final accessibility and layout pass | Remaining |

### Known gaps

- The Today page shows greetings and links, not the calorie, meal, workout and weight summary planned.
- Some pages still load icons and photos from other websites.
- There is no password reset, and no screen for password change or account deletion.
- Reported foods have no review screen; they are reviewed from the command line.
- Only one exercise GIF is in the repository.
- The workout detail response has `equipment`, `difficulty` and `bodyPart` fields that are never filled.
- Insights include a processed-food score that no screen shows.
- Insights colour a "low" level green and a "high" level red, so low protein looks good.
- The API can copy one meal from a plan, but the diary only copies the whole plan.
- **Looks wrong** is missing from the diary, saved meals and suggestions.
- The landing page mentions dietary preferences and available equipment, which the app does not support.

### Open questions

- [ ] Who reviews reported foods, and how often?
