# Review rounds

This document describes the contract of one round and how the helper carries it out.
[User relay](user-relay.md) and [bb threads](bb-threads.md) describe what differs in those paths.

## Contents of a round

Build a full prompt for the first round and a follow-up prompt for each later round while the reviewer conversation retains the original subject.
Tell the reviewer in the full prompt not to modify files or repository state and to use tools only for inspection and read-only checks.
Limit follow-up prompts to the later-round rules, the working-tree changes since the last review of the subject, the host response, new review scope, and per-round values that changed.

Select the prompt shape from the transport's continuation signal: `--resume-session-id` for CLI reviewers and `--follow-up` for `--agent manual`.

### First round

Start the full prompt by saying that it comes from another agent, not from the user; otherwise the reviewer applies the user's preferences for talking to them, such as the language, to its response.
Send the review method, `for-reviewer/review-method.md`, in the full prompt.
Keep the rules for composing the request-specific focus in `review-focus.md`; the host sends the composed focus as review input.
Tell the reviewer that the focus sets priorities and narrows the method or leaves its passes to a later round only where it says so explicitly.
Tell the reviewer to use the method and the response contract instead of loading other review skills.
Alongside the review method, keep in the prompt only the reviewer rules and the representation of the response in JSON.

In the reviewer rules, `for-reviewer/rules.md`, keep only the reviewer role, the read-only rule, the rule on other review skills, and the mapping of the method's results to the response fields.
Accept a response without `process_feedback` as one with an empty list.

### Later rounds

Start every follow-up prompt with the rules in `for-reviewer/later-rounds.md`, so that host text after them can replace them for one round, as a meta-review does.
[Working-tree snapshots](snapshots.md) tell the reviewer what changed since its last review of the subject.

## Input of the helper

Read round input only from the file passed to `--input-file`, so that the host's helper command consists of literal words that host permission rules can match.
Interpret first-round input as review input.
Require the literal `=== AGENT_REVIEW_RESPONSE ===` marker line in follow-up input, separating optional new scope above it from the optional host response below it.
Reject a follow-up without the marker and the marker without a follow-up signal, judged by the marker line itself rather than by the sections around it.
Reject empty input and `--follow-up` for CLI reviewers.

Run a CLI round in the review working directory: the `--cwd` path resolved against the process working directory, or the process working directory without the option.
Reject a `--cwd` that is not an existing directory before starting the round, and reject `--cwd` for `--agent manual`.

## Execution

Apply one wall-clock deadline to runtime dependency installation, reviewer session startup, the review prompt, and the single parse-repair retry.
Treat it as a bound on waiting: accept a turn that completes within the transport's timeout grace period instead of discarding a finished review.

Start the parse-repair retry only when at least 30 seconds remain in that same deadline.
Send it to the same reviewer session with the current response schema.
After malformed reviewer output, preserve `agent_cli_failed` with the parse error and raw output even when the repair attempt cannot start or times out.

After every round, close the reviewer session object, which stops the reviewer; its conversation stays resumable.
Return the reviewer's native session id in normalized CLI output.
