/** What every command that calls the API shares. */
import type { ModificationWarning } from "bannerify-js"
import {
  type ArgsDef,
  type CommandContext,
  type CommandDef,
  defineCommand,
  renderUsage,
} from "citty"
import pkg from "../../package.json"
import { requireAuth } from "./auth.js"
import { createBannerifyClient, type ResolvedAuth } from "./client.js"
import { fail, failJson, failSdkError, failUnreachable, type SdkError } from "./errors.js"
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

/** citty ignores a flag that it does not know, so a typo would render, and bill, the wrong thing. */
const refuseUnknownFlags = ({ args, cmd }: CommandContext<any>): void => {
  const known = Object.entries(cmd.args as ArgsDef).flatMap(([name, arg]) => [
    name,
    ...("alias" in arg && arg.alias ? [arg.alias].flat() : []),
  ])
  const unknown = Object.keys(args).find((name) => name !== "_" && !known.includes(name))
  if (unknown) fail(`Unknown option ${unknown.length > 1 ? "--" : "-"}${unknown}. See --help.`)
}

/** A command that calls the API. */
export const defineApiCommand = <T extends ArgsDef>(command: CommandDef<T>): CommandDef<T> =>
  defineCommand({ ...command, setup: refuseUnknownFlags })

export const connect = async (args: ConnectionArgs) => {
  const auth = await requireAuth({ apiKey: args["api-key"], baseUrl: args["base-url"] })
  return { auth, client: createBannerifyClient(auth) }
}

export const failApi = (args: ConnectionArgs, error: SdkError): never =>
  args.json ? failJson(error) : failSdkError(error)

type Outcome<T> = { result?: T; warnings?: ModificationWarning[]; error?: SdkError }

/** What a render did not use of the modifications, on stderr: the result on stdout stays as it is. */
export const warn = (warnings: ModificationWarning[] = []): void => {
  for (const { name, message } of warnings) log.warn(`${name}: ${message}`)
}

/** The SDK returns API errors, and throws only when the request gets no answer. */
export const callApi = async <T>(
  args: ConnectionArgs,
  auth: ResolvedAuth,
  request: () => Promise<Outcome<T>>,
): Promise<T> => {
  let outcome: Outcome<T>
  try {
    outcome = await request()
  } catch (error) {
    return failUnreachable(auth.baseUrl, error, args.json)
  }
  if (outcome.error) return failApi(args, outcome.error)
  warn(outcome.warnings)
  return outcome.result as T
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
