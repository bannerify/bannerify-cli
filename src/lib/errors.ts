import { match } from "ts-pattern"
import { log } from "./log.js"

export type SdkError = {
  code?: string
  message?: string
  docs?: string
  requestId?: string
}

// 0 success, 1 generic error, 2 auth error.
export const exitCodeForError = (error: SdkError): number =>
  match(error.code)
    .with("401", "403", "UNAUTHORIZED", "FORBIDDEN", () => 2)
    .otherwise(() => 1)

export const fail = (message: string, code = 1): never => {
  log.error(message)
  process.exit(code)
}

export const failSdkError = (error: SdkError): never => {
  const code = exitCodeForError(error)
  const docs = error.docs ? ` ${log.dim(error.docs)}` : ""
  const requestId =
    error.requestId && error.requestId !== "N/A" ? ` ${log.dim(`req:${error.requestId}`)}` : ""
  log.error(`${error.message ?? "Unknown error"}${docs}${requestId}`)
  process.exit(code)
}

export const failJson = (error: SdkError): never => {
  const code = exitCodeForError(error)
  process.stdout.write(`${JSON.stringify({ ok: false, error })}\n`)
  process.exit(code)
}

// The SDK throws when a request gets no answer at all, for example `TypeError: fetch failed`.
// The reason, such as ENOTFOUND or ECONNREFUSED, sits in `error.cause`. An AggregateError cause
// has no message of its own, so its code stands in.
export const unreachableMessage = (baseUrl: string, error: unknown): string => {
  const cause = error instanceof Error ? error.cause : undefined
  const reason =
    cause instanceof Error
      ? cause.message || (cause as NodeJS.ErrnoException).code
      : error instanceof Error
        ? error.message
        : String(error)
  return `Could not reach ${baseUrl}: ${reason || "unknown error"}`
}

export const failUnreachable = (baseUrl: string, error: unknown, json?: boolean): never => {
  const message = unreachableMessage(baseUrl, error)
  if (json) {
    process.stdout.write(`${JSON.stringify({ ok: false, error: { message } })}\n`)
    process.exit(1)
  }
  return fail(message)
}

// The published bannerify-js returns success as { result }, HTTP errors as a raw
// { code, message, ... } object (unwrapped), and timeouts as { error: {...} }.
// Normalize all three into a clean discriminated outcome.
type SdkLikeResult = { result?: unknown; error?: SdkError } | SdkError

export type SdkOutcome = { ok: true; value: unknown } | { ok: false; error: SdkError }

export const normalizeSdkResult = (result: SdkLikeResult): SdkOutcome => {
  if (result && typeof result === "object" && "result" in result && result.result !== undefined) {
    return { ok: true, value: result.result }
  }
  if (result && typeof result === "object" && "error" in result && result.error !== undefined) {
    return { ok: false, error: result.error }
  }
  return { ok: false, error: result as SdkError }
}
