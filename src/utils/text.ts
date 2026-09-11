export function normalizeTextChunk(
  chunk: Buffer | string | Uint8Array | ArrayBuffer,
): string {
  let text: string;

  if (typeof chunk === "string") {
    text = chunk;
  } else if (Buffer.isBuffer(chunk)) {
    text = chunk.toString("utf8");
  } else if (chunk instanceof Uint8Array) {
    text = Buffer.from(chunk).toString("utf8");
  } else if (chunk instanceof ArrayBuffer) {
    text = Buffer.from(chunk).toString("utf8");
  } else {
    text = String(chunk);
  }

  return text;
}
