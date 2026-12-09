// @ts-check
import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";

export default tseslint.config(
  {
    // Only tsc build outputs are ignored; hand-written .js files stay linted
    ignores: [
      "node_modules/**",
      "coverage/**",
      "popup.js",
      "utils/calculator.js",
      "utils/result-view.js",
      "utils/initial-source.js",
      "utils/debounce.js",
      "utils/share-result.js",
      "utils/undo-clear.js",
      "utils/with-timeout.js",
      "vendor/**",
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.ts"],
    languageOptions: {
      globals: {
        ...globals.browser,
        chrome: "readonly",
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/naming-convention": [
        "error",
        { selector: "interface", format: ["PascalCase"], prefix: ["I"] },
        { selector: "typeAlias", format: ["PascalCase"] },
        { selector: "variable", format: ["camelCase", "UPPER_CASE"] },
        { selector: "function", format: ["camelCase"] },
        { selector: "class", format: ["PascalCase"] },
      ],
    },
  },
);
