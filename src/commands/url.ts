import { defineCommand } from "citty"
import { operations } from "../generated/operations.js"
import { connect, connectionArgs, type ConnectionArgs, emitJson, emitLines } from "../lib/command.js"
import { readConfig } from "../lib/config.js"
import { fail } from "../lib/errors.js"
import {
  modificationArgs,
  type ModificationArgs,
  parseInteger,
  resolveModifications,
} from "../lib/input.js"

type UrlArgs = ConnectionArgs &
  ModificationArgs & {
    templateId: string
    format?: string
    quality?: string
    nocache?: boolean
    frame?: string
  }

export const urlCommand = defineCommand({
  meta: {
    name: "url",
    description: "Print a signed URL that renders a template when it is opened, without a request",
  },
  args: { ...operations.getSignedUrl.args, ...modificationArgs, ...connectionArgs },
  run: async (ctx) => {
    const args = ctx.args as unknown as UrlArgs
    const { client } = await connect(args)
    const format = args.format ?? readConfig().defaultFormat
    const quality = parseInteger(args.quality, "--quality")
    const frame = parseInteger(args.frame, "--frame")
    const given = resolveModifications(args)
    const modifications = given.length > 0 ? given : undefined
    const { nocache } = args

    const sign = () => {
      if (format !== "mp4" && format !== "m3u8") {
        return client.generateImageSignedUrl(args.templateId, {
          // The SDK refuses a format that is not one of an image.
          format: format as "png" | undefined,
          quality,
          frame,
          nocache,
          modifications,
        })
      }
      if (quality !== undefined || frame !== undefined) {
        return fail("--quality and --frame are for the formats png, jpeg and webp.")
      }
      return client.generateVideoSignedUrl(args.templateId, { format, nocache, modifications })
    }
    const url = await sign().catch((error: Error) => fail(error.message))

    if (args.json) {
      emitJson({ ok: true, command: "url", templateId: args.templateId, url })
      return
    }
    emitLines([url])
  },
})
