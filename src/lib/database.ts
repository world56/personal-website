export type DatabaseProvider = "mysql" | "postgresql";

export function databaseProvider(): DatabaseProvider {
  const chosen = process.env.DB_PROVIDER?.trim().toLowerCase();
  if (!chosen || chosen === "mysql" || chosen === "mariadb") return "mysql";
  if (chosen === "pg" || chosen === "postgres" || chosen === "postgresql") {
    return "postgresql";
  }
  throw new Error("DB_PROVIDER must be mysql or postgresql");
}
