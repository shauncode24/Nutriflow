# NutriFlow readiness audit

Audited 22 December 2026 on branch `ui-refinement`, with `UI_PLAN.md` modified and `SPEC.md` uncommitted. No code was changed. Visual design is out of scope; [UI_PLAN.md](UI_PLAN.md) covers it.

## 1. Overall completion: about 90%

This is a judgement, not a measured figure.

| Area | Estimate | Why |
| --- | --- | --- |
| Planned features | About 98% | Every feature in `PLAN.md` phases 0–5 is built and wired end to end. README screenshots are missing |
| Production readiness | About 75% | Confirmed defects below, and unverified live services and deployment |

## 2. Feature status

"Complete" means wired from route to database. Gemini is replaced by stand-ins in the tests.

| Feature | Status | Evidence or blocker |
| --- | --- | --- |
| Register, sign in, session, sign out | Complete, with defects | B8, B9; `security.test.js` |
| Per-user data isolation | Complete | `ownership.test.js` |
| Food database and search | Complete | `services/foodService.js`, `indb.test.js` |
| Missing-food lookup with AI | Complete, with defects | B2, B3; never checked against real Gemini |
| "Looks wrong" reports | Partial | B1; no review or restore except SQL |
| Diet plans | Complete | `services/planService.js`, `diet.test.js` |
| AI insights | Complete | `services/insightService.js` |
| Custom foods, saved meals | Complete | `customFoods.test.js`, `savedMeals.test.js` |
| Profile and targets | Complete, with a defect | B6; `profile.test.js` |
| Food diary | Complete, with a defect | B5; `diary.test.js` |
| Complete my plate | Complete | `suggestions.test.js` |
| Personal bowl and roti weights | Complete | `portions.test.js` |
| Workout planner and set logging | Complete, with defects | B4, B10, B11; only 2 tests in `workout.test.js` |
| Progress and records | Complete, with a defect | B4; `progress.test.js` |
| Exercise GIFs | Partial (content) | 1 GIF in `frontend/public/exercises/` |
| Migrations, imports, backup check | Complete | `db/scripts/`; backup check not run |
| Container and Render deployment | Not verified | `Dockerfile`, `render.yaml` |
| README screenshots (`PLAN.md` phase 6) | Missing | `README.md` has no images |

## 3. What is not working or needs fixing

### Confirmed by running it

Each was reproduced against a temporary local database, with a fake Gemini. Paths are under `backend/src/`.

| ID | Severity | Problem | What happened | Where |
| --- | --- | --- | --- | --- |
| B1 | High | Any user can hide an estimated food for everyone | One report, and another user's search returned nothing | `controllers/foodController.js:15-18` |
| B2 | High | Typed text becomes a shared alias, even on a verified food | A lookup of "chocolate cake" answered "Toor dal"; another user searching "chocolate cake" then got Toor dal | `services/foodLookupService.js:160` |
| B3 | High | One rejected lookup blocks that text for everyone, permanently | Second user got 404 although Gemini now recognised the food | `services/foodLookupService.js:130-134` |
| B4 | High | Deleting a workout erases its history | Personal records went from 1 to 0 | `db/migrations/004_workouts.sql:43` |
| B5 | Medium | A date in year 0000 crashes the request | `GET /diary?date=0000-01-01` returned 500 | `validators/schemas.js:8` |
| B6 | Medium | A future weight is accepted | 2099-01-01 saved. Later real weights then stop updating the profile | `validators/progress.js`, `services/progressService.js:38` |
| B7 | Medium | Any `JWT_SECRET` length is accepted | The server ran with a one-character secret | `config/env.js:10` |
| B8 | Medium | Sign-out does not end the session on the server | A copied cookie still worked after logout | `middleware/auth.js` |
| B9 | Medium | Usernames differ by letter case only | "ALICE" registered next to "alice" | `controllers/authController.js:9` |
| B10 | Low | Workout logs are barely checked | Wrong day, unknown body part and set 99 were all saved | `controllers/workoutController.js:162` |
| B11 | Low | Repeated days are accepted | Two Monday rows were created | `validators/schemas.js:91` |

### Visible in the app

Found by reading the screen code.

| ID | Problem | Where (under `frontend/src/`) |
| --- | --- | --- |
| F1 | Insights show "low" in green and "high" in red, so low protein looks good | `hooks/useInsights.js` |
| F2 | Diet plan cards show calories, protein and carbs, but no fat | `components/diet/Plans.jsx` |
| F3 | **Looks wrong** is only in the diet plan editor | `components/diet/NewPlanDivs.jsx` |
| F4 | The diary copies only a whole plan, though the API can copy one meal | `pages/Diary.jsx` |
| F5 | The landing page mentions dietary preferences and available equipment, which do not exist | `pages/LandingPage.jsx` |
| F6 | Meal icons and photos load from other websites and can break | `pages/DietPlan.jsx`, `pages/Main.jsx`, `pages/LandingPage.jsx` |

### Risks and gaps

These were not reproduced.

| ID | Problem | Where |
| --- | --- | --- |
| R1 | No database connection or query timeout, so requests can hang | `backend/src/config/db.js:7` |
| R2 | No rate limit on writes, and no cap on plans, workouts or diary entries | `backend/src/routes/` |
| R3 | Loading a workout runs many queries one by one | `controllers/workoutController.js:54-96` |
| R4 | No password change, reset or account deletion (never planned) | `routes/authRoutes.js` |
| R5 | Errors are logged, but there is no request log or alert | `backend/src/middleware/errors.js` |
| R6 | `npm test` fails on a slow machine at the 10 s hook timeout | `backend/vitest.config.js` |
| R7 | 136 files differ from Prettier's defaults, and CI does not check | `.prettierrc` |

### Dead wiring

| Item | Where |
| --- | --- |
| `exercise_cache` table is unused | `db/migrations/006_caches.sql:5` |
| `RAPIDAPI_KEY` in your local `.env` is read by nothing | `.env` |
| One-time copy script for old table names | `db/scripts/copy-local-data.js` |
| Response fields never filled: `equipment`, `difficulty`, `category`, `secondaryMuscles`, `exercises` | `controllers/workoutController.js:100-129` |
| `processedFoodScore` is requested from Gemini and never shown | `services/insightService.js:33` |

## 4. Verification results

Run on Windows with Node 24.14.0. Tests used a temporary database on local Postgres.

| Check | Result |
| --- | --- |
| `npm run lint` | Pass |
| `npm run build` | Pass (2 min 45 s) |
| Type check | None; the project is plain JavaScript |
| `npm test` with default settings | **Fail.** 85 passed, 10 skipped: setup in `diary.test.js` and `savedMeals.test.js` timed out. Frontend tests did not run |
| Backend tests with 60 s timeouts | Pass, 95 of 95 |
| Frontend tests | Pass, 21 of 21 |
| Browser tests | Pass, 3 of 3 |
| `npm audit` | 0 vulnerabilities |
| `npx prettier --check .` | 136 files differ |
| Docker build | Not run: Docker was not running |

**Not checked:** real Gemini calls, the hosted Neon database, any deployed app, and CI status on GitHub.

## 5. Implementation plan

**Progress, 23 December 2026:** phases 1 to 4 are done, apart from the items below. Sections 1 to 4 describe the code before these fixes. After them, 110 backend, 21 frontend and 3 browser tests pass, and lint passes.

Still open:

- R4: the server can change a password and delete an account, but the Profile page has no controls yet.
- R5: request logging is in; an uptime check still has to be set up with a monitoring service.
- R1 has no automated test.
- Phase 5 (screens) has not been started. Phases 6 and 7 remain.
- Run `npm run db:migrate` before starting the new code. Migration 016 deletes future-dated weights, and 021 stops if two usernames differ only by letter case.

Do the phases in order, under the rules in [PLAN.md](PLAN.md): no branches, no commits by agents, and a commit message at the end of each phase. Every fix gets a test that fails before it.

Database changes go in new migrations, numbered from `016`. Never edit an applied one.

### Phase 1: Small safety fixes

| Fix | Change | Files |
| --- | --- | --- |
| R6 | Set `hookTimeout: 60000` | `backend/vitest.config.js` |
| B7 | Refuse a `JWT_SECRET` under 32 bytes. Check your local and Render values first | `config/env.js` |
| R1 | Add `connectionTimeoutMillis: 10000` and `statement_timeout: 15000` | `config/db.js` |
| B5 | Reject dates before 1900 | `validators/schemas.js` |
| B6 | Reject weight dates later than tomorrow (UTC), and delete any already stored | `validators/progress.js` |
| B11 | Remove repeated days and body parts during validation | `validators/schemas.js` |
| B10 | Check the day, body part and set number against the saved workout | `controllers/workoutController.js` |
| B3 | Honour a rejection for 7 days only | `services/foodLookupService.js` |

**Done when:** `npm test` passes with default settings, and each case above returns a 400, a startup error or a fresh lookup.

### Phase 2: Protect shared food data

1. **B1:** add `016_food_reports.sql` with one row per food and user. A report hides the food for that user at once, and for everyone after 3 different users. Change both search queries and `diet.test.js`.
2. **B2:** add `017_user_food_aliases.sql` with alias, food and user. An alias applies to its author, and to everyone once 2 users have produced the same one. Clear the existing `foods.user_aliases`.
3. Add `db/scripts/review-reports.js` to list reported foods, then restore or keep them hidden.

**Done when:** a second user's search is unaffected by one report or one lookup.

### Phase 3: Keep user history and fix sign-in

1. **B4:** add `sessions.archived_at`. Deleting a workout archives it. Hide archived workouts from lists, edit and logging; keep their logs in progress.
2. **B8:** add `users.token_version`, put it in the token and raise it on sign-out. This signs out all of that user's devices.
3. **B9:** list case-only duplicate usernames, rename them, then add a unique index on `lower(username)`. Compare without case at sign-in.
4. **R4:** add change password and delete account, with a section on the Profile page.

**Done when:** records survive a workout deletion, a copied cookie fails after sign-out, and "ALICE" is refused.

### Phase 4: Limits, speed and monitoring

1. **R2:** limit writes to 60 a minute per user. Cap plans and workouts at 100 each.
2. **R3:** load a workout with one query per table and assemble it in code.
3. **R5:** log method, path, status and duration, never bodies. Add an uptime check on `/api/health`.
4. Add workout tests for logging, archiving and ownership.

**Done when:** a test confirms the limits, and loading a workout uses a fixed number of queries.

### Phase 5: Fix the screens

| Fix | Change |
| --- | --- |
| F1 | Colour levels by meaning for each nutrient, and always show the word |
| F2 | Add fat to plan cards |
| F3 | Add **Looks wrong** to diary entries and suggestions |
| F4 | Add a meal choice to **Copy plan** |
| F5 | Reword the landing page to match the features |
| F6 | Replace remote images with `lucide-react` icons or local files |

These overlap the screen phases in `UI_PLAN.md`, so do them there if that work is next.

**Done when:** browser tests pass and no page requests an image from another site.

### Phase 6: Verify production

1. Apply migrations to Neon, then run both import scripts.
2. Build the Docker image from a folder outside OneDrive.
3. Deploy, set `TRUST_PROXY=1`, and run the browser tests with `E2E_BASE_URL`.
4. Confirm both Gemini model names work with your key.
5. Confirm the RapidAPI key and old `JWT_SECRET` were rotated (`PLAN.md` phase 0).
6. Run `npm run db:check-backup`.

**Done when:** the deployed app passes the browser journey and the backup restores.

### Phase 7: Cleanup

1. Remove the dead wiring in section 3.
2. Set Prettier's line width to 120, format once, and add the check to CI.
3. Add exercise GIFs and README screenshots.
4. Update `README.md` and `SPEC.md` for the changes above.

**Done when:** CI is green, including the format check.
