declare global {
  interface AuthUser {
    id: string;
    username: string;
    name: string;
    role: "admin";
    createdAt: number;
  }

  interface CloudflareEnv {
    DB?: D1Database;
    CLOUDFLARE_TURN_TOKEN_ID?: string;
    CLOUDFLARE_TURN_API_TOKEN?: string;
    JWT_SECRET?: string;
  }

  var __sveltekit_cloudflare_platform:
    | {
        env?: CloudflareEnv;
      }
    | undefined;

  namespace App {
    interface Locals {
      user: AuthUser | null;
      accessToken: string | null;
    }

    interface Platform {
      env: CloudflareEnv;
      ctx: ExecutionContext;
      cf: IncomingRequestCfProperties;
    }
  }
}

export {};
