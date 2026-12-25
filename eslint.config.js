import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores([
    "**/dist",
    "**/cdk.out",
    "**/coverage",
    "**/node_modules",
    "**/test-results",
    "**/playwright-report",
  ]),
  {
    files: ["**/*.{js,mjs,cjs,ts,tsx}"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
  },
  {
    files: ["apps/web/src/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["apps/web/public/**/*.js"],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["infra/**/*.ts", "**/scripts/**", "**/*.config.{js,ts}"],
    languageOptions: { globals: globals.node },
  },
]);
