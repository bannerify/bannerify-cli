import { createClient, type Bannerify } from "bannerify-js"
import { readConfig } from "./config.js"

export const DEFAULT_BASE_URL = "https://api.bannerify.co/v1"

export type AuthSource = "flag" | "env" | "config"

export type ResolvedAuth = {
  apiKey: string
  baseUrl: string
  source: AuthSource
}

export const resolveAuth = (
  explicitApiKey?: string,
  explicitBaseUrl?: string,
): ResolvedAuth | null => {
  const config = readConfig()
  const apiKey = explicitApiKey ?? process.env.BANNERIFY_API_KEY ?? config.apiKey
  if (!apiKey) return null
  const baseUrl =
    explicitBaseUrl ?? process.env.BANNERIFY_BASE_URL ?? config.baseUrl ?? DEFAULT_BASE_URL
  let source: AuthSource = "config"
  if (process.env.BANNERIFY_API_KEY) source = "env"
  if (explicitApiKey) source = "flag"
  return { apiKey, baseUrl, source }
}

export const createBannerifyClient = (
  auth: Pick<ResolvedAuth, "apiKey" | "baseUrl">,
): Bannerify =>
  createClient(auth.apiKey, { baseUrl: auth.baseUrl })
