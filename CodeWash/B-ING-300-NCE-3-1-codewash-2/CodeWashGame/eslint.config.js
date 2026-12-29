import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  globalIgnores(["dist", "release", "electron", "coverage"]),
  {
    files: ["**/*.{js,jsx}"],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: "latest",
        ecmaFeatures: { jsx: true },
        sourceType: "module",
      },
    },
    rules: {
      "no-unused-vars": ["error", { varsIgnorePattern: "^[A-Z_]" }],
    },
  },
  {
    // Translation (TD-24, docs_justif/TRANSLATION.md): a text the player reads comes from the
    // dictionaries (t("key")), never written in a component. Tests may write texts.
    files: ["src/**/*.jsx"],
    ignores: ["src/**/*.test.jsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXText[value=/[A-Za-z]{2,}/]",
          message:
            'Text shown to the player: use t("key") (see docs_justif/TRANSLATION.md).',
        },
        {
          selector:
            "JSXAttribute[name.name=/^(title|alt|aria-label|placeholder)$/] > :matches(Literal, TemplateLiteral)",
          message:
            'Text read by the player or a screen reader: use t("key") (see docs_justif/TRANSLATION.md).',
        },
        {
          selector:
            "JSXAttribute[name.name=/^(title|alt|aria-label|placeholder)$/] > JSXExpressionContainer > :matches(Literal, TemplateLiteral)",
          message:
            'Text read by the player or a screen reader: use t("key") (see docs_justif/TRANSLATION.md).',
        },
      ],
    },
  },
]);
