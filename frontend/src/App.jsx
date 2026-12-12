import React from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import RequireAuth from "./components/ui/RequireAuth";
import Login from "./pages/Login";
import DietPlan from "./pages/DietPlan";
import Main from "./pages/Main";
import Insights from "./pages/Insights";
import Workout from "./pages/Workout";
import WorkoutTracker from "./pages/WorkoutTracker";
import LandingPage from "./pages/LandingPage";
import NotFound from "./pages/NotFound";
import "./styles/common.css";

const router = createBrowserRouter([
  { path: "/", element: <LandingPage /> },
  { path: "/login", element: <Login /> },
  {
    element: <RequireAuth />,
    children: [
      { path: "/main", element: <Main /> },
      { path: "/dietplan", element: <DietPlan /> },
      { path: "/insights/:planId", element: <Insights /> },
      { path: "/workout", element: <Workout /> },
      { path: "/track/:session_id", element: <WorkoutTracker /> },
    ],
  },
  { path: "*", element: <NotFound /> },
]);

function App() {
  return (
    <React.StrictMode>
      <RouterProvider router={router} />
    </React.StrictMode>
  );
}

export default App;
