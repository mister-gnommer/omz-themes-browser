import { listFacts, readFacts } from "./lib/facts.ts";
import { PALETTES } from "./lib/legibility.ts";
import { formatReport, paletteReport } from "./lib/palette-report.ts";

const records = listFacts().map((theme) => readFacts(theme));
console.log(formatReport(paletteReport(records, PALETTES)));
