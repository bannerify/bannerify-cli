import { onboarding } from "../onboarding.js";
import { log } from "./log.js";
import { resolveAuth, type ResolvedAuth } from "./client.js";
import { fail } from "./errors.js";

const DASHBOARD_URL = "https://app.bannerify.co";

export const requireAuth = async (opts: {
  apiKey?: string;
  baseUrl?: string;
}): Promise<ResolvedAuth> => {
  const auth = resolveAuth(opts.apiKey, opts.baseUrl);
  if (auth) return auth;

  // Interactive terminals get guided onboarding; agents / CI / pipes fail fast.
  const isTTY = Boolean(process.stdin.isTTY && process.stdout.isTTY && !process.env.CI);
  if (isTTY) {
    await onboarding();
    return resolveAuth(undefined, opts.baseUrl) ?? fail("No API key configured after onboarding.");
  }

  return fail(
    `No API key found. Set one with:\n  bannerify config set apiKey <key>\n` +
      `or export ${log.bold("BANNERIFY_API_KEY")} in your environment,\n` +
      `or pass ${log.bold("--api-key")}.\n` +
      `Get a key at ${DASHBOARD_URL}`,
  );
};
