import js from "@eslint/js";
import globals from "globals";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";

// Colours live in frontend/src/styles/theme.css; code refers to them as var(--color-…).
const COLOUR_CODE =
  "/#[0-9a-fA-F]{3}([0-9a-fA-F]{3}([0-9a-fA-F]{2})?)?(?![-\\w])|\\b(rgb|rgba|hsl|hsla)\\(/";
const COLOUR_NAME =
  "/^(white|black|red|green|blue|yellow|orange|purple|pink|gr[ae]y)$/i";
const useTheme = "Use a colour variable from theme.css.";
const noColourLiterals = [
  { selector: `Literal[value=${COLOUR_CODE}]`, message: useTheme },
  { selector: `TemplateElement[value.raw=${COLOUR_CODE}]`, message: useTheme },
  {
    selector: `JSXAttribute[name.name=/^(fill|stroke|color|stopColor)$/] > Literal[value=${COLOUR_NAME}]`,
    message: useTheme,
  },
  {
    selector: `Property[key.name=/(color|background|fill|stroke|border|shadow)/i] Literal[value=${COLOUR_NAME}]`,
    message: useTheme,
  },
  {
    selector: `ReturnStatement > Literal[value=${COLOUR_NAME}]`,
    message: useTheme,
  },
];

export default [
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "data/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  js.configs.recommended,
  {
    rules: { "no-unused-vars": ["error", { ignoreRestSiblings: true }] },
  },
  {
    files: [
      "backend/**/*.js",
      "db/**/*.js",
      "e2e/**/*.js",
      "*.js",
      "frontend/*.config.js",
    ],
    languageOptions: { globals: globals.node },
  },
  {
    // Functions passed to the page run in the browser.
    files: ["e2e/**/*.spec.js"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    files: ["frontend/public/**/*.js"],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["frontend/{src,test}/**/*.{js,jsx}"],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { react, "react-hooks": reactHooks },
    rules: {
      "react/jsx-uses-vars": "error",
      "react/jsx-uses-react": "error",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      "no-restricted-syntax": ["error", ...noColourLiterals],
    },
  },
  {
    files: ["frontend/test/**"],
    rules: { "no-restricted-syntax": "off" },
  },
];
