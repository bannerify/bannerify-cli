import { join } from "node:path"
import { defineCommand } from "citty"
import pc from "picocolors"
import { operations } from "../generated/operations.js"
import {
  callApi,
  connect,
  connectionArgs,
  type ConnectionArgs,
  defineApiCommand,
  emitJson,
  emitLines,
  printGroupUsage,
} from "../lib/command.js"
import { readConfig } from "../lib/config.js"
import {
  formatArg,
  modificationArgs,
  type ModificationArgs,
  parseInteger,
  readS3Config,
  resolveFormat,
  resolveModifications,
} from "../lib/input.js"
import { log } from "../lib/log.js"
import { writeOutput } from "../lib/output.js"

type CreateArgs = ConnectionArgs &
  ModificationArgs & {
    templateId: string
    out?: string
    format?: string
    quality?: string
    "s3-config"?: string
  }

const outArg = {
  type: "string",
  alias: "o",
  description: "Output file path. For stdout use --out=- or -o=-",
} as const

/** The config `outputDir`, when set, holds the default output file. */
const defaultOutput = (name: string): string => {
  const { outputDir } = readConfig()
  return outputDir ? join(outputDir, name) : name
}

const save = (args: CreateArgs, file: ArrayBuffer, extension: string) =>
  writeOutput(Buffer.from(file), args.out, defaultOutput(`${args.templateId}.${extension}`))

const imageCommand = defineApiCommand({
  meta: { name: "image", description: operations.createImage.description },
  args: {
    ...operations.createImage.args,
    format: formatArg,
    ...modificationArgs,
    out: outArg,
    ...connectionArgs,
  },
  run: async (ctx) => {
    const args = ctx.args as unknown as CreateArgs
    const { auth, client } = await connect(args)
    const format = resolveFormat(args.format)
    const quality = parseInteger(args.quality, "--quality")
    const modifications = resolveModifications(args)

    const image = await callApi(args, auth, () =>
      client.createImage(args.templateId, { format, quality, modifications }),
    )

    const written = save(args, image, format)
    if (args.json) {
      emitJson({
        ok: true,
        command: "create image",
        templateId: args.templateId,
        format,
        path: written.path,
        bytes: written.bytes,
      })
      return
    }
    if (!args.quiet)
      log.success(`Created image ${pc.bold(written.path)} (${written.bytes} bytes, ${format})`)
  },
})

const pdfCommand = defineApiCommand({
  meta: { name: "pdf", description: operations.createPdf.description },
  args: { ...operations.createPdf.args, ...modificationArgs, out: outArg, ...connectionArgs },
  run: async (ctx) => {
    const args = ctx.args as unknown as CreateArgs
    const { auth, client } = await connect(args)
    const modifications = resolveModifications(args)

    const pdf = await callApi(args, auth, () =>
      client.createPdf(args.templateId, { modifications }),
    )

    const written = save(args, pdf, "pdf")
    if (args.json) {
      emitJson({
        ok: true,
        command: "create pdf",
        templateId: args.templateId,
        path: written.path,
        bytes: written.bytes,
      })
      return
    }
    if (!args.quiet) log.success(`Created PDF ${pc.bold(written.path)} (${written.bytes} bytes)`)
  },
})

const storedImageCommand = defineApiCommand({
  meta: { name: "stored-image", description: operations.createStoredImage.description },
  args: {
    ...operations.createStoredImage.args,
    format: formatArg,
    ...modificationArgs,
    ...connectionArgs,
  },
  run: async (ctx) => {
    const args = ctx.args as unknown as CreateArgs
    const { auth, client } = await connect(args)
    const format = resolveFormat(args.format)
    const quality = parseInteger(args.quality, "--quality")
    const modifications = resolveModifications(args)
    const s3Config = readS3Config(args["s3-config"])

    const url = await callApi(args, auth, () =>
      client.createStoredImage(args.templateId, { format, quality, modifications, s3Config }),
    )

    if (args.json) {
      emitJson({
        ok: true,
        command: "create stored-image",
        templateId: args.templateId,
        format,
        url,
      })
      return
    }
    emitLines([url])
  },
})

const storedPdfCommand = defineApiCommand({
  meta: { name: "stored-pdf", description: operations.createStoredPdf.description },
  args: { ...operations.createStoredPdf.args, ...modificationArgs, ...connectionArgs },
  run: async (ctx) => {
    const args = ctx.args as unknown as CreateArgs
    const { auth, client } = await connect(args)
    const modifications = resolveModifications(args)
    const s3Config = readS3Config(args["s3-config"])

    const url = await callApi(args, auth, () =>
      client.createStoredPdf(args.templateId, { modifications, s3Config }),
    )

    if (args.json) {
      emitJson({ ok: true, command: "create stored-pdf", templateId: args.templateId, url })
      return
    }
    emitLines([url])
  },
})

export const createCommand = defineCommand({
  meta: { name: "create", description: "Generate images or PDFs from a template" },
  subCommands: {
    image: imageCommand,
    pdf: pdfCommand,
    "stored-image": storedImageCommand,
    "stored-pdf": storedPdfCommand,
  },
  run: async (ctx) => {
    if (ctx.args._.length > 0) return
    await printGroupUsage(createCommand)
  },
})
