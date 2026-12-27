/** The flags that several commands take, and how their values are read. */
import { readFileSync } from "node:fs"
import { imageFormats, type Modification, type S3Config } from "bannerify-js"
import { operations } from "../generated/operations.js"
import { readConfig } from "./config.js"
import { fail } from "./errors.js"
import { parseModifications } from "./modifications.js"

export const modificationArgs = {
  modifications: {
    type: "string",
    alias: "m",
    description: 'JSON object of values by layer name, or an array of modifications, e.g. \'{"title":"Hi"}\'',
  },
  "modifications-file": {
    type: "string",
    description: "Path to a JSON file with modifications (use '-' for stdin)",
  },
} as const

export const formatArg = {
  ...operations.createImage.args.format,
  description: `${operations.createImage.args.format.description} Default: png, or the config defaultFormat.`,
}

export type ModificationArgs = {
  modifications?: string
  "modifications-file"?: string
}

export const resolveModifications = (args: ModificationArgs): Modification[] => {
  try {
    return parseModifications({
      modifications: args.modifications,
      modificationsFile: args["modifications-file"],
    })
  } catch (error) {
    return fail(`Invalid modifications: ${(error as Error).message}`)
  }
}

export const resolveFormat = (arg?: string): (typeof imageFormats)[number] => {
  const value = arg ?? readConfig().defaultFormat ?? "png"
  return (
    imageFormats.find((format) => format === value) ??
    fail(`Unsupported format "${value}". Valid formats: ${imageFormats.join(", ")}.`)
  )
}

export const parseInteger = (value: string | undefined, flag: string): number | undefined => {
  if (value === undefined) return undefined
  const number = Number(value)
  return value.trim() !== "" && Number.isInteger(number)
    ? number
    : fail(`${flag} must be a whole number, got "${value}".`)
}

/**
 * The bucket to store a file in, read from a file so that its keys are never in the arguments of a
 * process. An error names the file and not its text, which holds the keys.
 */
export const readS3Config = (path: string | undefined): S3Config | undefined => {
  if (path === undefined) return undefined
  let parsed: unknown
  try {
    parsed = JSON.parse(readFileSync(path === "-" ? 0 : path, "utf8"))
  } catch {
    return fail(`Invalid --s3-config: cannot read a JSON object from ${path}`)
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return fail(`Invalid --s3-config: ${path} must contain a JSON object`)
  }
  return parsed as S3Config
}
