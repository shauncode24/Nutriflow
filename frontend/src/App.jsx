import React, { useEffect } from "react";
import { createBrowserRouter, Outlet, RouterProvider, ScrollRestoration, useMatches } from "react-router-dom";
import AppShell from "./components/ui/AppShell";
import RequireAuth from "./components/ui/RequireAuth";
import Toaster from "./components/ui/Toaster";
import { RouteError } from "./components/ui/errors";
import { PageLoading, RouteProgress } from "./components/ui/loading";
import "./styles/theme.css";
import "./styles/base.css";
import "./styles/components.css";
import "./styles/layout.css";

// Each page is downloaded when first visited, inside the class its stylesheet is scoped to.
const page = (path, name, title, load) => ({
  path,
  handle: { title },
  errorElement: <RouteError />,
  lazy: async () => {
    const { default: Page } = await load();
    return {
      Component: () => (
        <div className={`page page-${name}`}>
          <Page />
        </div>
      ),
    };
  },
});

// What every page shares: the tab title, the download bar, messages and scrolling to the top.
function Root() {
  const title = useMatches().at(-1)?.handle?.title;
  useEffect(() => {
    document.title = title ? `${title} · NutriFlow` : "NutriFlow";
  }, [title]);

  return (
    <>
      <RouteProgress />
      <Outlet />
      <Toaster />
      <ScrollRestoration />
    </>
  );
}

const router = createBrowserRouter([
  {
    element: <Root />,
    errorElement: <RouteError />,
    HydrateFallback: PageLoading,
    children: [
      page("/", "landing", null, () => import("./pages/LandingPage")),
      page("/login", "login", "Sign in", () => import("./pages/Login")),
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppShell />,
            children: [
              page("/main", "main", "Today", () => import("./pages/Main")),
              page("/dietplan", "diet", "Diet plans", () => import("./pages/DietPlan")),
              page("/insights/:planId", "insights", "Insights", () => import("./pages/Insights")),
              page("/workout", "workout", "Workouts", () => import("./pages/Workout")),
              page("/diary", "diary", "Diary", () => import("./pages/Diary")),
              page("/progress", "progress", "Progress", () => import("./pages/Progress")),
              page("/kitchen", "kitchen", "Kitchen", () => import("./pages/Kitchen")),
              page("/profile", "profile", "Profile", () => import("./pages/Profile")),
              page("/track/:session_id", "tracker", "Track workout", () => import("./pages/WorkoutTracker")),
            ],
          },
        ],
      },
      page("*", "missing", "Page not found", () => import("./pages/NotFound")),
    ],
  },
]);

function App() {
  return (
    <React.StrictMode>
      <RouterProvider router={router} />
    </React.StrictMode>
  );
}

export default App;
