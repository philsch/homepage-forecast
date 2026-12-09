// Lints the page's scripts in src/ and the Node scripts around them.
import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import globals from "globals";

export default [
  js.configs.recommended,
  {
    plugins: { "@stylistic": stylistic },
    // One space between code and a trailing comment, and nowhere more than one.
    rules: { "@stylistic/no-multi-spaces": "error" },
  },
  // The page's side that touches the DOM.
  { files: ["src/main.js"], languageOptions: { globals: globals.browser } },
  // Functions without side effects: no browser globals, so DOM access fails
  // lint. URLSearchParams exists in browsers and Node alike.
  { files: ["src/forecast.js"], languageOptions: { globals: { URLSearchParams: "readonly" } } },
  { files: ["*.js", "scripts/**", "test/**"], languageOptions: { globals: globals.node } },
];
