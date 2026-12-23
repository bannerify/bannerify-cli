import { expect, it } from "bun:test"

const run = (...args: string[]) => {
  const { exitCode, stderr } = Bun.spawnSync(["bun", "src/index.ts", ...args], {
    cwd: `${import.meta.dir}/..`,
    env: { ...process.env, BANNERIFY_API_KEY: "key", BANNERIFY_BASE_URL: "http://127.0.0.1:1" },
  })
  return { exitCode, stderr: stderr.toString() }
}

it("refuses a flag that no command has, before a request", () => {
  const { exitCode, stderr } = run("create", "image", "tpl_x", "--modification", "[]")
  expect(exitCode).toBe(1)
  expect(stderr).toContain("Unknown option --modification")
})

it("takes the known flags, their aliases and both ways to give a value", () => {
  const { stderr } = run("create", "image", "tpl_x", "-m", "[]", "--format=webp", "-o", "x", "-q")
  expect(stderr).toContain("Could not reach")
})
