import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, test } from "node:test"

import { main } from "./snapshot_cli.ts"

describe("snapshot command", () => {
  let cwd: string

  beforeEach(async () => {
    cwd = await mkdtemp(join(tmpdir(), "agent-review-snapshot-cli-"))
  })

  afterEach(async () => {
    await rm(cwd, { recursive: true, force: true })
  })

  async function run(...args: string[]) {
    let output = ""
    const exitCode = await main(args, (text) => {
      output += text
    })
    return { exitCode, ...JSON.parse(output) }
  }

  test("prints a snapshot and the changes since an earlier one", async () => {
    execFileSync("git", ["init", "--quiet"], { cwd })
    const { snapshot, changes } = await run("--cwd", cwd)
    assert.equal(changes, undefined)

    await writeFile(join(cwd, "new.txt"), "new")
    const next = await run("--cwd", cwd, "--since", snapshot)

    assert.notEqual(next.snapshot, snapshot)
    assert.ok(
      next.changes.includes(
        `git diff --no-relative --name-status ${snapshot} ${next.snapshot}`,
      ),
    )
  })

  test("tells the reviewer when the changes are unavailable", async () => {
    execFileSync("git", ["init", "--quiet"], { cwd })
    const result = await run("--cwd", cwd, "--since", "a".repeat(40))
    assert.equal(result.exitCode, 0)
    assert.match(result.changes, /are unavailable in this round/)
    assert.match(result.error, /missing or is not a tree/)
  })

  test("omits the snapshot outside a Git work tree and explains why a previous one cannot be compared", async () => {
    assert.deepEqual(await run("--cwd", cwd), { exitCode: 0 })
    const { error } = await run("--cwd", cwd, "--since", "a".repeat(40))
    assert.match(error, /^A previous snapshot was given, but/)
  })

  test("rejects invalid arguments", async () => {
    for (const args of [[], ["--cwd", cwd, "--since", "HEAD"], ["--other"]]) {
      const { exitCode, error } = await run(...args)
      assert.equal(exitCode, 1)
      assert.ok(error)
    }
  })
})
