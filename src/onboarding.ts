import * as p from "@clack/prompts"
import pc from "picocolors"
import { configPath, setConfigValue } from "./lib/config.js"
import { createBannerifyClient, DEFAULT_BASE_URL } from "./lib/client.js"

const DASHBOARD_URL = "https://app.bannerify.co"
const DOCS_URL = "https://bannerify.co/docs"

export const isInteractive = (): boolean =>
  Boolean(process.stdin.isTTY && process.stdout.isTTY && !process.env.CI && !process.env.NO_COLOR)

export const onboarding = async (): Promise<boolean> => {
  p.intro(pc.bgCyan(pc.black(" bannerify ")))

  p.log.step("Welcome to Bannerify - generate images & PDFs at scale from your terminal.")

  const apiKey = await p.password({
    message: "Paste your Bannerify API key",
    mask: "*",
  })

  if (p.isCancel(apiKey)) {
    p.cancel("Onboarding canceled.")
    process.exit(1)
  }

  const s = p.spinner()
  s.start("Verifying API key...")

  try {
    const client = createBannerifyClient({ apiKey: apiKey as string, baseUrl: DEFAULT_BASE_URL })
    const { result: info, error } = await client.getInfo()
    if (error) throw new Error(error.message)
    setConfigValue("apiKey", apiKey as string)
    s.stop(`Authenticated as ${pc.bold(info.name)} (${info.id})`)
    p.outro(
      `Saved to ${pc.dim(configPath())}\n\n` +
        `Next: generate your first image\n  ${pc.cyan("bannerify create image tpl_xxxxx -o out.png")}\n` +
        `Docs: ${pc.dim(DOCS_URL)}`,
    )
    return true
  } catch (error) {
    s.stop("Could not verify the API key.")
    p.log.error((error as Error).message)
    p.log.warn(`Get your API key from ${pc.cyan(DASHBOARD_URL)}`)
    process.exit(1)
  }
}
