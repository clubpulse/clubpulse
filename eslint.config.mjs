import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Separate Expo app with its own package.json (also excluded in tsconfig.json)
    "expo/**",
    // Authenticated Playwright project for the isolated test environment (its own package)
    "e2e/**",
  ]),
]);

export default eslintConfig;
