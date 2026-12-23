import type { EngineInterface, Register } from 'claude-code'
import { type Found, backticksRefusal, substitutedBacktick } from './backticks.ts'
import { type Stall, stdinRefusal, stdinStall } from './stdin.ts'

// A step that reads stdin with nothing to feed it can wait for good
// (stdin.ts has the model), so the command is refused before it runs. A fault
// in the model lets the command run: a guard that broke every Bash call would
// cost more than the stall it guards against.
function stallIn(command: string): Stall | undefined {
  try {
    return stdinStall(command)
  } catch {
    return undefined
  }
}

// A backtick bash would run as a command substitution is refused before it
// runs (backticks.ts has the model); a fault in the model lets the command
// run, as the stdin guard's does.
function backtickIn(command: string): Found | undefined {
  try {
    return substitutedBacktick(command)
  } catch {
    return undefined
  }
}

// The reading is the input tokens the last response was answered over, so it
// trails the live window by that response's output and any tool results since.
async function reading($: EngineInterface): Promise<string> {
  const { context } = await $.session.usage()
  const at = new Date(await $.clock.now()).toISOString()

  return context.tokens === undefined
    ? `context: no reading at ${at}; the live window has had no response yet (window ${context.window})`
    : `context: ${context.tokens} tokens of ${context.window} (${context.percent ?? '?'}%) at ${at}`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.tool.register({
      name: 'read',
      description:
        "Reads this session's context fill: the input tokens the last response was answered over, the model's window, and the percentage, as the status line has them. Takes no input.",
    })

    return next(e)
  })

  on('tool.call', { tool: 'mcp__context-meter__read' }, async $ => ({
    result: await reading($),
  }))

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const stall = stallIn(e.command)
    if (stall !== undefined) {
      $.ui.log(`stdin guard: refused line ${stall.line}, which reads stdin with nothing to feed it`)
      return { deny: stdinRefusal(stall) }
    }

    const backtick = backtickIn(e.command)
    if (backtick !== undefined) {
      $.ui.log(`backticks guard: refused line ${backtick.line}, which bash would run as a command substitution`)
      return { deny: backticksRefusal(backtick) }
    }

    return next(e)
  })
}
