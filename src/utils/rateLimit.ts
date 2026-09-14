import { isRateLimitError } from "./error.js";

const DEFAULT_RETRY_DELAY_MS = 1_000;
const DEFAULT_MAX_RETRIES = 5;

function headerValue(headers: unknown, name: string): string | undefined {
  if (!headers) {
    return undefined;
  }

  if (typeof (headers as Headers).get === "function") {
    return (headers as Headers).get(name) ?? undefined;
  }

  const record = headers as Record<string, unknown>;
  const value = record[name] ?? record[name.toLowerCase()];

  return value === undefined ? undefined : String(value);
}

function getRetryDelayMs(error: unknown): number {
  const headers = (error as any)?.headers ?? (error as any)?.response?.headers;

  const retryAfterMs = headerValue(headers, "retry-after-ms");

  if (retryAfterMs !== undefined) {
    const parsed = Number(retryAfterMs);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return parsed;
    }
  }

  const retryAfterSeconds = headerValue(headers, "retry-after");

  if (retryAfterSeconds !== undefined) {
    const parsed = Number(retryAfterSeconds);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return parsed * 1000;
    }
  }

  return DEFAULT_RETRY_DELAY_MS;
}

export async function withRateLimitRetry<T>(
  fn: () => Promise<T>,
  maxRetries = DEFAULT_MAX_RETRIES,
): Promise<T> {
  let attempt = 0;

  for (;;) {
    try {
      return await fn();
    } catch (error) {
      if (!isRateLimitError(error) || attempt >= maxRetries) {
        throw error;
      }

      attempt += 1;

      await new Promise((resolve) =>
        setTimeout(resolve, getRetryDelayMs(error)),
      );
    }
  }
}
