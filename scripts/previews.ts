import { join } from "node:path";
import { DATA_DIR } from "./lib/paths.ts";
import { buildImage, capture, runtimeInputs } from "./lib/preview-runtime.ts";
import { expected, previews } from "./lib/previews.ts";
import { readSource } from "./lib/source.ts";

if (process.argv.length > 3) {
  throw new Error("Usage: npm run previews -- [theme | --all | --check]");
}
const source = readSource();
const inputs = runtimeInputs(source);
const plan = expected(source, inputs);
let image: Promise<string> | undefined;
await previews(join(DATA_DIR, "previews"), plan, process.argv[2] ?? "", async (name, mode) => {
  image ??= Promise.resolve().then(() => buildImage(source, inputs, Object.keys(plan)));
  return capture(await image, name, mode);
});
