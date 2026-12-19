// Always builds into dist/: the build empties its output folder, so it takes no path argument.
import { buildSite } from "./lib/site-build.ts";
import { DIST_DIR } from "./lib/paths.ts";

await buildSite(DIST_DIR);
console.log(`built site into ${DIST_DIR}`);
