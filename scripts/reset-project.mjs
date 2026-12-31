import {
  existsSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const rootDir = process.cwd();
const isDryRun = process.argv.includes("--dry-run");

const filesToRemove = [
  "src/schemas/task.schema.ts",
  "src/services/task.service.ts",
  "src/routes/tasks.ts",
  "src/utils/greet.ts",
  "tests/tasks.test.ts",
  "tests/greet.test.ts",
];

const dirsToCleanIfEmpty = ["src/schemas", "src/services"];
const dirsToRemove = ["data"];

const cleanApiRouter = `import type { DatabaseSync } from "node:sqlite";
import { Router } from "express";

/**
 * Creates the \`/api/v1\` router. Mount your resource routers here.
 */
export function createApiRouter(_db: DatabaseSync): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    res.status(200).json({ message: "API v1 ready" });
  });

  return router;
}
`;

const cleanDatabase = `import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

/**
 * Opens a \`node:sqlite\` database connection.
 * Add your table creation statements or migrations here.
 */
export function createDatabase(dbPath: string): DatabaseSync {
  if (dbPath !== ":memory:") {
    mkdirSync(dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  return db;
}
`;

console.log(
  isDryRun
    ? "Running reset-project in dry-run mode (no files will be modified)...\n"
    : "Resetting project to minimal boilerplate...\n",
);

for (const relPath of filesToRemove) {
  const fullPath = join(rootDir, relPath);
  if (existsSync(fullPath)) {
    console.log(`- Remove ${relPath}`);
    if (!isDryRun) {
      rmSync(fullPath, { force: true });
    }
  }
}

for (const relDir of dirsToRemove) {
  const fullDir = join(rootDir, relDir);
  if (existsSync(fullDir)) {
    console.log(`- Remove ${relDir}/`);
    if (!isDryRun) {
      rmSync(fullDir, { recursive: true, force: true });
    }
  }
}

for (const relDir of dirsToCleanIfEmpty) {
  const fullDir = join(rootDir, relDir);
  if (existsSync(fullDir)) {
    const remaining = readdirSync(fullDir);
    const willBeEmpty =
      isDryRun || remaining.length === 0
        ? remaining.every((entry) =>
            filesToRemove.includes(`${relDir}/${entry}`),
          )
        : false;
    if (willBeEmpty || remaining.length === 0) {
      console.log(`- Remove empty directory ${relDir}/`);
      if (!isDryRun) {
        rmSync(fullDir, { recursive: true, force: true });
      }
    }
  }
}

console.log("- Reset src/routes/index.ts");
if (!isDryRun) {
  writeFileSync(join(rootDir, "src/routes/index.ts"), cleanApiRouter, "utf8");
}

console.log("- Reset src/db/database.ts");
if (!isDryRun) {
  writeFileSync(join(rootDir, "src/db/database.ts"), cleanDatabase, "utf8");
}

console.log('- Remove "reset-project" script from package.json');
if (!isDryRun) {
  const pkgPath = join(rootDir, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  if (pkg.scripts && "reset-project" in pkg.scripts) {
    pkg.scripts["reset-project"] = undefined;
    writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
  }
}

console.log("- Remove scripts/reset-project.mjs");
if (!isDryRun) {
  const scriptsDir = join(rootDir, "scripts");
  rmSync(join(scriptsDir, "reset-project.mjs"), { force: true });
  if (existsSync(scriptsDir) && readdirSync(scriptsDir).length === 0) {
    rmSync(scriptsDir, { recursive: true, force: true });
  }
}

console.log(
  isDryRun
    ? "\nDry run complete. Run `npm run reset-project` to apply."
    : "\nDone! Example CRUD code and reset script removed. Run `npm test` and `npm run dev` to start building.",
);
