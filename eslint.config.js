// Lints the page's scripts in src/ and the Node scripts around them.
import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import globals from "globals";

export default [
  { ignores: ["node_modules/", "dist/"] },
  js.configs.recommended,
  {
    plugins: { "@stylistic": stylistic },
    // One space between code and a trailing comment, and nowhere more than one.
    rules: { "@stylistic/no-multi-spaces": "error" },
  },
  {
    files: ["**/*.js"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module" },
  },
  { files: ["src/**/*.js"], languageOptions: { globals: globals.browser } },
  { ignores: ["src/**"], languageOptions: { globals: globals.node } },
];
