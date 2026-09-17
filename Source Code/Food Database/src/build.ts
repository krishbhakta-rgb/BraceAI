import { encodeCompactDb } from "@braceai/core";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_GENERATED_AT, SEED_SOURCE } from "./generate.js";
import { generateDatabase, validateDatabase } from "./index.js";

/**
 * `npm run db:build` — generate, validate and write the database the web app ships:
 *   Source Code/Web App/public/db/records.json   compact columnar records + dictionaries
 *   Source Code/Web App/public/db/classes.json   visual classes for the identifier (embeddings added by db:embed)
 *   Documentation/DB-STATS.md                    human-readable stats
 */
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..", "..");
const outDir = join(root, "Source Code", "Web App", "public", "db");

const t0 = Date.now();
const out = generateDatabase();
const report = validateDatabase(out);

for (const w of out.warnings) console.warn(`generator: ${w}`);
for (const w of report.warnings) console.warn(`validate: ${w}`);
if (report.errors.length) {
  for (const e of report.errors) console.error(`ERROR ${e}`);
  console.error(`\n${report.errors.length} validation error(s). Nothing written.`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
const compact = encodeCompactDb(out.records, out.dictionaries, { generated_at: SEED_GENERATED_AT, source: SEED_SOURCE });
const recordsJson = JSON.stringify(compact);
writeFileSync(join(outDir, "records.json"), recordsJson);
writeFileSync(join(outDir, "classes.json"), JSON.stringify(out.classes));

const s = out.stats;
const highRisk = out.records.filter((r) => r.scores.hard >= 60 || r.scores.sticky >= 60 || r.scores.corrosive >= 60);
const lines = [
  "# BraceAI Food Database — build stats",
  "",
  `Generated ${new Date().toISOString()} in ${Date.now() - t0} ms from hand-authored data (no external source, no model calls).`,
  "",
  "| Metric | Value |",
  "|---|---|",
  `| Records | ${s.records} |`,
  `| Commercial products | ${s.products} (${s.product_lines} product lines) |`,
  `| Generic foods | ${s.generics} |`,
  `| Composite dishes | ${s.composites} |`,
  `| Texture archetypes | ${s.archetypes} |`,
  `| Visual classes | ${s.classes} |`,
  `| Aliases | ${s.aliases} |`,
  `| Records with any score ≥ 60 | ${highRisk.length} (${((100 * highRisk.length) / s.records).toFixed(1)}%) |`,
  `| Curated / provisional / flagged | ${s.by_status.curated} / ${s.by_status.provisional} / ${s.by_status.flagged} |`,
  `| records.json size | ${(recordsJson.length / 1024 / 1024).toFixed(2)} MB |`,
  "",
  "## Records by category",
  "",
  "| Category | Records |",
  "|---|---|",
  ...Object.entries(s.by_category)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .map(([c, n]) => `| ${c} | ${n} |`),
  "",
  `Warnings: ${out.warnings.length + report.warnings.length}`,
  "",
];
mkdirSync(join(root, "Documentation"), { recursive: true });
writeFileSync(join(root, "Documentation", "DB-STATS.md"), lines.join("\n"));

console.log(
  `db:build → ${s.records} records (${s.products} products in ${s.product_lines} lines, ${s.generics} generics, ${s.composites} composites), ${s.classes} classes, ${(recordsJson.length / 1024 / 1024).toFixed(2)} MB, ${out.warnings.length + report.warnings.length} warnings`,
);
