import { readFileSync } from "node:fs"
import type { Modification } from "bannerify-js"

export type ModificationInput = {
  modifications?: string
  modificationsFile?: string
}

/** An object has the values by layer name. Its entries become items, to go with those of the other flag. */
const parseJson = (raw: string, source: string): Modification[] => {
  const parsed = JSON.parse(raw) as unknown
  if (Array.isArray(parsed)) return parsed as Modification[]
  if (typeof parsed !== "object" || parsed === null) {
    throw new Error(`${source} must contain a JSON object or array`)
  }
  return Object.entries(parsed).map(([name, value]) =>
    typeof value === "object" && value !== null && !Array.isArray(value)
      ? { ...value, name }
      : { name, value },
  )
}

export const parseModifications = (input: ModificationInput): Modification[] => {
  const mods: Modification[] = []

  if (input.modificationsFile) {
    if (input.modificationsFile === "-") {
      const raw = readFileSync(0, "utf8")
      mods.push(...parseJson(raw, "--modifications-file (stdin)"))
    } else {
      const raw = readFileSync(input.modificationsFile, "utf8")
      mods.push(...parseJson(raw, `--modifications-file (${input.modificationsFile})`))
    }
  }

  if (input.modifications) {
    if (input.modifications === "-") {
      const raw = readFileSync(0, "utf8")
      mods.push(...parseJson(raw, "--modifications (stdin)"))
    } else {
      mods.push(...parseJson(input.modifications, "--modifications"))
    }
  }

  return mods
}
