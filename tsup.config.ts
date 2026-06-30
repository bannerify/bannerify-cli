import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  target: "node18",
  splitting: false,
  sourcemap: false,
  clean: true,
  dts: false,
  // Bundle every dependency into a single, fast-cold-start file (no runtime node_modules needed).
  noExternal: [/.*/],
  banner: { js: "#!/usr/bin/env node" },
  onSuccess: async () => {
    const { chmodSync } = await import("node:fs");
    chmodSync("dist/index.js", 0o755);
  },
});
