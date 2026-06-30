import { readFileSync } from "node:fs";
import type { Modification } from "bannerify-js";

export type ModificationInput = {
  modifications?: string;
  modificationsFile?: string;
};

const parseJsonArray = (raw: string, source: string): Modification[] => {
  const parsed = JSON.parse(raw) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error(`${source} must contain a JSON array, got ${typeof parsed}`);
  }
  return parsed as Modification[];
};

export const parseModifications = (input: ModificationInput): Modification[] => {
  const mods: Modification[] = [];

  if (input.modificationsFile) {
    if (input.modificationsFile === "-") {
      const raw = readFileSync(0, "utf8");
      mods.push(...parseJsonArray(raw, "--modifications-file (stdin)"));
    } else {
      const raw = readFileSync(input.modificationsFile, "utf8");
      mods.push(...parseJsonArray(raw, `--modifications-file (${input.modificationsFile})`));
    }
  }

  if (input.modifications) {
    if (input.modifications === "-") {
      const raw = readFileSync(0, "utf8");
      mods.push(...parseJsonArray(raw, "--modifications (stdin)"));
    } else {
      mods.push(...parseJsonArray(input.modifications, "--modifications"));
    }
  }

  return mods;
};
