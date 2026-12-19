// Local preview of dist/. It exists only so previewing needs no dependency; not for deployment.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { DIST_DIR } from "./lib/paths.ts";
import { contentType, resolveRequest } from "./lib/site-serve.ts";

const mount = process.env.SITE_MOUNT ?? "/";
const port = Number(process.env.PORT ?? 8080);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`PORT must be a number from 1 to 65535, got "${process.env.PORT}"`);
  process.exit(1);
}

const server = createServer(async (request, response) => {
  const url = request.url ?? "/";
  if (!url.startsWith(mount)) {
    response.writeHead(404).end("not found");
    return;
  }
  const file = resolveRequest(DIST_DIR, "/" + url.slice(mount.length));
  if (file === null) {
    response.writeHead(403).end("forbidden");
    return;
  }
  try {
    const body = await readFile(file);
    response.writeHead(200, { "content-type": contentType(file) }).end(body);
  } catch {
    response.writeHead(404).end("not found");
  }
});

server.on("error", (err: NodeJS.ErrnoException) => {
  const reason = err.code === "EADDRINUSE" ? `port ${port} is already in use; set PORT to another port` : err.message;
  console.error(`can't serve: ${reason}`);
  process.exit(1);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`serving ${DIST_DIR} at http://127.0.0.1:${port}${mount} (run npm run site:build first)`);
});
