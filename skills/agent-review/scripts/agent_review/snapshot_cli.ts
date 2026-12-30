import { resolve } from "node:path"
import process from "node:process"
import { parseArgs } from "node:util"

import { describeChanges, errorMessage } from "./core.ts"
import {
  MAX_SNAPSHOT_MS,
  SNAPSHOT_PATTERN,
  takeRoundSnapshot,
} from "./snapshot.ts"

/**
 * Takes a working-tree snapshot for a host that runs a round without the review helper.
 * Prints its name and, given the snapshot of the previous round, the paragraph that points the reviewer at the changes since it.
 */
export async function main(
  argv = process.argv.slice(2),
  writeStdout: (text: string) => void = (text) => process.stdout.write(text),
): Promise<number> {
  const print = (output: Record<string, unknown>) =>
    writeStdout(`${JSON.stringify(output, undefined, 2)}\n`)

  let cwd: string
  let since: string | undefined
  try {
    const { values } = parseArgs({
      args: argv,
      options: { cwd: { type: "string" }, since: { type: "string" } },
    })
    if (!values.cwd) throw new Error("--cwd is required")
    if (values.since !== undefined && !SNAPSHOT_PATTERN.test(values.since))
      throw new Error("--since must be the name of an earlier snapshot")
    cwd = resolve(values.cwd)
    since = values.since
  } catch (error) {
    print({ error: errorMessage(error) })
    return 1
  }

  const result = await takeRoundSnapshot({
    cwd,
    since,
    timeoutMs: MAX_SNAPSHOT_MS,
  })
  print({
    snapshot: result.snapshot,
    changes:
      since === undefined
        ? undefined
        : describeChanges(result.changes ?? { unavailable: true }),
    error: result.error,
  })
  return 0
}
