# NutriFlow

A meal and workout planner with an Indian food database and an exercise catalogue. Plan meals, log what you actually eat against your targets, plan workouts and log each set.

React (Vite) → Express → Postgres (Neon), with Gemini.

## Features

- **Diet plans** with nutrition totals and an AI analysis.
- **Food diary:** log what you ate, copy a plan or add a saved meal, and compare with your targets.
- **Workouts:** plan them by day and body part, and log each set.
- **Progress:** weight, calories eaten, training volume and personal records.
- **Kitchen:** your own foods (private to you), saved meals such as a milkshake, and the weight of your own bowl and roti.
- **Profile:** daily calorie and nutrient targets.
- **Complete my plate:** dishes that fill the protein, fibre or iron left for the day.

## Requirements

- Node 22.12 or later
- A Postgres database ([Neon](https://neon.tech) recommended)
- A Gemini API key (insights and missing foods). The app runs without it, with those features unavailable.

## Setup

```bash
git clone https://github.com/shauncode24/Nutriflow.git
cd Nutriflow
npm install
cp .env.example .env      # fill in the values
npm run db:migrate
# put INDB.xlsx, recipes.xlsx and recipes_servingsize.xlsx in data/indb/
npm run db:import-foods
npm run db:import-exercises
npm run dev               # http://localhost:3000
```

The spreadsheets come from the [Indian Nutrient Databank](https://github.com/lindsayjaacks/Indian-Nutrient-Databank-INDB-). They are not part of this repository.

## Environment variables

All are read from `.env` at the repository root.

| Name | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string. On Neon, the pooled one |
| `JWT_SECRET` | yes | Signs sign-in cookies. At least 32 random bytes |
| `DIRECT_DATABASE_URL` | no | Neon's direct string, for migrations, imports and backups |
| `GEMINI_API_KEY` | no | From Google AI Studio |
| `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL` | no | Main model, and the one used when it fails |
| `PORT` | no | API port, 5000 by default |
| `APP_ORIGIN` | no | The address the app is opened at |
| `TRUST_PROXY` | no | Number of proxies in front of the app, so rate limits see the real caller |
| `TEST_DATABASE_URL` | no | Postgres server for tests. Falls back to `LOCAL_DATABASE_URL` |
| `LOCAL_DATABASE_URL` | no | Source for the one-time `db:copy-local` |
| `VITE_API_URL` | no | API address used by the browser, `/api` by default. Public |

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Frontend and API with reload |
| `npm run build` | Builds the frontend into `frontend/dist` |
| `npm start` | Runs the API. With `NODE_ENV=production` it also serves the built frontend |
| `npm run lint` | ESLint |
| `npm test` | Backend and frontend tests |
| `npm run test:e2e` | Builds, then runs the browser tests |
| `npm run db:migrate` | Applies new migrations |
| `npm run db:import-foods` | Imports the foods. Safe to run again |
| `npm run db:import-exercises` | Replaces the exercise catalogue with `db/seeds/exercises.json`. Safe to run again |
| `npm run gifs:check` | Lists the GIF file name for each exercise and which are missing |
| `npm run db:check-backup` | Dumps the database and checks that it restores (needs Docker) |

## Tests

Backend and browser tests create a temporary database on the server named by `TEST_DATABASE_URL` (or `LOCAL_DATABASE_URL`) and drop it afterwards. They never use `DATABASE_URL`. Use a local Postgres or a separate Neon branch, never the branch holding real data.

Before the first browser test run: `npx playwright install chromium`.

To run the browser journey against a deployed app, set `E2E_BASE_URL` to its address. It registers a real account and calls the real AI and exercise services.

## Deployment

The `Dockerfile` builds one image in which Express serves the frontend and `/api` from the same origin.

To deploy on Render in Singapore, close to the database:

1. Push to GitHub and wait for CI to pass.
2. In Render, choose **New → Blueprint** and select the repository. It reads `render.yaml`.
3. Enter the secret values when asked. `APP_ORIGIN` is the address Render gives the service.
4. When a release adds a migration, run `npm run db:migrate` against the production database first. Run the import scripts when their data changes.
5. Check the health endpoint at `/api/health`, then run the browser journey with `E2E_BASE_URL`.
6. Check `TRUST_PROXY`: a few failed sign-ins from one device should not lower the `RateLimit` header's remaining count seen from a different network.

The free plan sleeps when idle, so the first request after a pause is slow.

To run the image yourself:

```bash
docker build -t nutriflow .
docker run --env-file .env -p 5000:5000 nutriflow
```

Sign-in uses a `Secure` cookie, so anywhere other than `localhost` needs HTTPS. Docker reads `--env-file` literally: remove the comments after values first.

## Logs and backups

Unexpected errors are written to standard error with a timestamp, method and path, and never with request bodies or keys. On Render they are under the service's **Logs**.

Neon keeps a restore history for the project (see **Restore** in its console). `npm run db:check-backup` proves a dump restores; add `-- --keep` to save the dump in `data/backups/`. It holds user accounts, so keep it private. To restore one into an empty database:

```bash
pg_restore --dbname="<connection string>" --no-owner --no-privileges data/backups/<file>.dump
```

## Data and accuracy

- Recipes come from the Indian Nutrient Databank (INDB), and basic foods from USDA FoodData Central. INDB has no licence file: contact its authors before any public or commercial launch.
- Values marked **Estimated** are approximate. These are deep-fried dishes (frying oil uptake is assumed to be 15%) and foods filled in by AI when the database has no match. Some mixed fried dishes still show high calories.
- A food reported with **Looks wrong** is hidden from search. There is no review screen yet. To restore one:
  ```sql
  SELECT id, name, reported_at FROM foods WHERE reported_at IS NOT NULL;
  UPDATE foods SET reported_at = NULL, reported_by = NULL WHERE id = <id>;
  ```
- Targets use the Mifflin–St Jeor formula with an activity factor (1.2 to 1.9). Losing weight takes off 500 kcal and gaining adds 300, never going below 1200 kcal (women) or 1500 kcal (men). Protein is 1.2 g/kg to maintain and 1.6 g/kg otherwise, fat 27% of calories, carbs the rest, fibre 14 g per 1000 kcal. Iron follows ICMR-NIN 2020 (19 mg for men, 29 mg for women; 19 mg for women over 50).
- **Custom foods** are visible only to their owner. Plans and diary entries keep their own copy of the figures, so editing or deleting a food does not change them. Deleting one removes it from saved meals.
- **My katori** sets the weight of servings measured in bowls and in rotis or chapatis. It applies from then on, not to food already saved.
- Iron is unknown for foods filled in by AI and for custom foods where it was left empty. The diary says how many entries its iron total leaves out.
- **Complete my plate** suggests only INDB dishes whose calories and macros agree. It does not filter by diet (vegetarian and so on), and INDB includes some non-Indian dishes.
- Exercise descriptions and instructions are written manually. Exercise GIFs are optional: put them in `frontend/public/exercises/`, named as `npm run gifs:check` lists them.
- NutriFlow is not medical advice.

## Troubleshooting

| Problem | Cause |
|---|---|
| First request is slow | Neon, or a sleeping host, is waking up |
| `Missing environment value(s)` | Fill in `.env` at the repository root |
| Food search finds nothing | Run `npm run db:import-foods` |
| The planner finds no exercises | Run `npm run db:import-exercises` |
| Errors mentioning a missing column or table | Run `npm run db:migrate` |
| `npm install` fails with `reading 'location'` | Delete `node_modules` and install again |
| `docker build` fails with `invalid file request` | Files are OneDrive placeholders. Build from a folder outside OneDrive |
| `psql` hangs on Windows | Put options before the connection string |
