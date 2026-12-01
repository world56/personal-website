export function env(name: string) {
  const values = process.env;
  return values[name];
}

export function isProductionBuild() {
  return env("NEXT_PHASE") === "phase-production-build";
}
