import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

export type WriteResult = {
  path: string;
  bytes: number;
};

export const writeOutput = (buffer: Buffer, out: string | undefined, defaultName: string): WriteResult => {
  if (out === "-" || out === "/dev/stdout") {
    process.stdout.write(new Uint8Array(buffer));
    return { path: "stdout", bytes: buffer.byteLength };
  }
  const target = resolve(out ?? defaultName);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, new Uint8Array(buffer));
  return { path: target, bytes: buffer.byteLength };
};
