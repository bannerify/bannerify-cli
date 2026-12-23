import { defineCommand } from "citty"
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
import { log } from "../lib/log.js"

type TemplateArgs = ConnectionArgs & {
  id: string
  "include-layers"?: boolean
  "embed-user-id"?: string
}

type Layer = { name: string; type: string }

/** One tab-separated line for the template, then one indented line for each layer. */
const describeTemplate = (template: { id: string; name: string; layers?: Layer[] }) => [
  `${template.id}\t${template.name}`,
  ...(template.layers ?? []).map((layer) => `\t${layer.name}\t${layer.type}`),
]

const listCommand = defineApiCommand({
  meta: { name: "list", description: operations.listTemplates.description },
  args: { ...operations.listTemplates.args, ...connectionArgs },
  run: async (ctx) => {
    const args = ctx.args as unknown as TemplateArgs
    const { auth, client } = await connect(args)
    const templates = await callApi(args, auth, () =>
      client.listTemplates({
        includeLayers: args["include-layers"],
        embedUserId: args["embed-user-id"],
      }),
    )
    if (args.json) {
      emitJson({ ok: true, command: "templates list", templates })
      return
    }
    if (templates.length === 0 && !args.quiet) log.info("No templates.")
    emitLines(templates.flatMap((template) => describeTemplate(template)))
  },
})

const getCommand = defineApiCommand({
  meta: { name: "get", description: operations.getTemplate.description },
  args: { ...operations.getTemplate.args, ...connectionArgs },
  run: async (ctx) => {
    const args = ctx.args as unknown as TemplateArgs
    const { auth, client } = await connect(args)
    const template = await callApi(args, auth, () => client.getTemplate(args.id))
    if (args.json) {
      emitJson({ ok: true, command: "templates get", template })
      return
    }
    emitLines(describeTemplate(template))
  },
})

export const templatesCommand = defineCommand({
  meta: { name: "templates", description: "List the templates and their layers" },
  subCommands: { list: listCommand, get: getCommand },
  run: async (ctx) => {
    if (ctx.args._.length > 0) return
    await printGroupUsage(templatesCommand)
  },
})
