import { afterAll, describe, expect, it } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { createServer, type AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { join } from "node:path"

const tmp = mkdtempSync(join(tmpdir(), "bannerify-cli-create-"))
afterAll(() => rmSync(tmp, { recursive: true, force: true }))

/** A port that nothing listens on, so a request to it is refused. */
const closedPort = async (): Promise<number> => {
  const server = createServer()
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const { port } = server.address() as AddressInfo
  await new Promise<void>((resolve) => server.close(() => resolve()))
  return port
}

const run = async (...args: string[]) => {
  const proc = Bun.spawn([process.execPath, "src/index.ts", ...args], {
    cwd: join(import.meta.dir, ".."),
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, CI: "true", XDG_CONFIG_HOME: tmp, BANNERIFY_API_KEY: "" },
  })
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ])
  return { stdout, stderr, code }
}

describe("create when the API is unreachable", () => {
  for (const kind of ["image", "pdf"]) {
    it(`prints one line and exits 1 for ${kind}`, async () => {
      const baseUrl = `http://127.0.0.1:${await closedPort()}/v1`

      const { stdout, stderr, code } = await run(
        "create",
        kind,
        "tpl_x",
        "--api-key",
        "test-key",
        "--base-url",
        baseUrl,
        "--out",
        join(tmp, `out.${kind}`),
      )

      expect(code).toBe(1)
      expect(stdout).toBe("")
      expect(stderr.trim().split("\n")).toHaveLength(1)
      expect(stderr).toContain(`Could not reach ${baseUrl}: `)
      expect(stderr).not.toMatch(/\n\s+at /)
    })

    it(`prints the JSON error and exits 1 for ${kind} with --json`, async () => {
      const baseUrl = `http://127.0.0.1:${await closedPort()}/v1`

      const { stdout, stderr, code } = await run(
        "create",
        kind,
        "tpl_x",
        "--api-key",
        "test-key",
        "--base-url",
        baseUrl,
        "--out",
        join(tmp, `out.${kind}`),
        "--json",
      )

      expect(code).toBe(1)
      expect(stderr).toBe("")
      const result = JSON.parse(stdout)
      expect(result.ok).toBe(false)
      expect(Object.keys(result.error)).toEqual(["message"])
      expect(result.error.message).toStartWith(`Could not reach ${baseUrl}: `)
    })
  }
})
