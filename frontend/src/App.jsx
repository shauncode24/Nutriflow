import React from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import RequireAuth from "./components/ui/RequireAuth";
import { PageError, PageLoading } from "./components/ui/PageStates";
import "./styles/theme.css";
import "./styles/base.css";
import "./styles/common.css";

// Each page is downloaded when first visited, inside the class its stylesheet is scoped to.
const page = (name, load) => async () => {
  const { default: Page } = await load();
  return {
    Component: () => (
      <div className={`page page-${name}`}>
        <Page />
      </div>
    ),
  };
};

const router = createBrowserRouter([
  {
    errorElement: <PageError />,
    HydrateFallback: PageLoading,
    children: [
      { path: "/", lazy: page("landing", () => import("./pages/LandingPage")) },
      { path: "/login", lazy: page("login", () => import("./pages/Login")) },
      {
        element: <RequireAuth />,
        children: [
          { path: "/main", lazy: page("main", () => import("./pages/Main")) },
          { path: "/dietplan", lazy: page("diet", () => import("./pages/DietPlan")) },
          { path: "/insights/:planId", lazy: page("insights", () => import("./pages/Insights")) },
          { path: "/workout", lazy: page("workout", () => import("./pages/Workout")) },
          { path: "/diary", lazy: page("diary", () => import("./pages/Diary")) },
          { path: "/progress", lazy: page("progress", () => import("./pages/Progress")) },
          { path: "/kitchen", lazy: page("kitchen", () => import("./pages/Kitchen")) },
          { path: "/profile", lazy: page("profile", () => import("./pages/Profile")) },
          { path: "/track/:session_id", lazy: page("tracker", () => import("./pages/WorkoutTracker")) },
        ],
      },
      { path: "*", lazy: page("missing", () => import("./pages/NotFound")) },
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
