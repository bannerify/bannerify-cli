import { describe, expect, it } from "bun:test"
import { writeFileSync, mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { parseModifications } from "../src/lib/modifications"

describe("parseModifications", () => {
  it("parses a JSON array from --modifications", () => {
    const mods = parseModifications({ modifications: '[{"name":"title","text":"Hi"}]' })
    expect(mods).toEqual([{ name: "title", text: "Hi" }])
  })

  it("parses a JSON array from a file", () => {
    const dir = mkdtempSync(join(tmpdir(), "bannerify-mods-"))
    const file = join(dir, "mods.json")
    writeFileSync(file, '[{"name":"img","src":"https://x.co/a.png"},{"name":"t","text":"a"}]')
    const mods = parseModifications({ modificationsFile: file })
    expect(mods).toHaveLength(2)
    expect(mods[0]?.name).toBe("img")
  })

  it("combines file and inline arrays", () => {
    const dir = mkdtempSync(join(tmpdir(), "bannerify-mods-"))
    const file = join(dir, "mods.json")
    writeFileSync(file, '[{"name":"a"}]')
    const mods = parseModifications({ modifications: '[{"name":"b"}]', modificationsFile: file })
    expect(mods.map((m) => m.name)).toEqual(["a", "b"])
  })

  it("returns empty when nothing is provided", () => {
    expect(parseModifications({})).toEqual([])
  })

  it("takes an object of values by layer name", () => {
    const modifications = '{"title":"Hi","badge":{"text":"New","style":{"color":"#f00"}},"items":[{"a":1}]}'
    expect(parseModifications({ modifications })).toEqual([
      { name: "title", value: "Hi" },
      { name: "badge", text: "New", style: { color: "#f00" } },
      { name: "items", value: [{ a: 1 }] },
    ])
  })

  it("throws on JSON that is not an object or an array", () => {
    expect(() => parseModifications({ modifications: '"x"' })).toThrow(/object or array/)
  })
})
