import { defineCommand } from "citty";
import pc from "picocolors";
import { requireAuth } from "../lib/auth.js";
import { fetchInfo } from "../lib/info.js";
import { log } from "../lib/log.js";

type WhoamiArgs = {
  "api-key"?: string;
  "base-url"?: string;
  json?: boolean;
};

export const whoamiCommand = defineCommand({
  meta: { name: "whoami", description: "Verify your API key and show the linked project" },
  args: {
    "api-key": { type: "string", description: "Override the configured API key" },
    "base-url": { type: "string", description: "Override the API base URL" },
    json: { type: "boolean", description: "Output structured JSON" },
  },
  run: async (ctx) => {
    const args = ctx.args as unknown as WhoamiArgs;
    const auth = await requireAuth({ apiKey: args["api-key"], baseUrl: args["base-url"] });
    try {
      const info = await fetchInfo(auth.apiKey, auth.baseUrl);
      if (args.json) {
        process.stdout.write(`${JSON.stringify({ ok: true, project: info, keySource: auth.source })}\n`);
        return;
      }
      log.success(`Authenticated as ${pc.bold(info.name)}`);
      log.info(`  project id: ${info.id}`);
      log.info(`  created:    ${info.createdAt}`);
      log.info(`  key source: ${auth.source}`);
    } catch (error) {
      const message = (error as Error).message;
      if (args.json) {
        process.stdout.write(`${JSON.stringify({ ok: false, error: { message } })}\n`);
        process.exit(1);
      }
      log.error(message);
      process.exit(2);
    }
  },
});
