import { defineCommand } from "citty"
import pc from "picocolors"
import { operations } from "../generated/operations.js"
import { connect, connectionArgs, type ConnectionArgs, emitJson } from "../lib/command.js"
import { log } from "../lib/log.js"

export const whoamiCommand = defineCommand({
  meta: { name: "whoami", description: operations.getInfo.description },
  args: connectionArgs,
  run: async (ctx) => {
    const args = ctx.args as unknown as ConnectionArgs
    const { auth, client } = await connect(args)
    // A refused key is an error of the result, and no answer at all is thrown.
    const { result: info, error } = await client
      .getInfo()
      .catch((thrown: Error) => ({ result: undefined, error: { message: thrown.message } }))

    if (error) {
      if (args.json) {
        emitJson({ ok: false, error: { message: error.message } })
        process.exit(1)
      }
      log.error(error.message)
      process.exit(2)
    }
    if (args.json) {
      emitJson({ ok: true, project: info, keySource: auth.source })
      return
    }
    log.success(`Authenticated as ${pc.bold(info.name)}`)
    log.info(`  project id: ${info.id}`)
    log.info(`  created:    ${info.createdAt}`)
    log.info(`  key source: ${auth.source}`)
  },
})
