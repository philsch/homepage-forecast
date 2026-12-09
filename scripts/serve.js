// Serves a folder on http://localhost:8080 for trying the pages locally:
// `npm run demo` serves src/, so an edit shows after a reload without a build
// (browsers load the module scripts only over HTTP, not from file://);
// `npm run demo -- dist` serves the built pages instead.
// Only this computer can connect, and only files inside the folder are served.
// Like GitHub Pages, "/" serves index.html; the demo is /demo.html.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

const ROOT = resolve(process.argv[2] || "src");
const PORT = Number(process.env.PORT) || 8080;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" };

if (!existsSync(ROOT)) {
  console.error(`${ROOT} does not exist${ROOT.endsWith(sep + "dist") ? "; run npm run build first" : ""}`);
  process.exit(1);
}

createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const file = join(ROOT, path.endsWith("/") ? path + "index.html" : path);
    const type = TYPES[extname(file)];
    if (!file.startsWith(ROOT + sep) || !type) throw new Error("not served");
    const body = await readFile(file);
    response.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" }).end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
  }
}).on("error", (error) => {
  console.error(error.code === "EADDRINUSE" ? `Port ${PORT} is in use; set PORT to use another one` : error.message);
  process.exit(1);
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Serving ${ROOT}\n  demo:   http://localhost:${PORT}/demo.html\n  widget: http://localhost:${PORT}/index.html#lat=52.52&lon=13.405`);
});
