import { extname, resolve, sep } from "node:path";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  // NOTICE and LICENSE have no extension.
  "": "text/plain; charset=utf-8",
};

/**
 * Maps a request path to a file inside `root`, serving `index.html` for directory paths.
 * @param urlPath request target as received, possibly percent-encoded and with a query
 * @returns the file path, or null when the path is malformed or resolves outside `root`
 */
export function resolveRequest(root: string, urlPath: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath.split("?")[0] ?? "");
  } catch {
    return null;
  }
  if (decoded.includes("\0")) {
    return null;
  }
  const withIndex = decoded.endsWith("/") ? `${decoded}index.html` : decoded;
  const base = resolve(root);
  const file = resolve(base, `.${withIndex}`);
  if (!file.startsWith(base + sep)) {
    return null;
  }
  return file;
}

/**
 * Returns the Content-Type header value for a served file.
 */
export function contentType(file: string): string {
  return TYPES[extname(file)] ?? "application/octet-stream";
}
