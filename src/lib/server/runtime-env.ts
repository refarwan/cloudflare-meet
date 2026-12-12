let currentPlatformEnv: CloudflareEnv | null = null;

export function setPlatformEnv(env?: CloudflareEnv | null): void {
  if (env) {
    currentPlatformEnv = env;
  }
}

export function getD1Binding(): D1Database | null {
  return currentPlatformEnv?.DB ?? null;
}

export function getEnvVar(key: Exclude<keyof CloudflareEnv, "DB">): string | undefined {
  const fromPlatform = currentPlatformEnv?.[key];
  if (typeof fromPlatform === "string" && fromPlatform.trim()) {
    return fromPlatform.trim();
  }
  if (typeof process !== "undefined" && process.env) {
    const fromProcess = process.env[key];
    if (typeof fromProcess === "string" && fromProcess.trim()) {
      return fromProcess.trim();
    }
  }
  return undefined;
}
