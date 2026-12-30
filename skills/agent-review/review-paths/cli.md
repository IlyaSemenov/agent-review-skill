# Review via CLI

This path runs the selected reviewer's locally installed CLI through the helper.

## Confirm reviewer trust

Before the first CLI round, tell the user that the selected reviewer receives the review input.

- For Codex, explain that the reviewer runs in a read-only sandbox: it can read files, run inspection commands, and use the network, but cannot write any files or use the configured MCP servers.
- For Claude Code, explain that the reviewer has only read, shell, and web tools, and its shell commands run in a sandbox that blocks writes to the project; the user's own Claude Code sandbox exceptions still apply.
- For OpenCode and pi, explain that the helper runs the reviewer with all local tool permissions approved, so it can execute commands and modify project files even though the review prompt explicitly prohibits changes.

Do not ask a sandboxed reviewer to run commands that need to write files, such as most test runners.

For Claude Code and Codex reviewers, a user request that names the reviewer counts as confirmation; state the explanation in one line and start the round.
Otherwise, and always for OpenCode and pi, obtain the user's explicit confirmation once for the review session.

## Configure the reviewer

Pass the selected reviewer as `--agent <identifier>` on every round.
Keep the same reviewer throughout one review because each `session_id` names one conversation of that reviewer's CLI.

Pass `--model` only when the user explicitly requested a specific model, and pass `--reasoning` only when the user explicitly requested a reasoning level.
Never select, infer, or discover either value on the user's behalf; when a value was not requested, omit its flag so the reviewer CLI uses its configured default.
Forward requested values unchanged and pass them again on every resume round.

The helper maps `--reasoning` to the selected reviewer's own reasoning option, and the reviewer CLI validates the value.
When `SKILL.md` links a reviewer-specific runtime document, follow it for value syntax and capability limits.

## Run round 1

Use the repository root as the review working directory when reviewing a project, including a plan for changes to it.
Otherwise, choose a working directory that contains any files the reviewer needs to read.
Pass its absolute path through `--cwd` on every round, spelled the same way.
Create a new directory for each review's input files in your scratch directory or, if you have none, with `mktemp -d /tmp/agent-review.XXXXXX`.
Write each round's input to a new file in that directory with your file-writing tool.
Pass that file through `--input-file` and invoke the helper by the absolute path of `scripts/agent_review.ts` in the skill directory as you loaded it, without resolving symlinks.
Spell that path the same way on every round, and quote it only when it contains characters that require shell quoting.
Write the helper command on one line as literal words: no shell variables, substitutions, pipes, redirections, or heredocs.

First-round input is the review subject and its review focus:

```text
Review docs/plan.md and src/reviewer.py.

Review focus:
- Missing decisions and retry behavior.
- <focus composed according to review-focus.md>
```

```bash
node /path/to/agent-review/scripts/agent_review.ts --agent claude --cwd /path/to/repo --input-file /path/to/review-input/round-1.md
```

The helper sends the full reviewer role, rules, subject, and response contract.

## Resume later rounds

Pass the previous output's `session_id` value through `--resume-session-id`.
Supply the changes to the review subject:

- For files in the working tree that Git does not ignore, pass through `--since-snapshot` the `snapshot` value of the last round that reviewed the same subject and was not cancelled.
  If the output of that round has no `snapshot`, ask the reviewer to check the current subject for changes that the host response does not mention.
- For other material, send its changed text or the path where the reviewer can read its current version.

Omit `--since-snapshot` in the round that introduces a new review subject, such as the next commit in a series or an implemented part of a plan.

Write every later round's input to a new file that contains the response marker line, as described in [Review loop](../review-loop.md).
With `--since-snapshot`, the helper gives the reviewer commands that show the working-tree changes since that round, when it can compute them; do not paste diffs into the host response.
Do not give a diff command for the subject under review in such a round, even when its changes have been staged or committed since: the snapshots compare file contents regardless of the index and commits, and your command would conflict with the helper's.
Give a command only for new scope that the reviewer has not received yet.

```text
=== AGENT_REVIEW_RESPONSE ===
Accepted: added retry-with-backoff to publish().
Rejected: the caller already holds the lock, so the proposed mutex is redundant.
```

```bash
node /path/to/agent-review/scripts/agent_review.ts --agent claude --cwd /path/to/repo --resume-session-id 0199a6f2-4c1e-7d30-9b8a-3f5e2d1c0a47 --since-snapshot 9c1e4d7a2b3f5e6081a9c7d2e4f6b8a0c1d3e5f7 --input-file /path/to/review-input/round-2.md
```

The helper sends the rules for later rounds with the round input and does not repeat the role, original subject, method, or schema.
If a round returns `reason: session_lost`, start a new review with the complete current subject and a concise summary of settled issues, and keep the issue history across that restart.

Keep referenced review files under the review working directory because the helper does not grant the reviewer additional readable-directory roots.

## Cancel a round

To [cancel a round](../review-loop.md#cancel-a-round), stop the helper process, for example by stopping its background task; this also stops the reviewer.
If the helper has already printed its result, treat it as a response to a cancelled round.

Continue with the last `session_id` that a round returned, or start a new review if there is none.

## Timeouts and operational errors

Each round times out after 900 seconds by default.
When the user requests a different limit, pass it as `--timeout-seconds` on every round.

If a sandboxed launch returns `auth_unavailable`, rerun the same helper command with the required escalation before diagnosing reviewer authentication.
The first CLI round installs the helper's runtime dependencies below `~/.cache/agent-review`.
If it returns `dependency_unavailable`, allow network access and rerun the same command.
If it returns `sandbox_restriction`, rerun the same command with the required escalation.
If it returns `agent_cli_unavailable`, tell the user that the selected reviewer's CLI is not installed or not on `PATH`.

Stop the review loop on every `kind: operational_error` for which no rerun or new review is prescribed above, including `agent_cli_unavailable` and `auth_unavailable` from a launch that was not sandboxed, and when a rerun returns a reason that an earlier launch of the same round already returned.
Report its reason and message instead of treating it as review feedback.
When its reason is `timeout`, do not retry with a larger timeout; let the user decide whether to diagnose the reviewer or start another review.

## Output contract

The helper prints normalized JSON with this shape:

```json
{
  "session_id": "...",
  "snapshot": "...",
  "verdict": "approve",
  "issues": [],
  "open_questions": [],
  "loop_signal": false,
  "approval_reason": "...",
  "verification": "...",
  "process_feedback": []
}
```

Use `session_id` for the next helper invocation.
The helper returns `snapshot` when it recorded the working tree, which requires the review working directory to be in a Git work tree.
It returns `snapshot_error` when it could not record the snapshot or look up the previous one; `snapshot` is still present in the latter case.
When the output has `snapshot_error`, tell the user its message in one line and continue the review.
