import { match } from "ts-pattern";
import { log } from "./log.js";

export type SdkError = {
  code?: string;
  message?: string;
  docs?: string;
  requestId?: string;
};

// 0 success, 1 generic error, 2 auth error.
export const exitCodeForError = (error: SdkError): number =>
  match(error.code)
    .with("401", "403", "UNAUTHORIZED", "FORBIDDEN", () => 2)
    .otherwise(() => 1);

export const fail = (message: string, code = 1): never => {
  log.error(message);
  process.exit(code);
};

export const failSdkError = (error: SdkError): never => {
  const code = exitCodeForError(error);
  const docs = error.docs ? ` ${log.dim(error.docs)}` : "";
  const requestId = error.requestId && error.requestId !== "N/A" ? ` ${log.dim(`req:${error.requestId}`)}` : "";
  log.error(`${error.message ?? "Unknown error"}${docs}${requestId}`);
  process.exit(code);
};

export const failJson = (error: SdkError): never => {
  const code = exitCodeForError(error);
  process.stdout.write(`${JSON.stringify({ ok: false, error })}\n`);
  process.exit(code);
};


// The published bannerify-js returns success as { result }, HTTP errors as a raw
// { code, message, ... } object (unwrapped), and timeouts as { error: {...} }.
// Normalize all three into a clean discriminated outcome.
type SdkLikeResult = { result?: unknown; error?: SdkError } | SdkError;

export type SdkOutcome =
  | { ok: true; value: unknown }
  | { ok: false; error: SdkError };

export const normalizeSdkResult = (result: SdkLikeResult): SdkOutcome => {
  if (result && typeof result === "object" && "result" in result && result.result !== undefined) {
    return { ok: true, value: result.result };
  }
  if (result && typeof result === "object" && "error" in result && result.error !== undefined) {
    return { ok: false, error: result.error };
  }
  return { ok: false, error: result as SdkError };
};
