import { env as workerEnv } from "cloudflare:workers";

let currentPlatformEnv: CloudflareEnv | null = null;

export function setPlatformEnv(env?: CloudflareEnv | null): void {
  if (env) {
    currentPlatformEnv = env;
  }
}

function resolveEnv(): CloudflareEnv | undefined {
  if (currentPlatformEnv?.DB) return currentPlatformEnv;
  try {
    const cfEnv = workerEnv as unknown as CloudflareEnv | undefined;
    if (cfEnv?.DB) return cfEnv;
  } catch {
    // Abaikan jika cloudflare:workers diakses di luar konteks request
  }
  return globalThis.__sveltekit_cloudflare_platform?.env ?? currentPlatformEnv ?? undefined;
}

export function getD1Binding(): D1Database | null {
  return resolveEnv()?.DB ?? null;
}

export function getEnvVar(key: Exclude<keyof CloudflareEnv, "DB">): string | undefined {
  const fromWorker = resolveEnv()?.[key];
  if (typeof fromWorker === "string" && fromWorker.trim()) {
    return fromWorker.trim();
  }
  if (typeof process !== "undefined" && process.env) {
    const fromProcess = process.env[key];
    if (typeof fromProcess === "string" && fromProcess.trim()) {
      return fromProcess.trim();
    }
  }
  return undefined;
}
