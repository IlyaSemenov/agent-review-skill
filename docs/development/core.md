# Core development

This document records ownership and invariants for `scripts/agent_review/core.ts` and their composition in `scripts/agent_review/cli.ts`.
Keep runtime review procedure in the documents linked from `skills/agent-review/SKILL.md`.

Read [User-relay development](user-relay.md) for invariants unique to `--agent manual`.
Review in a bb thread does not use the helper, but shares the reviewer rules and the working-tree snapshots described here; read [bb thread development](bb-threads.md) for its invariants.

## Ownership

Keep the reviewer's role, the read-only rule, and the meaning of the response fields in `skills/agent-review/for-reviewer/rules.md`, and the rules for later rounds in `skills/agent-review/for-reviewer/later-rounds.md`.
The helper includes these files in its prompts, and a reviewer in a bb thread reads them directly.
Keep the JSON schema, the response marker, and the prompt text about the user-relay token in `core.ts`.
Keep the rest of the transport-independent review contract in `core.ts`: round input parsing, prompt construction, JSON extraction, normalization, and parse-repair prompts.
Keep argument parsing, validation, input-file reading, standard output, normalized output, and top-level composition in `cli.ts`.
Keep reviewer sessions, the round deadline, retries, and transport failure classification in `reviewer.ts`, runtime dependency installation in `runtime.ts`, and working-tree snapshots in `snapshot.ts`.

## Round contract

Build a full prompt for the first round and a follow-up prompt for each later round while the reviewer conversation retains the original subject.
Tell the reviewer in the full prompt not to modify files or repository state and to use tools only for inspection and read-only checks.
Limit follow-up prompts to the later-round rules, the working-tree changes since the previous round, the host response, new review scope, and per-round values that changed.

Send the review method, `skills/agent-review/for-reviewer/review-method.md`, in the full prompt; it owns the review criteria, finding verification, severity, and result categories.
Keep the rules for composing the request-specific focus in the runtime focus document; the host sends the composed focus as review input.
Tell the reviewer that the focus sets priorities and narrows the method or leaves its passes to a later round only where it says so explicitly.
Tell the reviewer to use the method and the response contract instead of loading other review skills.
Alongside the review method, keep in the prompt only the reviewer rules and the representation of the response in JSON.
In the reviewer rules, keep only the reviewer role, the read-only rule, the rule on other review skills, and the mapping of the method's results to the response fields.
Have the reviewer explain the verdict in `approval_reason` and report the checks it ran and its residual risk in `verification`.
Have the reviewer report problems it runs into in the review's prompts and input in `process_feedback`, each once per conversation, and leave it empty otherwise; accept a response without the field as one with an empty list.

Start every follow-up prompt with the later-round rules, so that host text after them can replace them for one round, as a meta-review does:

- verify the host's changes, the invariants and consumers they affect, including documentation of changed behavior, and the host's rebuttals;
- run every pass of the method that the focus and the round's input allow, and a pass that the focus leaves to a later round only once a round asks for it;
- in each pass, skip only material that it already covered and that the changes do not affect; new or changed material is not covered, even when it is a fix the reviewer recommended or implements a plan it approved;
- report the polish skipped in code that a finding rewrites once that finding is settled;
- leave out of `open_questions` the questions that the host response answers or leaves for the user, unless the reviewer has something new about them.

Select the prompt shape from the transport's continuation signal: `--resume-session-id` for CLI reviewers and `--follow-up` for `--agent manual`.
Keep round numbers out of the helper and the round budget in runtime instructions.

## Input and execution

Read round input only from the file passed to `--input-file`, so that the host's helper command consists of literal words that host permission rules can match.
Interpret first-round input as review input.
Require the literal `=== AGENT_REVIEW_RESPONSE ===` marker line in follow-up input, separating optional new scope above it from the optional host response below it.
Reject a follow-up without the marker and the marker without a follow-up signal, judged by the marker line itself rather than by the sections around it.
Reject empty input and `--follow-up` for CLI reviewers.
Run a CLI round in the review working directory: the `--cwd` path resolved against the process working directory, or the process working directory without the option.
Reject a `--cwd` that is not an existing directory before starting the round, and reject `--cwd` for `--agent manual`.

Apply one wall-clock deadline to runtime dependency installation, reviewer session startup, the review prompt, and the single parse-repair retry.
Treat it as a bound on waiting: accept a turn that completes within the transport's timeout grace period instead of discarding a finished review.
Start the parse-repair retry only when at least 30 seconds remain in that same deadline.
After malformed reviewer output, preserve `agent_cli_failed` with the parse error and raw output even when the repair attempt cannot start or times out.
Send the parse-repair retry to the same reviewer session with the current response schema.
After every round, close the reviewer session object, which stops the reviewer; its conversation stays resumable.
Return the reviewer's native session id in normalized CLI output.

## Working-tree snapshots

Before sending the prompt of a CLI round whose working directory is in a Git work tree, record the working tree, including untracked files that are not ignored, as a tree object, and return its name as `snapshot`.
Stage into a temporary copy of the index inside the Git directory, with Git hooks disabled, so that Git leaves the repository's index and working tree untouched; clean and process filters configured in the repository still run.
Bound recording by `MAX_SNAPSHOT_MS`.
In the helper, also bound it by a tenth of the round budget, and count it against the round deadline.
Take no snapshots for `--agent manual`.

The snapshot command, `snapshot_cli.ts`, takes the same snapshots and prints the same text about the changes for reviews that run without the helper, such as in a bb thread.
Keep the code for both shared with the helper.
The helper takes the previous snapshot as `--since-snapshot`, only together with `--resume-session-id`, and reports a failure as `snapshot_error`; the snapshot command uses `--since` and `error`.

Given a previous snapshot, produce one of the following instructions for the reviewer.
In helper prompts, place it after the rules for later rounds.

- to list the changes with `git diff --no-relative --name-status <previous> <current>`, then diff the listed paths within the review subject, if any, as `':(top,literal)<path>'` pathspecs and verify every hunk in them, including hunks the host response does not mention, finding what changed through this diff rather than by rerunning the commands of earlier review input that show the whole subject;
- that the working tree matches the previous snapshot;
- that the changes are unavailable in this round, so it checks the current review subject, as defined by the latest review input, for changes the host response does not mention.

Never fail a round because of a snapshot: when recording fails, or the previous snapshot cannot be looked up or is not a tree, run the round without the missing parts and return the reason.
Treat only Git's "not a git repository" error as the absence of a work tree, and accept as the previous snapshot only a tree object itself, not a commit or tag that peels to one.

## Host-specific behavior

Keep host guidance in separate runtime documents next to `SKILL.md`.
Add a host-specific core branch only when the agent-agnostic path cannot remain correct, and confine host detection to that branch.
