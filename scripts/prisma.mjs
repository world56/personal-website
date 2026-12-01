import { execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

loadEnv();

const schemaPath = "prisma/schema.prisma";
const original = readFileSync(schemaPath, "utf8");
const provider = databaseProvider();

try {
  const next = original.replace(
    /(datasource\s+db\s*\{[^}]*?provider\s*=\s*")[^"]+(")/s,
    `$1${provider}$2`,
  );
  if (next === original && !original.includes(`provider = "${provider}"`)) {
    throw new Error("Could not set the Prisma datasource provider");
  }
  writeFileSync(schemaPath, next);
  execSync("npx prisma generate", { stdio: "inherit" });
  if (process.argv[2] === "push") {
    execSync("npx prisma db push", { stdio: "inherit" });
  }
  console.log(`Prisma client ready for ${provider}`);
} finally {
  writeFileSync(schemaPath, original);
}

function databaseProvider() {
  const chosen = process.env.DB_PROVIDER?.trim().toLowerCase();
  if (!chosen || chosen === "mysql" || chosen === "mariadb") return "mysql";
  if (chosen === "pg" || chosen === "postgres" || chosen === "postgresql") {
    return "postgresql";
  }
  throw new Error("DB_PROVIDER must be mysql or postgresql");
}

function loadEnv() {
  if (!existsSync(".env")) return;
  for (const line of readFileSync(".env", "utf8").split("\n")) {
    const matched = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!matched || process.env[matched[1]]) continue;
    let value = matched[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[matched[1]] = value;
  }
}
