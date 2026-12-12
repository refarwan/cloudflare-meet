import { getD1Binding } from "./runtime-env";

export type SqlParam = string | number | boolean | null;

export interface D1QueryResult<T = Record<string, unknown>> {
  results: T[];
  meta?: {
    changes?: number;
    last_row_id?: number;
  };
}

function normalizeParam(value: SqlParam): string | number | null {
  if (typeof value === "boolean") return value ? 1 : 0;
  return value;
}

export async function dbQuery<T = Record<string, unknown>>(
  sql: string,
  params: SqlParam[] = []
): Promise<D1QueryResult<T>> {
  const binding = getD1Binding();
  if (!binding) {
    throw new Error("Binding Cloudflare D1 (DB) tidak tersedia pada platform.env.DB.");
  }

  const stmt = binding.prepare(sql).bind(...params.map(normalizeParam));
  const res = await stmt.all<T>();
  return {
    results: res.results ?? [],
    meta: {
      changes: res.meta?.changes,
      last_row_id: res.meta?.last_row_id
    }
  };
}

export async function dbFirst<T = Record<string, unknown>>(
  sql: string,
  params: SqlParam[] = []
): Promise<T | null> {
  const res = await dbQuery<T>(sql, params);
  return res.results[0] ?? null;
}

export async function dbRun(sql: string, params: SqlParam[] = []): Promise<D1QueryResult> {
  return dbQuery(sql, params);
}
