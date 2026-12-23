import { log } from "./log.js"

/**
 * The progress of a render on stderr: one line that changes in a terminal, else a line at each
 * tenth, so a log does not get a line per frame.
 */
export const createProgress = (quiet: boolean) => {
  const isTerminal = Boolean(process.stderr.isTTY)
  let shown = -1
  let isOpen = false

  const end = () => {
    if (isOpen) process.stderr.write("\n")
    isOpen = false
  }

  return {
    end,
    message: (text: string) => {
      if (quiet) return
      end()
      log.step(text)
    },
    update: (fraction: number) => {
      const percent = Math.floor(fraction * 100)
      const step = isTerminal ? percent : percent - (percent % 10)
      if (quiet || step <= shown) return
      shown = step
      if (!isTerminal) return log.step(`Rendering ${step}%`)
      process.stderr.write(`\rRendering ${step}%`)
      isOpen = true
    },
  }
}
