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
  ]),
  // These verification and evidence scripts are CommonJS on purpose: Metro loads
  // metro.config.js with require, and the others are run with node as .js/.cjs.
  {
    files: [
      "docs/design-v7-clean/phase-10/native-evidence/harness/metro.config.js",
      "docs/design-v7-clean/phase-10/native-evidence/harness/mock-api.js",
      "docs/design-v7-clean/phase-10/native-evidence/harness/serve.js",
      "docs/design-v7-clean/rc2/copy/text-only-diff-check.js",
      "scripts/creative-review/media-check.cjs",
      "scripts/creative-review/replay-check.cjs",
    ],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },
]);

export default eslintConfig;
