// Serves a folder on http://localhost:8080 for trying the pages locally:
// `npm run demo` serves src/, so an edit shows after a reload without a build
// (browsers load the module scripts only over HTTP, not from file://);
// `npm run demo -- dist` serves the built pages instead.
// Only this computer can connect, and only files inside the folder are served.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

const ROOT = resolve(process.argv[2] || "src");
const PORT = Number(process.env.PORT) || 8080;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" };

createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const file = join(ROOT, path.endsWith("/") ? path + "demo.html" : path);
    const type = TYPES[extname(file)];
    if (!file.startsWith(ROOT + sep) || !type) throw new Error("not served");
    const body = await readFile(file);
    response.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" }).end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
  }
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Serving ${ROOT} on http://localhost:${PORT}/ (the demo; widget alone: /index.html#lat=52.52&lon=13.405)`);
});
