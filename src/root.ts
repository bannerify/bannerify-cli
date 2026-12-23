import { defineCommand } from "citty"
import pc from "picocolors"
import pkg from "../package.json"
import { configCommand } from "./commands/config.js"
import { createCommand } from "./commands/create.js"
import { templatesCommand } from "./commands/templates.js"
import { urlCommand } from "./commands/url.js"
import { videoCommand } from "./commands/video.js"
import { whoamiCommand } from "./commands/whoami.js"
import { configPath, readConfig } from "./lib/config.js"
import { onboarding, isInteractive } from "./onboarding.js"

const ROOT_HELP = `
${pc.bold("bannerify")} ${pc.dim(`v${pkg.version}`)}  Generate images, PDFs & videos at scale from your terminal.

${pc.bold("Usage:")}
  bannerify <command> [subcommand] [options]

${pc.bold("Commands:")}
  config     Manage persistent configuration (API key, base URL, ...)
  create     Generate an image or PDF from a template, or store it and get its URL
  video      Render a video template (beta)
  templates  List your templates and their layers
  url        Print a signed URL of a template
  whoami     Verify your API key and show the linked project

${pc.bold("Global options:")}
  --help, -h     Show help for a command
  --version, -v  Print the CLI version

${pc.bold("Getting started:")}
  ${pc.cyan("bannerify")}                       Run onboarding (interactive)
  ${pc.cyan("bannerify config set apiKey <key>")}  Or set an API key non-interactively

${pc.dim(`Config: ${configPath()}`)}`

export const rootCommand = defineCommand({
  meta: {
    name: "bannerify",
    version: pkg.version,
    description: "Generate images, PDFs & videos at scale from your terminal.",
  },
  args: {
    version: { type: "boolean", alias: "v", description: "Print the CLI version" },
  },
  subCommands: {
    config: configCommand,
    create: createCommand,
    video: videoCommand,
    templates: templatesCommand,
    url: urlCommand,
    whoami: whoamiCommand,
  },
  run: async (ctx) => {
    if (ctx.args._.length > 0) return
    if (ctx.args.version) {
      process.stdout.write(`${pkg.version}\n`)
      return
    }
    if (!readConfig().apiKey && isInteractive()) {
      await onboarding()
      return
    }
    process.stderr.write(`${ROOT_HELP}\n`)
  },
})
