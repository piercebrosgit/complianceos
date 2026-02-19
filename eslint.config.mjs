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
    // Build artifacts / generated files:
    "html-report/**",
    "node_modules/**",
    // Scratch/audit scripts (not part of the project source):
    "parse_lint.js",
    "code_audit.mjs",
  ]),
  // Project-level rule overrides
  {
    rules: {
      // These @eslint-react rules flag common valid React patterns:
      // - setLoading(true) before async fetch inside useEffect is intentional
      // - Math.random() in useMemo([]) for stable per-mount random is valid
      // - Function hoisting (declare fn after effect that calls it) is valid JS
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/immutability": "off",
      "react-hooks/purity": "off",
    },
  },
  // Test file overrides — mocks and stubs legitimately use `any`
  {
    files: ["__tests__/**/*"],
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
]);

export default eslintConfig;
