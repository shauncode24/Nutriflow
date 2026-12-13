import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { watchTheme } from "./utils/theme";

watchTheme();

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
