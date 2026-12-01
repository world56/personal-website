import { execSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";

loadEnv();

const schemaPath = "prisma/schema.prisma";
const original = readFileSync(schemaPath, "utf8");
const clients = [
  ["mysql", "../generated/prisma"],
  ["postgresql", "../generated/prisma-pg"],
];
const command = process.argv[2];
const prismaCli = process.env.PRISMA_CLI || "npx prisma";

try {
  if (command !== "push-only") {
    for (const [provider, output] of clients) {
      rmSync(output.replace(/^\.\.\//, ""), { recursive: true, force: true });
      writeFileSync(schemaPath, renderSchema(provider, output));
      execSync(`${prismaCli} generate`, { stdio: "inherit" });
      console.log(`Prisma client ready for ${provider}`);
    }
  }
  if (command === "push" || command === "push-only") {
    const provider = databaseProvider();
    writeFileSync(schemaPath, renderSchema(provider, "../generated/prisma"));
    execSync(`${prismaCli} db push`, { stdio: "inherit" });
    console.log(`Database schema ready for ${provider}`);
  }
} finally {
  writeFileSync(schemaPath, original);
}

function renderSchema(provider, output) {
  const next = original
    .replace(
      /(datasource\s+db\s*\{[^}]*?provider\s*=\s*")[^"]+(")/s,
      `$1${provider}$2`,
    )
    .replace(
      /(generator\s+client\s*\{[^}]*?output\s*=\s*")[^"]+(")/s,
      `$1${output}$2`,
    );
  if (!next.includes(`provider = "${provider}"`) || !next.includes(output)) {
    throw new Error("Could not set the Prisma datasource provider");
  }
  return next;
}

function databaseProvider() {
  const values = process.env;
  const chosen = values["DB_PROVIDER"]?.trim().toLowerCase();
  if (!chosen || chosen === "mysql" || chosen === "mariadb") return "mysql";
  if (chosen === "pg" || chosen === "postgres" || chosen === "postgresql") {
    return "postgresql";
  }
  throw new Error("DB_PROVIDER must be mysql or postgresql");
}

function loadEnv() {
  if (!existsSync(".env")) return;
  for (const line of readFileSync(".env", "utf8").split("\n")) {
    const matched = line.match(
      /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/,
    );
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
