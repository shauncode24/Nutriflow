# NutriFlow UI revamp plan

**Goal:** redesign every screen so it looks and feels like a finished product, keep NutriFlow's blue identity and every current feature, drive every colour from one theme file, support light and dark mode, and handle errors and loading the same way everywhere.

**Rules for the work** (same as [PLAN.md](PLAN.md))

- Do the phases in order. A phase is finished only when its "Done when" checks pass.
- **Never create a branch.** Work on whichever branch is already checked out.
- **Never commit.** Only the repository owner commits, manually. Leave changes uncommitted and say what changed.
- **End every reply that reports work with a short commit message**, ready to paste.
- End each phase with a handover prompt for a new chat, repeating these rules.
- The current layouts are a list of **what each screen must do**, not how it must look.
- No new endpoints or database changes. The one backend change is additive: see 6.4.
- No controls for features that do not exist.

---

## 1. What is wrong today

| Area | Problem |
|---|---|
| Structure | Screens are stacks of equal boxes. Nothing says what matters most or what to do next |
| Visual style | Four unrelated looks: animated blue gradient (diet), black blocks (insights), grey blocks (workout, tracker), white panels (diary and others) |
| Colour | Hardcoded in 9 stylesheets and 3 components. About a dozen near-identical blues and an off-theme indigo |
| Nutrients | Protein is blue on plan cards and green in charts. In Insights, "low" is green and "high" is red, so low protein looks good |
| Layout | Fixed pixel heights and percentage widths, so content clips or leaves gaps |
| Errors | Red strips styled and placed differently on each screen; raw validator text such as `items.0.quantity: ...` can reach the screen; some failures are silent; few offer a retry |
| Loading | Mostly the word "Loading..."; content jumps when it arrives |
| Deleting | Plans and workouts are deleted in one click |
| Home | The three floating cards are empty |

---

## 2. Design direction

**A calm daily notebook with precise numbers.** Light, quiet surfaces; deep blue for orientation; colour only where it carries meaning; large, confident figures.

| Element | Decision |
|---|---|
| Frame | Side rail on desktop (deep blue in light mode, neutral in dark), bottom tab bar on phones. Pages stay quiet |
| Page header | Plain: title, one line of context, main action on the right. No banner per page |
| Surfaces | Quiet page, cards one step lighter with a 1px border. Shadow only on things that float (menus, dialogs, sticky bars) |
| Hierarchy | One main thing per screen, visibly larger than the rest. No card inside a card inside a card |
| Numbers | Tabular figures, large value with a small unit: **1,420** <sub>kcal</sub> |
| Signature | The **macro bar**: one thin bar split into protein, carbs and fat by calories. It appears on plan cards, meals, days and foods, so nutrition reads the same everywhere |
| Type | Outfit only. 600 for headings and figures, 400 for text; sentence case |
| Shape | 10px controls, 16px cards, pill chips |
| Motion | 160ms fades and colour changes. Only clickable things react to hover |
| Icons | `lucide-react`, one stroke weight. No emoji, no hotlinked images |

---

## 3. Theme

### 3.1 Files

```text
frontend/src/styles/
  theme.css        every colour (light and dark), plus spacing, radius, shadow, type and motion
  base.css         reset, body, headings, links, focus, reduced motion
  components.css   shared components, including error and loading states
  layout.css       app shell, navigation, page header, grids
  pages/*.css      layout for one page only; no colours, no restyled components
```

`common.css` and `Panels.css` are absorbed and deleted.

### 3.2 One blue, used consistently

| Blue | Only used for |
|---|---|
| **Primary** `#2563eb` | Buttons, links, selected state, protein |
| **Deep** `#002b82` | Brand surfaces: the side rail (light mode), sign-in and landing panels |
| **Bright** `#3b82f6` | Stands in for primary as text, icons and chart marks in dark mode, where primary is too dim |
| **Tint** (one per mode) | Background of a selected row or chip |

There are no other blues. Hover, borders and soft fills are mixed from these with `color-mix()`. Headings use the normal text colour, not a blue. A new blue needs a job none of these can do.

### 3.3 Variables

**Palette** variables hold raw values and are used only inside `theme.css`. **Role** variables are the only ones other files may use. Each role is written once, with both modes side by side, using `light-dark(light, dark)`.

```css
:root {
  color-scheme: light dark;              /* follow the device */

  /* ---------- Palette: referenced only in this file ---------- */
  --blue: #2563eb;  --blue-deep: #002b82;  --blue-bright: #3b82f6;
  --blue-wash: #eff6ff;  --blue-shade: #141c2e;

  --white: #ffffff;  --black: #000000;

  --gray-50: #f8fafc;  --gray-100: #f1f5f9;  --gray-200: #e2e8f0;  --gray-300: #cbd5e1;
  --gray-500: #64748b; --gray-600: #475569;  --gray-900: #0f172a;

  --night-950: #0f1115; --night-900: #171a21; --night-800: #20242d; --night-700: #2b303b;
  --night-600: #404756; --night-400: #8b93a3; --night-200: #b4bac6; --night-50: #eceef2;

  --green-800: #166534; --green-400: #4ade80; --green-100: #dcfce7; --green-950: #12291c;
  --amber-800: #92400e; --amber-600: #d97706; --amber-400: #fbbf24;
  --amber-100: #fef3c7; --amber-950: #2e2410;
  --red-800: #991b1b;   --red-700: #b91c1c;   --red-400: #f87171;
  --red-100: #fee2e2;   --red-950: #321719;

  /* ---------- Roles: light, dark ---------- */
  --color-page:           light-dark(var(--gray-50),  var(--night-950));
  --color-surface:        light-dark(var(--white),    var(--night-900));
  --color-surface-muted:  light-dark(var(--gray-100), var(--night-800));
  --color-selected:       light-dark(var(--blue-wash), var(--blue-shade));

  --color-text:           light-dark(var(--gray-900), var(--night-50));
  --color-text-secondary: light-dark(var(--gray-600), var(--night-200));
  --color-text-muted:     light-dark(var(--gray-500), var(--night-400));
  --color-text-on-brand:  var(--white);
  --color-text-on-brand-muted: color-mix(in srgb, var(--white) 75%, transparent);

  --color-border:         light-dark(var(--gray-200), var(--night-700));
  --color-border-strong:  light-dark(var(--gray-300), var(--night-600));

  --color-primary:        var(--blue);        /* filled buttons, white text, both modes */
  --color-primary-hover:  color-mix(in srgb, var(--blue) 85%, var(--black));
  --color-accent:         light-dark(var(--blue), var(--blue-bright));  /* links, icons, marks */
  --color-accent-border:  color-mix(in srgb, var(--color-accent) 40%, transparent);
  --color-nav:            light-dark(var(--blue-deep), var(--night-900));
  --color-focus:          light-dark(var(--amber-600), var(--amber-400));

  --color-success:        light-dark(var(--green-800), var(--green-400));
  --color-success-soft:   light-dark(var(--green-100), var(--green-950));
  --color-warning:        light-dark(var(--amber-800), var(--amber-400));
  --color-warning-soft:   light-dark(var(--amber-100), var(--amber-950));
  --color-danger:         light-dark(var(--red-700),   var(--red-400));
  --color-danger-soft:    light-dark(var(--red-100),   var(--red-950));
  --color-danger-fill:    var(--red-700);     /* delete buttons, white text */
  --color-danger-hover:   var(--red-800);

  /* One colour per nutrient, on every screen and chart */
  --color-calories: light-dark(#4a3aa7, #9085e9);
  --color-protein:  var(--color-accent);
  --color-carbs:    light-dark(#eb6834, #d95926);
  --color-fat:      light-dark(#1baf7a, #199e70);
  --color-fibre:    light-dark(#008300, #3fae3f);
  --color-iron:     light-dark(#8a5a44, #c08a70);
  /* Soft fills, where needed: color-mix(in srgb, var(--color-carbs) 12%, var(--color-surface)) */

  --color-chart-series:   var(--color-accent);
  --color-chart-axis:     var(--color-text-secondary);
  --color-chart-grid:     var(--color-border);
  --color-track:          var(--color-border);        /* unfilled part of bars and rings */
  --color-skeleton:       var(--color-border);
  --color-skeleton-shine: var(--color-surface-muted);
  --color-media:          var(--white);               /* behind exercise GIFs in both modes */

  --color-overlay:        color-mix(in srgb, var(--black) 55%, transparent);
  --color-glass:          color-mix(in srgb, var(--white) 12%, transparent);
  --color-shadow:         light-dark(rgb(15 23 42 / 0.12), rgb(0 0 0 / 0.45));

  --gradient-brand: linear-gradient(135deg, var(--blue-deep), var(--blue));

  /* ---------- Scales ---------- */
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
  --space-5: 24px; --space-6: 32px; --space-7: 48px; --space-8: 64px;

  --radius-sm: 6px; --radius-md: 10px; --radius-lg: 16px; --radius-pill: 999px;

  --shadow-float: 0 8px 24px var(--color-shadow);
  --shadow-dialog: 0 20px 48px var(--color-shadow);

  --font-body: "Outfit", system-ui, sans-serif;
  --text-xs: 0.75rem; --text-sm: 0.875rem; --text-md: 1rem;
  --text-lg: 1.25rem; --text-xl: 1.75rem;  --text-figure: clamp(2.25rem, 5vw, 3.25rem);

  --control-height: 42px;
  --content-width: 1140px;
  --rail-width: 232px;
  --tabbar-height: 64px;

  --ease: 160ms ease;
  --z-nav: 10; --z-menu: 20; --z-dialog: 40; --z-toast: 50;
}

:root[data-theme="light"] { color-scheme: light; }
:root[data-theme="dark"]  { color-scheme: dark; }
```

The nutrient colours passed a colour-blindness separation check on both card colours. Light-mode fat green is faint on white (2.8:1), so charts always have labels or a table, and it is never text.

### 3.4 Dark mode

- **Three choices:** System (default), Light, Dark.
- **Where:** the name menu in the rail, the "More" sheet on phones, Profile under "Appearance", and a small toggle on sign-in and landing.
- **Remembering it:** `localStorage` (`nutriflow.theme`), per device. No backend change. Other open tabs follow.
- **No flash on load:** `public/theme-init.js`, loaded in `<head>` before the app, sets `data-theme`. It must be a file: the server's security policy blocks inline scripts.
- **Following along:** native controls follow `color-scheme`; the browser's `theme-color` is set from the computed page colour.
- **Dark is designed, not inverted:** neutral dark surfaces (not navy), lighter surfaces for things that sit higher, borders instead of shadows, and its own nutrient steps.
- **Images:** exercise GIFs have white backgrounds, so they sit on a white tile.
- `light-dark()` needs Chrome 123, Safari 17.5 or Firefox 120 and later.

### 3.5 Rules and enforcement

- No hex, `rgb()`, `hsl()` or named colour outside `theme.css` (`transparent`, `currentColor`, `inherit` allowed). Variants use `color-mix()` on a role.
- Nothing outside `theme.css` checks which mode is active.
- `stylelint` and an ESLint rule reject colour literals in CSS and JSX under `npm run lint`.
- Charts pass variables as strings (`fill="var(--color-protein)"`); confirm in Chrome, Firefox and Safari, including after switching mode.
- Only exception: `theme_color` in `manifest.json`.
- Breakpoints (not possible as variables): 600px and 960px only.

---

## 4. Shared components (`components/ui/`)

| Component | Purpose |
|---|---|
| `AppShell`, `SideRail`, `TabBar` | Frame for signed-in pages |
| `PageHeader` | Title, context line, actions |
| `Button`, `IconButton` | `primary`, `secondary`, `ghost`, `danger`; `pending` state; icon buttons need a label and have a 40px target |
| `Field`, `NumberStepper`, `Chips`, `Tabs` | Inputs with label, hint and error |
| `Card`, `ListRow` | The two containers. Lists are rows with dividers, not stacks of boxes |
| `MacroBar`, `CalorieRing`, `NutrientMeter`, `Figure` | All nutrition display |
| `ConfirmDialog` | Native `<dialog>`; replaces `window.confirm` |
| `Sheet` | Side panel on desktop, bottom sheet on phones (add food, exercise picker, More) |
| `DateStepper`, `WeekStrip` | Moving between days |
| `ThemeSwitch` | System, Light, Dark |
| `Toast`, `EmptyState` | Success messages; empty lists with a next step |

---

## 5. Loading states

One set of rules, one set of parts (`components/ui/loading/`, one `index.js`).

| Part | When |
|---|---|
| `RouteProgress` | Thin bar at the top while a page's code downloads |
| `Skeleton` (`SkeletonText`, `SkeletonCard`, `SkeletonRow`, `SkeletonChart`, `SkeletonFigure`) | First load of a section; same size and shape as what replaces it |
| `Refreshing` | Reloading data already shown: keep it, dim slightly, show a thin bar. Never blank the screen |
| `Button pending` | Spinner inside the button, same width, label "Saving", "Adding", "Deleting"; cannot be pressed twice |
| `RowPending` | The row or card being deleted or changed fades and locks, not the whole list |
| `SearchSpinner` | Inside the search box while suggestions or a food lookup run |
| `LongWait` | Insights and slow lookups: says what is happening and that it can take up to a minute, with a way back. No fake progress bar |

**Behaviour**

- Show nothing for the first 200ms, so fast responses do not flash. Once shown, keep a skeleton at least 300ms.
- After 8 seconds add "This is taking longer than usual".
- Loading regions set `aria-busy`; shimmer stops under reduced motion.
- Changing day or period keeps the old data until the new data arrives.

**Plumbing:** `useLoad` returns `{ data, error, loading, refreshing, reload }`. A new `useAction` returns `{ run, pending, error, reset }` and replaces the hand-written `status` objects in Profile, Progress, Kitchen, Diary and the workout hooks.

---

## 6. Errors

### 6.1 One translator

`utils/errors.js` turns any failure into one shape, and nothing else reads axios errors:

```js
toAppError(error, context) -> { kind, title, message, field, retryable }
```

| Kind | Cause | What the person sees | Retry |
|---|---|---|---|
| `offline` | No connection | "You're offline. Check your connection." | Yes, and automatically on reconnect |
| `timeout` | No answer in time | "That took too long." | Yes |
| `validation` | 400 | The problem, beside the field | No |
| `session` | 401 | Sent to sign in: "Please sign in again." | No |
| `not_found` | 404 | "This no longer exists." and a way back | No |
| `rate_limit` | 429 | "Too many requests. Wait a few minutes." | Later |
| `unavailable` | 502, 503 | The server's sentence, such as the analysis message | Yes |
| `server` | 500 or unknown | "Something went wrong on our side." | Yes |

Server messages written for people are shown as they are. Status codes, stack traces and validator paths never are.

### 6.2 The display bundle (`components/ui/errors/`, one `index.js`)

All share one look: icon, short title, one sentence, optional action, `--color-danger` on `--color-danger-soft`.

| Component | Where | Example |
|---|---|---|
| `FieldError` | Under an input, which is outlined and linked to it | Quantity out of range |
| `FormAlert` | Above a form's submit button | Save failed |
| `SectionError` | In place of a card's content, with "Try again" | Diary day did not load |
| `PageError` | Whole page, with retry and home | Plan not found, crash |
| `ErrorToast` | Action with no fixed place; stays until dismissed, may offer retry | Delete failed |
| `OfflineBanner` | Top of the app while offline | |
| `ErrorBoundary` | Wraps each page and each chart, so one crash does not blank the app | |

### 6.3 Behaviour

- One error, one place. Show it closest to what caused it.
- A failure never clears what was typed or what was already on screen.
- Editing the field clears its error. A new attempt clears the form's error.
- Focus moves to the first invalid field; alerts are announced to screen readers.
- Check required fields and ranges in the browser first, with the server's limits.
- Fill the silent gaps: saved meals and plans in Diary, saved meals in the plan editor, and food search show a small "Couldn't load. Try again" instead of nothing.
- A missing exercise GIF stays a quiet placeholder.
- Keep tracker entries in `sessionStorage`, so an expired session does not lose them (the plan editor already keeps its draft).

### 6.4 Supporting changes

- `api/client.js`: 20 second default timeout; 90 seconds for insights and food lookup.
- `backend/src/middleware/validate.js`: add `field` to the existing response (`{ error, field }`), so the frontend can put the message under the right input and name it in plain words. Add a test.

---

## 7. Screens

### 7.1 App frame

```text
Desktop                              Phone
┌──────────┬───────────────────┐     ┌──────────────────────┐
│ NutriFlow│ Page title  [Act] │     │ Page title     [Act] │
│          │                   │     │                      │
│ Today    │                   │     │      content         │
│ Diary    │      content      │     │                      │
│ PLAN     │                   │     ├──────────────────────┤
│ Diet     │                   │     │Today Diary Diet Work │
│ Workouts │                   │     │                 More │
│ YOU      │                   │     └──────────────────────┘
│ Progress │                   │
│ Kitchen  │                   │     "More" opens a sheet:
│ ◯ name ▾ │                   │     Progress, Kitchen,
└──────────┴───────────────────┘     Profile, theme, Sign out
```

Home is renamed **Today**. The rail's name menu holds Profile, Appearance and Sign out. A "Skip to content" link comes first.

### 7.2 Today (was Home)

```text
Good evening, Asha · Sunday 13 December
┌───────────────────────────────┬───────────────────────┐
│   ◯ ring      680 kcal left   │ Today's workout       │
│               1,420 of 2,100  │ Push · Chest, Triceps │
│ Protein ▓▓▓▓░░  Carbs ▓▓▓░░░  │ [ Start workout ]     │
│ Fat     ▓▓░░░░  Fibre ▓░░░░░  ├───────────────────────┤
├───────────────────────────────┤ Weight  61.5 kg  ╱╲╱  │
│ Breakfast  420 kcal        +  │ −0.8 kg in 30 days    │
│ Lunch      610 kcal        +  │ [ Log weight ]        │
│ Snack      not logged      +  │                       │
│ Dinner     not logged      +  │                       │
└───────────────────────────────┴───────────────────────┘
```

- A real dashboard replaces the hero, the empty floating cards, the two promo cards and the typewriter.
- One short greeting stays. **Calories left** is the largest thing on screen.
- "+" opens Diary with that meal ready and the search focused.
- Data comes from the existing diary, progress and workout endpoints. Each card loads, fails and empties on its own.
- No profile: the ring shows eaten calories with "Set targets". No workout today: "Rest day".

### 7.3 Food diary

```text
Diary                                        [‹] 13 Dec [›] [Today]
 M    T    W    T    F    S    S         ← week strip, dot = logged
┌ Breakfast ───────── 420 kcal ──── + ┐  ┌ sticky ──────────────┐
│ Poha        1 bowl   270   ▬▬▬  ✎ 🗑 │  │     ◯ 1,420 / 2,100  │
│ Chai        1 cup    150   ▬▬▬  ✎ 🗑 │  │ Protein  52 / 90 g ▓▓│
├ Lunch ───────────── 610 kcal ──── + ┤  │ Carbs …  Fat …       │
│ …                                   │  │ Fibre …  Iron …      │
├ Snack ──────────── + Add a snack    ┤  ├ Complete my plate ───┤
├ Dinner ─────────── + Add dinner     ┤  │ [Protein][Fibre][Iron]│
└─────────────────────────────────────┘  │ Dal  9 g · 180   [+] │
                                         └──────────────────────┘
```

- The day is one timeline of four meals. Adding happens **inside the meal**, so there is no separate meal dropdown.
- "+" opens the composer in place: a large search box, then quantity and unit, then Add. Tabs: **Search**, **Saved meal**, **Copy a plan** (copies that meal).
- The composer stays open after adding, so several foods go in quickly; Escape closes it.
- The meal for the current time of day is open on arrival.
- Over target is stated in words ("120 over"), not colour alone.
- Phone: summary becomes a compact bar under the date; Complete my plate moves below the meals.
- **←** and **→** change day when no field is focused.

### 7.4 Diet plans: list

```text
Diet plans · 3 plans                              [ + New plan ]
┌ Weekday ──────────┐ ┌ Weekend ──────────┐ ┌ + New plan ─────┐
│ 1,980 kcal        │ │ 2,240 kcal        │ │                 │
│ ▬▬▬▬▬▬▬▬▬ (macro) │ │ ▬▬▬▬▬▬▬▬▬         │ │                 │
│ P 92  C 240  F 61 │ │ P 80  C 300  F 70 │ │                 │
│ 4 Dec    ✎  🗑    │ │ 1 Dec    ✎  🗑    │ │                 │
└───────────────────┘ └───────────────────┘ └─────────────────┘
```

- Calories are the headline; the macro bar makes plans comparable at a glance.
- The card opens insights (also a visible "Insights" link). Delete asks first.
- A restored unsaved draft appears as a banner: "Unsaved plan: Resume · Discard".

### 7.5 Diet plans: editor

```text
← Plans    [ Weekday____________ ]                    [Cancel] [Save]
┌ Breakfast ─────── 420 kcal · ▬▬▬ ┐   ┌ sticky ─────────────┐
│ food rows …                      │   │ 1,980 kcal          │
│ [ Search foods…   ] [1][bowl][Add]│   │ donut: P / C / F    │
│ Add a saved meal ▾               │   │ vs your targets     │
├ Lunch ───────────────────────────┤   │ Breakfast  420      │
│ …                                │   │ Lunch      610      │
└──────────────────────────────────┘   └─────────────────────┘
```

- A focused workspace: one column of meals instead of a 2×2 grid of scrolling boxes.
- Name is an editable title; Save and Cancel are always visible.
- Search comes first, then quantity and unit (the unit depends on the food).
- Estimated foods carry a badge with "Looks wrong" in its menu.
- **Ctrl+Enter** saves; Cancel asks first if something changed.
- Phone: totals and Save sit in a bottom bar.

### 7.6 Insights

A readable report in a narrow column, not a wall of boxes.

```text
← Plans
Weekday                                    [ Diet rating: Yellow ]
1,980 kcal · P 92 · C 240 · F 61
① Good protein at lunch   ② Carbs are high   ③ Add vegetables
Levels:  Protein Low ▮▯▯   Carbs High ▮▮▮   Fat Medium ▮▮▯
┌ Where the energy comes from ┐ ┌ Calories by meal ┐
│ donut + values              │ │ stacked macros   │
└─────────────────────────────┘ └──────────────────┘
Breakfast  420 kcal
  foods table                   │ what the analysis says
What to change
  1. …   2. …   3. …
```

- The rating and three findings come first; detail follows.
- Level meters in nutrient colours replace the traffic-light dots, so "low" no longer reads as "good".
- The two bar charts merge into one stacked "calories by meal" chart; one legend per chart; table view for each.
- Each meal shows its foods beside its note. Empty meals are one muted line.
- `LongWait` with report-shaped skeletons during analysis.

### 7.7 Workouts: list

```text
Workouts                                        [ + New workout ]
Mon      Tue    Wed     Thu    Fri     Sat    Sun
Push     Pull   Rest    Push   Legs    Rest   Rest      ← your week
┌ Push ─────────────────────────────┐ ┌ Pull ───────────────┐
│ Mon · Thu   Chest, Triceps        │ │ Tue   Back, Biceps  │
│ 8 exercises                       │ │ 6 exercises         │
│ [ Track ]   Edit   🗑              │ │ [ Track ]  Edit 🗑   │
└───────────────────────────────────┘ └─────────────────────┘
```

- The week strip answers "what do I train today"; today is highlighted.
- Days, body parts and counts come from the existing per-workout endpoint, loaded after the names so cards appear at once.
- Delete asks first.

### 7.8 Workouts: planner

```text
← Workouts   [ Workout name________ ]               [Cancel] [Save]
Days:  (Mon) (Tue) (Wed) (Thu) (Fri) (Sat) (Sun)
┌ Monday ──────────────────────────────────────────────┐
│ (Chest ✓)(Back)(Shoulders)(Biceps)(Triceps ✓)(Legs)… │
│ Bench press    sets [−3+]   reps [10][8][8]        🗑 │
│ Dips           sets [−3+]   reps [12][10][10]      🗑 │
│ [ + Add exercises ]                                  │
└──────────────────────────────────────────────────────┘
```

- Organised **by day**: body parts, exercises and sets sit together. No separate steps, no day/muscle dropdowns, no duplicate "review" list.
- "Add exercises" opens a `Sheet` for that day: body-part chips, search with result count, GIF cards, Add changes to ✓ Added. It stays open for several picks.
- Sets stepper and rep boxes; **Enter** jumps to the next rep box.
- Sticky bar states what is missing ("Name the workout").

### 7.9 Workout tracker

```text
← Push                        [‹] Mon 14 Dec [›] [Today]
▓▓▓▓▓▓░░░░░░  6 of 12 sets
┌ [gif] Bench press · Chest            How to ▾ ┐
│ Best: 22.5 kg × 8                             │
│ Set  Target   Weight (kg)   Reps   ✓          │
│  1     10     [ 20 ]        [10]   ✓          │
│  2      8     [    ]        [  ]              │
└───────────────────────────────────────────────┘
                                   [ Save workout ]
```

- Built for one hand in a gym: 48px inputs, numeric keypad, sticky Save.
- A set ticks itself when weight and reps are filled. "Best" comes from existing personal records.
- How to: GIF and numbered steps.
- **Enter** moves to the next box, and saves on the last. **Ctrl+Enter** saves from anywhere.
- Changing day with unsaved values asks first. Rest day shows a proper empty state.

### 7.10 Progress

```text
Progress                                    (30 d) (90 d) (1 y)
[ 61.5 kg ] [ −0.8 kg change ] [ 1,940 avg kcal ] [ 12 lifting days ]
┌ Weight ───────────────────────── [ Log weight ] ┐
│ large line chart                                │
└─────────────────────────────────────────────────┘
┌ Calories vs target ┐  ┌ Training volume ┐
Personal records (table)
```

- Headline figures first, weight as the main chart.
- "Log weight" opens a small form; history and delete sit under the chart.

### 7.11 Kitchen

```text
Kitchen      [ My foods ]  [ Saved meals ]  [ My sizes ]
[ Search my foods ]                               [ + New food ]
Laddoo      per laddoo   180 kcal  ▬▬▬                  ✎ 🗑
Sprouts     per 100 g    110 kcal  ▬▬▬                  ✎ 🗑
```

- Lists first; forms open in a `Sheet`, not permanently on the page.
- Food form in groups: name, serving, nutrients; optional fields marked.
- Saved meal form shows a running total while foods are added.
- "My sizes" (katori): two large inputs with a bowl and a roti icon.
- The open tab is kept in the address. Filtering the list happens in the browser.

### 7.12 Profile

```text
┌ About you ──────────────┐  ┌ Your daily targets ────┐
│ Sex   (Female)(Male)    │  │ 2,100 kcal             │
│ Age   [30 years]        │  │ ▬▬▬▬▬▬ P · C · F       │
│ Height [160 cm] Weight  │  │ Protein 90 g …         │
│ Activity  radio cards   │  │ How this is worked out │
│ Goal  (Lose)(Stay)(Gain)│  └────────────────────────┘
└─────────────────────────┘
```

- Save appears in a sticky bar only when something changed.
- Activity options are readable cards instead of a long dropdown.
- An **Appearance** card holds the theme choice; it applies at once, without Save.

### 7.13 Sign in and sign up

- Split screen: brand gradient panel with one line about the product and a real macro card; form on the plain side. Phone: form only, under a short brand header.
- Show/hide password, "at least 8 characters" hint, live match check, username focused, errors through the bundle.
- `/login?mode=signup` opens sign-up. After sign-up the username stays filled.

### 7.14 Landing

- Hero: headline, one sentence, **Get started** and **Sign in**, beside the **real product** (the calorie ring and meal list built from the app's components with sample figures) instead of a stock photo.
- Three sections, one feature each, each showing its real component: diet plan card, workout day, progress chart.
- Closing call to action and a one-line footer. No hotlinked images or icons.

### 7.15 Not found and crash

`PageError` and `EmptyState` layouts inside the app frame, with a way back to Today.

---

## 8. Keyboard and small interactions

| Action | Behaviour |
|---|---|
| Enter in a field | Runs that section's main button, including fields outside a form today (saved meal name, meal and plan pickers) |
| Enter / Space on a button | Activates it; every control is a real `button` or `a` |
| Escape | Closes a sheet, dialog, menu or suggestion list; cancels an inline edit |
| Arrow keys | Move through suggestions, chips and tabs |
| Opening a form or sheet | Focuses the first field; closing returns focus to the opener |
| After adding a food | Cursor returns to search |
| Unsaved input | Ask before leaving (planner, tracker, plan editor, profile) |
| Deleting | Confirm plans, workouts, saved meals and own foods, with **Cancel** focused. Diary entries and weights delete at once |
| Page change | Scroll to top; set tab title ("Diary · NutriFlow") |
| Number fields | Numeric keypad; mouse wheel does not change values |
| Reduced motion | Animation and shimmer off |

---

## 9. Phases

| Phase | Work | Done when |
|---|---|---|
| **1. Theme** | Theme and base files, replace every colour, dark mode and `theme-init.js`, lint rules, drop unused fonts | Lint fails on a new hardcoded colour; editing `--blue` changes the app; both modes readable with no flash on reload |
| **2. Foundations** | Shared components, app frame, loading bundle, error bundle, `useAction`, `validate.js` change, unit tests for `toAppError` | Every screen uses the new frame, loading and errors; no `window.confirm`; no raw "Loading..." text |
| **3. Today and Diary** | 7.2, 7.3 | A day can be logged by keyboard alone |
| **4. Diet plans and Insights** | 7.4 to 7.6 | No fixed heights; one colour per nutrient |
| **5. Workouts and Tracker** | 7.7 to 7.9 | A workout can be created and logged by keyboard |
| **6. Progress, Kitchen, Profile** | 7.10 to 7.12 | All three work at 320px |
| **7. Public pages** | 7.13 to 7.15 | No outside images remain |
| **8. Final pass** | Contrast in both modes, keyboard, reduced motion, 320 / 768 / 1280px review, dead CSS, README | All tests pass; screenshots of every screen reviewed |

### After every phase

- `npm run lint`, `npm test`, `npm run test:e2e`.
- Screenshot each changed screen at 320px and 1280px, in light and dark, and fix what looks off before calling it done.
- For each changed screen, force the slow, failed, offline and empty cases and look at them.

### Tests the redesign changes

Keep button, link and form names where the control still exists. These change on purpose and are updated in the same phase:

- Diary: no meal dropdown; adding happens inside a meal. `journey.spec.js` is rewritten for this part.
- Workout planner: no `#day` / `#muscle` dropdowns; muscle chips and the exercise sheet.
- Kitchen: tabs, so headings such as "My katori" are reached by opening a tab.
- Phone layout: Sign out is inside "More".
- Plan editor: the `✏️` button becomes "Edit {food}"; the unit test that picks fields by position is updated.
- Deletes need a confirm step in the app, not a browser dialog.

---

## 10. Decisions for the owner

Each has a default that the work follows unless changed.

| Question | Default |
|---|---|
| Side rail and bottom tabs instead of the top bar? | Yes |
| Replace the Home hero, typewriter and motivational headlines with the Today dashboard? | Yes, keeping one short greeting |
| Organise the workout planner by day? | Yes |
| Add `lucide-react`? | Yes |
| Theme on first visit? | Follow the device |
