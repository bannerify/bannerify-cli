import { defineCommand } from "citty"
import pc from "picocolors"
import * as p from "@clack/prompts"
import {
  CONFIG_KEYS,
  type ConfigKey,
  configPath,
  deleteConfigValue,
  getConfigValue,
  isValidConfigKey,
  maskValue,
  readConfig,
  setConfigValue,
} from "../lib/config.js"
import { log } from "../lib/log.js"
import { fail } from "../lib/errors.js"

const assertConfigKey = (raw: string): ConfigKey => {
  if (isValidConfigKey(raw)) return raw
  return fail(`Unknown config key "${raw}". Valid keys: ${CONFIG_KEYS.join(", ")}`)
}

const printHelp = (): void => {
  log.info(`Usage: bannerify config <command> [options]

Commands:
  set <key> [value]   Set a config value (prompts if value omitted)
  get <key>           Print a config value (apiKey masked, use --show to reveal)
  list                List all config values
  delete <key>        Remove a config value

Keys: ${CONFIG_KEYS.join(", ")}

Config file: ${pc.dim(configPath())}`)
}

const setCommand = defineCommand({
  meta: { name: "set", description: "Set a persistent config value (like git config)" },
  args: {
    key: {
      type: "positional",
      description: "Config key (apiKey, baseUrl, defaultFormat, outputDir)",
    },
    value: {
      type: "positional",
      required: false,
      description: "Config value (omit to prompt interactively)",
    },
    show: { type: "boolean", description: "Show the value while typing (only for apiKey prompt)" },
  },
  run: async (ctx) => {
    const key = assertConfigKey(ctx.args.key)

    let value = ctx.args.value
    if (value === undefined) {
      if (!process.stdin.isTTY)
        fail(`Missing value for "${key}". Provide it: bannerify config set ${key} <value>`)
      const prompted =
        key === "apiKey" && !ctx.args.show
          ? ((await p.password({ message: `Enter value for ${key}`, mask: "*" })) as string)
          : ((await p.text({ message: `Enter value for ${key}` })) as string)
      if (p.isCancel(prompted)) {
        p.cancel("Canceled.")
        process.exit(1)
      }
      value = prompted
    }

    setConfigValue(key, value as string)
    log.success(
      `Set ${pc.bold(key)}${key === "apiKey" ? ` to ${pc.dim(maskValue(key, value as string))}` : ` = ${value}`}`,
    )
  },
})

const getCommand = defineCommand({
  meta: { name: "get", description: "Print a config value" },
  args: {
    key: { type: "positional", description: "Config key" },
    show: { type: "boolean", description: "Reveal secrets like apiKey in full" },
  },
  run: (ctx) => {
    const key = assertConfigKey(ctx.args.key)
    const raw = getConfigValue(key)
    if (raw === undefined) return fail(`"${key}" is not set.`, 1)
    const value = raw
    process.stdout.write(`${ctx.args.show ? value : maskValue(key, value)}\n`)
  },
})

const listCommand = defineCommand({
  meta: { name: "list", description: "List all config values" },
  args: {
    show: { type: "boolean", description: "Reveal secrets like apiKey in full" },
  },
  run: (ctx) => {
    const config = readConfig()
    const entries = Object.entries(config) as [ConfigKey, string][]
    if (entries.length === 0) {
      log.info(`No config set. File: ${pc.dim(configPath())}`)
      return
    }
    for (const [key, value] of entries) {
      const shown = ctx.args.show ? value : maskValue(key, value)
      process.stdout.write(`${key} = ${shown}\n`)
    }
    process.stderr.write(`${pc.dim(configPath())}\n`)
  },
})

const deleteCommand = defineCommand({
  meta: { name: "delete", description: "Remove a config value" },
  args: {
    key: { type: "positional", description: "Config key" },
  },
  run: (ctx) => {
    const key = assertConfigKey(ctx.args.key)
    const removed = deleteConfigValue(key)
    if (!removed) fail(`"${key}" is not set.`, 1)
    log.success(`Removed ${pc.bold(key)}`)
  },
})

export const configCommand = defineCommand({
  meta: { name: "config", description: "Manage persistent configuration (like git config)" },
  subCommands: { set: setCommand, get: getCommand, list: listCommand, delete: deleteCommand },
  run: (ctx) => {
    if (ctx.args._.length > 0) return
    printHelp()
  },
})
