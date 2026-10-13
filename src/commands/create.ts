import { join } from "node:path"
import { defineCommand, type ArgsDef } from "citty"
import pc from "picocolors"
import type { Modification } from "bannerify-js"
import { requireAuth } from "../lib/auth.js"
import { createBannerifyClient, type ResolvedAuth } from "../lib/client.js"
import {
  fail,
  failJson,
  failSdkError,
  failUnreachable,
  normalizeSdkResult,
} from "../lib/errors.js"
import { log } from "../lib/log.js"
import { parseModifications } from "../lib/modifications.js"
import { writeOutput } from "../lib/output.js"
import { readConfig } from "../lib/config.js"

type ImageFormat = "png" | "jpeg" | "webp"

type CreateArgs = {
  templateId: string
  out?: string
  format?: string
  modifications?: string
  "modifications-file"?: string
  "api-key"?: string
  "base-url"?: string
  json?: boolean
  quiet?: boolean
}

const resolveFormat = (arg?: string): ImageFormat => {
  const config = readConfig()
  const value = arg ?? config.defaultFormat ?? "png"
  if (value === "png" || value === "jpeg" || value === "webp") return value
  return fail(`Unsupported format "${value}". Valid formats: png, jpeg, webp.`)
}

const resolveModifications = (args: CreateArgs): Modification[] => {
  try {
    return parseModifications({
      modifications: args.modifications,
      modificationsFile: args["modifications-file"],
    })
  } catch (error) {
    return fail(`Invalid modifications: ${(error as Error).message}`)
  }
}

const emitJson = (payload: unknown): void => {
  process.stdout.write(`${JSON.stringify(payload)}\n`)
}

/** The SDK returns API errors, and throws only when the request gets no answer. */
const callApi = async <T>(
  args: CreateArgs,
  auth: ResolvedAuth,
  request: () => Promise<T>,
): Promise<T> => {
  try {
    return await request()
  } catch (error) {
    return failUnreachable(auth.baseUrl, error, args.json)
  }
}

/** The config `outputDir`, when set, holds the default output file. */
const defaultOutput = (name: string): string => {
  const { outputDir } = readConfig()
  return outputDir ? join(outputDir, name) : name
}

const runImage = (args: CreateArgs): void => {
  void (async () => {
    const auth = await requireAuth({ apiKey: args["api-key"], baseUrl: args["base-url"] })
    const format = resolveFormat(args.format)
    const modifications = resolveModifications(args)

    const client = createBannerifyClient(auth)
    const outcome = normalizeSdkResult(
      await callApi(args, auth, () =>
        client.createImage(args.templateId, {
          format,
          modifications,
        }),
      ),
    )

    if (outcome.ok) {
      const written = writeOutput(
        Buffer.from(outcome.value as ArrayBuffer),
        args.out,
        defaultOutput(`${args.templateId}.${format}`),
      )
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
      return
    }

    if (args.json) failJson(outcome.error)
    failSdkError(outcome.error)
  })()
}

const runPdf = (args: CreateArgs): void => {
  void (async () => {
    const auth = await requireAuth({ apiKey: args["api-key"], baseUrl: args["base-url"] })
    const modifications = resolveModifications(args)

    const client = createBannerifyClient(auth)
    const outcome = normalizeSdkResult(
      await callApi(args, auth, () => client.createPdf(args.templateId, { modifications })),
    )

    if (outcome.ok) {
      const written = writeOutput(
        Buffer.from(outcome.value as ArrayBuffer),
        args.out,
        defaultOutput(`${args.templateId}.pdf`),
      )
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
      return
    }

    if (args.json) failJson(outcome.error)
    failSdkError(outcome.error)
  })()
}

const sharedArgs: ArgsDef = {
  templateId: { type: "positional", description: "Template ID (e.g. tpl_xxxxx)" },
  out: {
    type: "string",
    alias: "o",
    description: "Output file path. For stdout use --out=- or -o=-",
  },
  modifications: {
    type: "string",
    description: 'JSON array of modifications, e.g. \'[{"name":"title","text":"Hi"}]\'',
  },
  "modifications-file": {
    type: "string",
    description: "Path to a JSON file with a modifications array (use '-' for stdin)",
  },
  "api-key": { type: "string", description: "Override the configured API key" },
  "base-url": { type: "string", description: "Override the API base URL" },
  json: { type: "boolean", description: "Output structured JSON (machine-readable)" },
  quiet: { type: "boolean", alias: "q", description: "Suppress non-essential output" },
}

const imageCommand = defineCommand({
  meta: { name: "image", description: "Generate an image (png, jpeg, webp) from a template" },
  args: {
    ...sharedArgs,
    format: {
      type: "string",
      description: "Image format: png | jpeg | webp (default: png, or config defaultFormat)",
    },
  },
  run: (ctx) => runImage(ctx.args as unknown as CreateArgs),
})

const pdfCommand = defineCommand({
  meta: { name: "pdf", description: "Generate a PDF from a template" },
  args: sharedArgs,
  run: (ctx) => runPdf(ctx.args as unknown as CreateArgs),
})

const printHelp = (): void => {
  log.info(`Usage: bannerify create <image|pdf> <templateId> [options]

Commands:
  image <templateId>   Generate an image (png, jpeg, webp)
  pdf   <templateId>   Generate a PDF

Options:
  -o, --out <path>            Output file path. For stdout use --out=- or -o=-
  --format <png|jpeg|webp>    Image format (default: png)
  --modifications '<json>'    JSON array of modifications
  --modifications-file <path> Read modifications from a JSON file (use '-' for stdin)
  --api-key <key>             Override the configured API key
  --base-url <url>            Override the API base URL
  --json                      Output structured JSON
  -q, --quiet                 Suppress non-essential output

Example:
  bannerify create image tpl_xxx -o out.png --modifications '[{"name":"title","text":"Hello"}]'`)
}

export const createCommand = defineCommand({
  meta: { name: "create", description: "Generate images or PDFs from a template" },
  subCommands: { image: imageCommand, pdf: pdfCommand },
  run: (ctx) => {
    if (ctx.args._.length > 0) return
    printHelp()
  },
})
