// Lints the inline <script> in index.html.
import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import html from "eslint-plugin-html";
import globals from "globals";

export default [
  { ignores: ["node_modules/"] },
  js.configs.recommended,
  {
    plugins: { "@stylistic": stylistic },
    // One space between code and a trailing comment, and nowhere more than one.
    rules: { "@stylistic/no-multi-spaces": "error" },
  },
  {
    files: ["**/*.html"],
    plugins: { html },
    languageOptions: { ecmaVersion: "latest", sourceType: "script", globals: globals.browser },
  },
  {
    files: ["**/*.js"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: globals.node },
  },
];
