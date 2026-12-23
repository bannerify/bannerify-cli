/** What every command that calls the API shares. */
import { renderUsage, type CommandDef } from "citty"
import pkg from "../../package.json"
import { requireAuth } from "./auth.js"
import { createBannerifyClient, type ResolvedAuth } from "./client.js"
import { failJson, failSdkError, failUnreachable, type SdkError } from "./errors.js"
import { log } from "./log.js"

export const connectionArgs = {
  "api-key": { type: "string", description: "Override the configured API key" },
  "base-url": { type: "string", description: "Override the API base URL" },
  json: { type: "boolean", description: "Output structured JSON (machine-readable)" },
  quiet: { type: "boolean", alias: "q", description: "Suppress non-essential output" },
} as const

export type ConnectionArgs = {
  "api-key"?: string
  "base-url"?: string
  json?: boolean
  quiet?: boolean
}

export const connect = async (args: ConnectionArgs) => {
  const auth = await requireAuth({ apiKey: args["api-key"], baseUrl: args["base-url"] })
  return { auth, client: createBannerifyClient(auth) }
}

export const failApi = (args: ConnectionArgs, error: SdkError): never =>
  args.json ? failJson(error) : failSdkError(error)

/** The SDK returns API errors, and throws only when the request gets no answer. */
export const callApi = async <T>(
  args: ConnectionArgs,
  auth: ResolvedAuth,
  request: () => Promise<{ result?: T; error?: SdkError }>,
): Promise<T> => {
  let outcome: { result?: T; error?: SdkError }
  try {
    outcome = await request()
  } catch (error) {
    return failUnreachable(auth.baseUrl, error, args.json)
  }
  return outcome.error ? failApi(args, outcome.error) : (outcome.result as T)
}

export const emitJson = (payload: unknown): void => {
  process.stdout.write(`${JSON.stringify(payload)}\n`)
}

export const emitLines = (lines: string[]): void => {
  process.stdout.write(lines.map((line) => `${line}\n`).join(""))
}

/** The usage of a command that only holds other commands, made from them. */
export const printGroupUsage = async (command: CommandDef<any>): Promise<void> => {
  log.info(await renderUsage(command, { meta: { name: "bannerify", version: pkg.version } }))
}
