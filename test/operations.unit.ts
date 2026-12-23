import { describe, expect, it } from "bun:test"
import type { CommandDef } from "citty"
import { operations } from "../src/generated/operations"
import { rootCommand } from "../src/root"

/** The command that does each operation of the API. */
const COMMANDS: Record<string, string[]> = {
  createImage: ["create", "image"],
  createPdf: ["create", "pdf"],
  createStoredImage: ["create", "stored-image"],
  createStoredPdf: ["create", "stored-pdf"],
  getInfo: ["whoami"],
  getSignedUrl: ["url"],
  getTemplate: ["templates", "get"],
  getVideo: ["video", "get"],
  listTemplates: ["templates", "list"],
  renderVideo: ["video", "render"],
}

const commandAt = (path: string[]) =>
  path.reduce<CommandDef<any> | undefined>(
    (command, name) => (command?.subCommands as Record<string, CommandDef<any>>)?.[name],
    rootCommand as CommandDef<any>,
  )

describe("operations of the API", () => {
  for (const [operationId, operation] of Object.entries(operations)) {
    it(`has a command with every argument for ${operationId}`, () => {
      const command = commandAt(COMMANDS[operationId] ?? ["missing"])

      expect(command).toBeDefined()
      for (const name of Object.keys(operation.args)) expect(command!.args).toHaveProperty(name)
    })
  }
})
