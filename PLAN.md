# NutriFlow implementation plan

**Goal:** first make every current feature work correctly and securely, then add features that set NutriFlow apart.

**Rules for the work**

- Do the phases in order. A phase is finished only when its "Done when" checks pass.
- **Never commit.** All commits are made manually by the repository owner. Coding agents leave their changes uncommitted and say what changed.
- **Never create a branch.** Work on whichever branch is already checked out.
- **End each phase with a commit message.** The report for a finished phase includes a short, ready-to-use message for the owner's manual commit.
- **End each phase with a handover.** The report also includes a ready-to-paste prompt for starting a new chat: the project in one line, these rules, what is done and committed, what is uncommitted, the next phase, known issues and the owner's open tasks.
- No new features before Phase 4 is done.
- Never commit secrets, database dumps or the INDB spreadsheets.

## Starting point (12 December 2026)

| Item | State |
|---|---|
| Hosted database | Neon, Singapore, PostgreSQL 18. **Empty**, so sign-in fails until step 1.2 |
| Local database | PostgreSQL 15, intact. 16 users, 5 plans, 30 food rows, 2 workout plans, 9 logs |
| Existing data | Passed checks for orphaned rows, duplicate plan numbers and bad log dates |
| Nutritionix | 401 unauthorized. Being replaced by INDB |
| Gemini `gemini-1.5-flash` | 404, model not available |
| ExerciseDB | Works but can be slow. The sampled responses had no image URL |
| Frontend | Builds with lint warnings |

---

## Phase 0: Repository health

### 0.1 Protect what exists
- Rotate the RapidAPI key (it is in git history) and `JWT_SECRET` (tokens have been printed to logs).

### 0.2 Clean up
- Delete `backend/tempCodeRunnerFile.js` and `frontend/src/components/ui/Header.jsx` (unused).
- Review `tmp/` (database inspection scripts and output), then delete it.
- Remove `"backend": "file:"` and `react-router-dom` from `backend/package.json`. The first makes `node_modules` contain itself repeatedly.
- Remove `rechart` from the frontend (the app uses `recharts`). Move `framer-motion` from the root into the frontend.
- Delete all `node_modules` folders and reinstall.
- Docker files are currently hidden by `.gitignore`. Delete them, along with those ignore rules. Phase 4 adds one tracked Dockerfile.

### 0.3 Target layout

```text
Nutriflow/
  .env                 # the only env file, never committed
  .env.example         # committed, names only
  package.json         # npm workspaces and all scripts
  README.md
  PLAN.md
  frontend/            # Vite + React
    src/{api,components,hooks,pages,styles}
  backend/             # one Express server
    src/{config,middleware,routes,controllers,services,validators}
    test/
  db/
    migrations/
    seeds/             # exercise aliases, food aliases, staples
    scripts/           # copy-local-data, import-indb
  data/                # ignored: INDB spreadsheets
```

### 0.4 Move from Create React App to Vite
This comes early because Vite can read the root `.env` directly.
- Set `envDir: ".."` in `vite.config.js`.
- Move `index.html` into `frontend/`, set the title to "NutriFlow", and point the entry at `src/index.jsx`.
- Replace the hardcoded `localhost:4000` and `localhost:5000` URLs with one API client using `VITE_API_URL` (default `/api`), proxied to the backend in development.

### 0.5 One `.env` at the root

```dotenv
# Server only
DATABASE_URL=            # Neon pooled connection string (host contains -pooler)
DIRECT_DATABASE_URL=     # Neon direct string, for migrations and imports
LOCAL_DATABASE_URL=      # one-time data copy, remove after step 1.2
JWT_SECRET=              # at least 32 random bytes
GEMINI_API_KEY=          # currently named API_KEY
GEMINI_MODEL=
RAPIDAPI_KEY=            # currently hardcoded in exerciseService.js
PORT=5000
APP_ORIGIN=http://localhost:3000

# Exposed to the browser: anything starting VITE_ is public
VITE_API_URL=/api
```

- Turn the commented-out local line into `LOCAL_DATABASE_URL`.
- Add `backend/src/config/env.js`: load `../../../.env` by a path relative to the file, validate required values, and exit with a clear message if one is missing. Import it before anything else. No other file reads `process.env`.
- Delete `backend/.env`, and `APP_ID`, `APP_KEY`, `API_NINJA_KEU`.
- Add `.env` and `data/` to the root `.gitignore`.

### 0.6 One server, one command
- Merge `index.js` and `server.js` into one app under `/api`.
- Root scripts: `dev`, `build`, `start`, `lint`, `test`, `db:migrate`, `db:copy-local`, `db:import-foods`.
- Add ESLint, Prettier, `.editorconfig` and `.nvmrc` (Node 22 or later).

**Done when:** a fresh clone needs only `npm install`, a filled `.env` and `npm run dev`; a search of `frontend/` and `backend/` finds no hardcoded key or URL.

---

## Phase 1: Data

### 1.1 Migrations
Use `node-pg-migrate`. `001_baseline` recreates the tables the app uses today, so existing data copies across unchanged. Leave out the unused `exercise_log` and `workout_sessions`.

### 1.2 Copy local data to Neon
`db/scripts/copy-local-data.js`: run `001`, copy tables in dependency order in one transaction, reset every ID sequence, and compare row counts.

### 1.3 Fix the schema (`002` onward)

**Diet**

| Table | Design |
|---|---|
| `users` (was `login`) | Drop `plans` and `current_tracker` |
| `meal_plans` (was `individualmeals`) | `user_id` required, cascade delete. Drop per-user `meal_id` |
| `meal_items` (was `meals`) | `plan_id` references `meal_plans.id`, cascade delete. `food_id` references `foods`. `quantity numeric(8,2) > 0`. Unit, meal type check, and a snapshot of nutrients |

- Before dropping `meal_id`, rewrite `meals.plan_id` by joining on `(user_id, meal_id)`.
- Plan totals come from a view over items, never from numbers the browser sends.
- Old items have no `food_id`; keep it nullable for them.

**Workouts**
- `workout_logs`: foreign keys to user, session and exercise; `log_date` as `date` (drop the duplicate `workout_date`); `weight numeric(6,2)`.
- `exercises`: `instructions jsonb`, plus `external_id` and `archived_at`, so removing an exercise from a plan keeps its history.
- Add `NOT NULL`, cascade rules and an index on every foreign key.

### 1.4 Food database from INDB

Source: <https://github.com/lindsayjaacks/Indian-Nutrient-Databank-INDB->. Put `INDB.xlsx`, `recipes.xlsx` and `recipes_servingsize.xlsx` in `data/indb/`.

`foods` table: `code`, `name`, `aliases text[]`, `source`, per-100g nutrients, `serving_unit`, `serving_grams`, per-serving nutrients, `is_estimated`, `search_text`. Add a `pg_trgm` GIN index.

`db/scripts/import-indb.js` (safe to run twice):

1. Read the 1,014 recipes.
2. Take English and local names from the brackets in each name as aliases.
3. Derive serving grams: `serving kcal / kcal per 100g × 100`.
4. **Correct deep-fried dishes.** INDB counts all the frying fat as eaten (one poori shows 921 kcal).
   - Keep a reviewed list of deep-fried recipe codes in `db/seeds/fried.json`. Start from the 108 recipes using 100 ml/g or more of fat or oil, and remove those where the fat really is eaten.
   - `pieces = no_of_servings × size_of_servings`
   - `frying_oil_g = frying oil ml × 0.92`
   - `base_g = serving_grams × pieces − frying_oil_g`
   - `removed_g = frying_oil_g − 0.15 × base_g` (15% uptake is an assumption)
   - Per serving, subtract `removed_g × 9 / pieces` kcal and `removed_g / pieces` g fat; scale fatty acids in proportion. Recalculate grams and per-100g values.
   - Set `is_estimated = true`, and show that in the UI.
5. Offer grams only where serving values are missing (82 rows).
6. Flag recipes with no listed cooking water (for example plain dosa): default them to servings.
7. Report rows where calories differ from `4P + 4C + 9F` by more than 20% (mostly soups) for review.

### 1.5 Staples and aliases
- `db/seeds/staples.csv`: about 50 basics missing from INDB (milk, curd, ghee, buttermilk, fruits, nuts, raw paneer), from USDA FoodData Central with the source ID recorded.
- `db/seeds/aliases.csv`: chole, chana, phulka, chaas and similar.

**Licence:** the INDB repository has no licence file, and a [request for app permission](https://github.com/lindsayjaacks/Indian-Nutrient-Databank-INDB-/issues/3) had no reply when checked. Email the authors before any public or commercial launch. Show attribution in the app.

**Done when:** counts match the local database; poori, samosa and masala vada show plausible values; searching "chole", "phulka", "dahi" and "poha" returns the right dish first; a second import changes nothing.

---

## Phase 2: Security

| # | Step |
|---|---|
| 2.1 | **Ownership everywhere.** Every query filters by the signed-in user. Insights and plan names currently leak across users. Workout logs can be overwritten by another user. Return 404 for other people's records |
| 2.2 | Sign-in with an `httpOnly`, `Secure`, `SameSite=Lax` cookie, 7-day expiry, plus `/auth/me` and logout. Stop storing tokens in `localStorage` or the database |
| 2.3 | Validate every body, parameter and query with `zod`. Protect `/getexercise` and allow only known muscle names |
| 2.4 | `helmet`, CORS limited to `APP_ORIGIN`, request size limit, rate limits on sign-in, register, search and insights (and on AI food estimates, added in 3.1a) |
| 2.5 | Password minimum of 8 characters, one generic "wrong username or password" message, clear "username taken" message |
| 2.6 | Remove all logging of the database URL, tokens and hashes. Add one error handler that hides internals |

**Done when:** automated tests show user B gets 404 on every one of user A's plans, sessions, logs and insights.

---

## Phase 3: Make every current feature work

### 3.1 Diet
- API: `GET /foods/search`, and `GET`, `POST`, `PUT`, `DELETE` on `/plans`.
- Remove the in-memory drafts (`/addfood`, `/clearfoods`). The browser holds the unsaved plan and keeps a copy in `localStorage`; saving sends the whole plan in one transaction and the server recalculates nutrients.
- Autocomplete instead of free text; units come from the chosen food (its serving, or grams).
- Fix: form clearing after failed validation; renaming a food not saving; decimal quantities.

### 3.1a AI fallback for missing foods

The `foods` table grows as people use it: look in the database first, ask Gemini only for what is missing, save the answer, and reuse it from then on.

**The user never sees that AI is involved.** There is no extra button, AI wording or AI badge: a missing food simply takes a moment longer to appear.

**Flow**
1. While the user types, search the database only (`GET /foods/search`). No AI calls.
2. When they submit (Enter or Add) without picking a suggestion, the app calls `POST /foods/resolve`.
3. The server normalises the text (case, spaces) and looks for a **confident match**: an exact name or alias, or a food whose name or aliases contain every word typed. Loose fuzzy matches do not count.
4. Confident match: return it. Otherwise call Gemini with a response schema, using the `@google/genai` client (set up here and reused by insights).
5. Validate, save, and return the food in the same shape as any search result. The screen shows "Searching…" throughout, and the user confirms the food and quantity as usual.

**What Gemini returns:** `is_food`, canonical name, aliases (English and local), per-100g kcal, protein, carbs, fat and fibre, serving unit and serving grams. The server calculates the per-serving values itself. One dish per request; splitting "2 roti and dal" is future scope (Phase 5).

**Validate before saving.** Reject, and save nothing, when:
- `is_food` is false, or a required value is missing;
- any value is negative, protein + carbs + fat + fibre exceeds 100 g per 100 g, or kcal exceeds 900 per 100 g;
- kcal differs from `4P + 4C + 9F` by more than 20% (skip this check below 30 kcal);
- serving grams fall outside 1–1000.

**No duplicates.** If the canonical name or an alias already exists, add the user's wording as an alias of that food and return it. A unique index on the normalised name covers two people asking at once.

**Trust and abuse**
- Migration `005` adds to `foods`: `normalized_name` (unique), `status` (`verified` or `ai_estimate`), `created_by` and `created_at`. AI rows get `source = 'AI'`, an `AI-` code and `is_estimated = true`.
- `source` and `status` stay on the server and are never sent to the browser. AI foods carry the same "Estimated" label as corrected deep-fried dishes, so users still know the figures are approximate. Verified foods rank above AI ones.
- A "Looks wrong" button on estimated foods records a report and hides that food from search until reviewed. Saved plans keep their own nutrient snapshot, so later corrections do not change them.
- Signed-in users only, text up to 80 characters, a daily limit per user. Treat the text as data in the prompt, and send no personal details.
- Record rejected queries in a `food_lookups` table, so the same text does not call the AI again and failures can be reviewed.
- The importer only updates its own INDB and USDA rows, never AI ones.

**If nothing can be returned** (rejected, failed or timed out): say "We couldn't find that food. Check the spelling or try another name.", with no mention of AI, and keep the rest of the plan editor working.

### 3.2 AI insights
- Current Flash model with `@google/genai` and a response schema.
- Route `/insights/:planId`, so refresh and direct links work.
- Cache the result until the plan changes. Send food data only, no personal details.
- Show loading, failure and retry states.

### 3.3 Workout planner
- Save and update in transactions.
- Update by row ID. Never delete and recreate: that currently drops instructions (crashing the Track page) and orphans history.
- Allow zero sets; validate days with no muscle and muscles with no exercise before saving.
- Keep the form if saving fails. Clear it after a successful update.
- Fix sets and reps moving to the next exercise on removal (use stable keys).
- ExerciseDB: timeout, retry and caching in the database; a tidy placeholder where there is no image.

### 3.4 Tracker
- Use the local date for both the date and weekday (they disagree before 5:30 am in India).
- Keep decimal weights. Show saved, failed and rest-day states.

### 3.5 Shell and honesty pass
- Protected routes, expired-session redirect, 404 page, logout.
- Forms submit on Enter; errors appear inline, not in `alert()`.
- Real sidebar navigation.
- Remove until built: "Continue With Google", "Pause", "Active Plan", "Desc", the Custom meal page and the Wellness card.

**Done when:** the full journey works against Neon: register, sign in, create a plan, edit it, view insights, delete it, create a workout, log two days, edit the workout, see history intact, sign out. A food missing from the database appears on submit with no sign of AI, and is found by ordinary search afterwards without a second AI call; non-food text saves nothing.

---

## Phase 4: Quality and release

- Backend tests (`vitest`, `supertest`) against a separate Neon branch, never the main one.
- Frontend tests for plan saving and workout editing; one Playwright test of the journey above.
- Clear the lint warnings; add GitHub Actions for lint, test and build.
- Mobile layout pass, keyboard access, image alt text, loading and empty states.
- One Dockerfile: Express serves the built frontend and `/api` from the same origin. Deploy near Singapore.
- Turn on error logging and check database backup and restore once.

**Done when:** CI is green, the deployed app passes the journey, and the README works on a clean machine.

---

## Phase 5: Features that set NutriFlow apart

### To do

Listed in a suggested build order: each item can use the ones above it.

- [x] **Custom foods.** Each user can add their own foods with their nutrients (per serving or per 100 g). Private: only their owner can search, use, edit or delete them. They need an owner separate from `created_by`, because AI foods have a creator but are shared. Saved plans keep their nutrient snapshot.
- [x] **Saved meals (combos).** Name a set of foods with quantities, such as banana, peanuts, cashews and milk as "Milkshake", and add them all in one step. Items can include custom foods, and stay editable after adding. Private to each user.
- [x] **Profile and targets** (daily loop). Calorie and macro goals from age, height, weight, activity and goal (Mifflin–St Jeor).
- [x] **Food diary** (daily loop). Log what was actually eaten, copy from a plan or add a saved meal, and see target against actual.
- [x] **Progress** (daily loop). Weight, calories, training volume and personal records over time.
- [x] **My katori.** Set your own bowl and roti sizes so portions match your kitchen.
- [x] **Complete my plate.** Suggests real Indian dishes that fill today's remaining protein, fibre or iron. Needs targets and the diary; iron is filled from the INDB and USDA micronutrient figures.

Keep food lookup behind one `foodService`, so another source (such as Fitterfly) can be added without changing screens.

### Future scope

Not planned yet.

| Feature | Value |
|---|---|
| Training-aware targets | Leg day and rest day get different targets from your own workout plan |
| Desi swaps | "Fewer calories, same meal slot": compares a dish with similar ones |
| Type it as you say it | "2 roti, ek katori dal" becomes diary entries. Gemini splits the sentence and matches foods; numbers come from the database (missing foods go through 3.1a), and you confirm before saving |
| Diet filters | Vegetarian, egg, vegan, Jain, fasting. Derived from recipe ingredients, then reviewed |
| Progressive overload coach | Suggests the next weight or reps from logged sets |

Also: weekly planner with grocery list, weekly review, installable offline app, photo logging, water and sleep tracking.

---

## Phase 6: README

Write `README.md` last and test every command on a fresh clone. It must contain, in this order:

1. **What NutriFlow is**, in two sentences, with screenshots.
2. **Features**, listing only what works.
3. **Tech stack** and a short diagram: React → Express → Neon, with Gemini and ExerciseDB.
4. **Requirements:** Node 22+, a Neon project, Gemini and RapidAPI keys.
5. **Setup:**
   ```bash
   git clone https://github.com/shauncode24/Nutriflow.git
   cd Nutriflow
   npm install
   cp .env.example .env      # fill in the values
   npm run db:migrate
   # place the three INDB spreadsheets in data/indb/
   npm run db:import-foods
   npm run dev               # http://localhost:3000
   ```
6. **Environment variables:** name, purpose, required or optional, where to get it.
7. **Scripts**, **project layout** and **tests**.
8. **Deployment** steps.
9. **Data and accuracy:** INDB and USDA attribution, licence status, which values are estimates (including, for developers, that missing foods are filled in by AI, and how to review reports), and that this is not medical advice.
10. **Troubleshooting:** slow first request (Neon waking), failed connection, missing environment value, empty food search.
