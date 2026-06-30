import { DEFAULT_BASE_URL } from "./client.js";

export type ProjectInfo = {
  id: string;
  name: string;
  createdAt: string;
};

export const fetchInfo = async (apiKey: string, baseUrl = DEFAULT_BASE_URL): Promise<ProjectInfo> => {
  const url = `${baseUrl}/info?apiKey=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` } });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    throw new Error(body?.error?.message ?? `Request failed with status ${res.status}`);
  }
  return (await res.json()) as ProjectInfo;
};
