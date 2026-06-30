import pc from "picocolors";

const write = (msg: string): void => {
  process.stderr.write(`${msg}\n`);
};

export const log = {
  info: (msg: string): void => write(msg),
  step: (msg: string): void => write(`${pc.cyan(">")} ${msg}`),
  success: (msg: string): void => write(`${pc.green("+")} ${msg}`),
  warn: (msg: string): void => write(`${pc.yellow("!")} ${msg}`),
  error: (msg: string): void => write(`${pc.red("x")} ${msg}`),
  dim: (msg: string): string => pc.dim(msg),
  bold: (msg: string): string => pc.bold(msg),
};
