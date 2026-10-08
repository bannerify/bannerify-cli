import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { homedir } from "node:os"

const configDir = (): string =>
  process.env.XDG_CONFIG_HOME
    ? join(process.env.XDG_CONFIG_HOME, "bannerify")
    : join(homedir(), ".config", "bannerify")

const configFile = (): string => join(configDir(), "config.json")

export type Config = {
  apiKey?: string
  baseUrl?: string
  defaultFormat?: "png" | "jpeg" | "webp"
  outputDir?: string
}

export const CONFIG_KEYS = ["apiKey", "baseUrl", "defaultFormat", "outputDir"] as const
export type ConfigKey = (typeof CONFIG_KEYS)[number]

export const configPath = (): string => configFile()

export const readConfig = (): Config => {
  try {
    if (!existsSync(configFile())) return {}
    const raw = readFileSync(configFile(), "utf8")
    return JSON.parse(raw) as Config
  } catch {
    return {}
  }
}

export const writeConfig = (config: Config): void => {
  mkdirSync(dirname(configFile()), { recursive: true })
  writeFileSync(configFile(), `${JSON.stringify(config, null, 2)}\n`, "utf8")
  try {
    chmodSync(configFile(), 0o600)
  } catch {
    // File permissions are best-effort; ignore on platforms that don't support chmod.
  }
}

export const getConfigValue = (key: ConfigKey): string | undefined => readConfig()[key]

export const setConfigValue = (key: ConfigKey, value: string): void => {
  const config = readConfig()
  ;(config as Record<ConfigKey, string | undefined>)[key] = value
  writeConfig(config)
}

export const deleteConfigValue = (key: ConfigKey): boolean => {
  const config = readConfig()
  if (!(key in config)) return false
  delete config[key]
  writeConfig(config)
  return true
}

export const isValidConfigKey = (key: string): key is ConfigKey =>
  (CONFIG_KEYS as readonly string[]).includes(key)

const SECRET_KEYS = new Set<ConfigKey>(["apiKey"])

export const maskValue = (key: ConfigKey, value: string): string => {
  if (!SECRET_KEYS.has(key)) return value
  if (value.length <= 8) return `${value[0] ?? ""}****`
  return `${value.slice(0, 4)}****${value.slice(-4)}`
}
