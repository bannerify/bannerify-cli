import type { Bannerify, RenderVideoEvent } from "bannerify-js"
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
  failApi,
  printGroupUsage,
  warn,
} from "../lib/command.js"
import type { ResolvedAuth } from "../lib/client.js"
import { failUnreachable } from "../lib/errors.js"
import { modificationArgs, type ModificationArgs, resolveModifications } from "../lib/input.js"
import { createProgress } from "../lib/progress.js"

type VideoArgs = ConnectionArgs & ModificationArgs & { templateId: string; id: string }

/** Reads the events of a video to its end: progress on stderr, the URL of the MP4 as the result. */
const follow = async (
  args: VideoArgs,
  auth: ResolvedAuth,
  events: () => ReturnType<Bannerify["renderVideo"]>,
  videoId?: string,
): Promise<{ id?: string; url: string }> => {
  const progress = createProgress(Boolean(args.quiet))
  let id = videoId
  let last: Extract<RenderVideoEvent, { type: "done" | "error" }> | undefined
  try {
    for await (const event of await events()) {
      if (event.type === "created") {
        id = event.id
        warn(event.warnings)
        progress.message(`Video ${id}`)
      } else if (event.type === "queued") {
        progress.message(`Waiting for ${event.ahead} render(s) ahead`)
      } else if (event.type === "progress") {
        progress.update(event.progress)
      } else {
        last = event
      }
    }
  } catch (error) {
    progress.end()
    return failUnreachable(auth.baseUrl, error, args.json)
  }
  progress.end()
  if (last?.type === "done") return { id, url: last.url }
  return failApi(args, last?.error ?? { message: "The render ended without a video" })
}

const createCommand = defineApiCommand({
  meta: { name: "create", description: "Start a video and print its id, without waiting" },
  args: { ...operations.renderVideo.args, ...modificationArgs, ...connectionArgs },
  run: async (ctx) => {
    const args = ctx.args as unknown as VideoArgs
    const { auth, client } = await connect(args)
    const modifications = resolveModifications(args)
    const video = await callApi(args, auth, () =>
      client.createVideo(args.templateId, { modifications }),
    )
    if (args.json) {
      emitJson({ ok: true, command: "video create", templateId: args.templateId, ...video })
      return
    }
    emitLines([video.id])
  },
})

const getCommand = defineApiCommand({
  meta: { name: "get", description: operations.getVideo.description },
  args: { ...operations.getVideo.args, ...connectionArgs },
  run: async (ctx) => {
    const args = ctx.args as unknown as VideoArgs
    const { auth, client } = await connect(args)
    const video = await callApi(args, auth, () => client.getVideo(args.id))
    if (args.json) {
      emitJson({ ok: true, command: "video get", video })
      return
    }
    emitLines(Object.entries(video).map(([name, value]) => `${name}: ${value}`))
  },
})

const renderCommand = defineApiCommand({
  meta: { name: "render", description: operations.renderVideo.description },
  args: { ...operations.renderVideo.args, ...modificationArgs, ...connectionArgs },
  run: async (ctx) => {
    const args = ctx.args as unknown as VideoArgs
    const { auth, client } = await connect(args)
    const modifications = resolveModifications(args)
    const video = await follow(args, auth, () =>
      client.renderVideo(args.templateId, { modifications }),
    )
    if (args.json) {
      emitJson({ ok: true, command: "video render", templateId: args.templateId, ...video })
      return
    }
    emitLines([video.url])
  },
})

const waitCommand = defineApiCommand({
  meta: { name: "wait", description: "Wait for a video that renders, and print its URL" },
  args: { ...operations.getVideo.args, ...connectionArgs },
  run: async (ctx) => {
    const args = ctx.args as unknown as VideoArgs
    const { auth, client } = await connect(args)
    const video = await follow(args, auth, () => client.watchVideo(args.id), args.id)
    if (args.json) {
      emitJson({ ok: true, command: "video wait", ...video })
      return
    }
    emitLines([video.url])
  },
})

export const videoCommand = defineCommand({
  meta: { name: "video", description: "Render video templates" },
  subCommands: {
    create: createCommand,
    get: getCommand,
    render: renderCommand,
    wait: waitCommand,
  },
  run: async (ctx) => {
    if (ctx.args._.length > 0) return
    await printGroupUsage(videoCommand)
  },
})
