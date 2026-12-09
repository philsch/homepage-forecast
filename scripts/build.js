// Builds dist/index.html: src/index.html with src/main.js and its imports
// bundled and inlined, so the page stays a single file to host or copy.
// Rollup keeps the comments, so the built page is as readable as the source.
// Also copies the demo page, src/demo.html, which frames index.html.
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { rollup } from "rollup";

const TAG = '<script type="module" src="main.js"></script>';

/**
 * Bundles src/main.js into one script that runs without imports.
 * @returns {Promise<string>} The script's code.
 */
async function bundle() {
  const build = await rollup({ input: "src/main.js" });
  const { output } = await build.generate({ format: "iife" });
  await build.close();
  return output[0].code;
}

const [html, code] = await Promise.all([readFile("src/index.html", "utf8"), bundle()]);
if (html.split(TAG).length !== 2) throw new Error(`src/index.html must contain ${TAG} exactly once`);
// Inside an inline <script>, "</script" ends it early, and "<!--" lets a later
// "<script" stop the real "</script>" from ending it. "<script" alone is fine.
if (/<\/script|<!--/i.test(code)) throw new Error("The script must not contain </script or <!--");
await mkdir("dist", { recursive: true });
// A function as replacement, so "$" in the code is not read as a pattern.
await writeFile("dist/index.html", html.replace(TAG, () => `<script>\n${code}</script>`));
await copyFile("src/demo.html", "dist/demo.html");
console.log("Built dist/index.html and dist/demo.html");
