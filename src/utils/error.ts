export function openaiError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function isAbortError(error: any): boolean {
  return (
    error?.name === "AbortError" ||
    error?.code === "ABORT_ERR" ||
    String(error?.message ?? "")
      .toLowerCase()
      .includes("abort")
  );
}

const RATE_LIMIT_STATUS = 429;
export function isRateLimitError(error: unknown): boolean {
  if (statusOf(error) === RATE_LIMIT_STATUS) {
    return true;
  }

  const code = (error as any)?.code ?? (error as any)?.error?.code;

  return code === "rate_limit_exceeded";
}

function statusOf(error: unknown): number | undefined {
  const candidate =
    (error as any)?.status ??
    (error as any)?.statusCode ??
    (error as any)?.response?.status;

  return typeof candidate === "number" ? candidate : undefined;
}
