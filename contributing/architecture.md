# Architecture

The skill consists of instructions in Markdown, which the host and the reviewer follow, and two commands that the host runs:

- `scripts/agent_review.ts`, the **helper**, runs one round of a review via CLI or prepares one for user relay.
- `scripts/snapshot.ts`, the **snapshot command**, records the working tree for reviews that run without the helper, such as in a bb thread.

Paths in this document and its parts are relative to `skills/agent-review/` unless they start with `skills/`.

## Roles

- **Developer agent** — the agent modifying this repository.
- **Host agent** — the agent executing the installed skill for a user.
- **Reviewer agent** — the peer agent evaluating the host agent's artifact.
- **User** — the person directing the host and, when review runs via user relay, carrying messages between sessions.

## How a review runs

One review is a sequence of rounds controlled by the host agent:

1. The user asks a host agent to obtain a peer review.
2. The host identifies the review subject and selects whether the review runs via CLI, via user relay, or in a bb thread according to `SKILL.md`.
3. The reviewer receives the full subject and review instructions in the first round of its conversation; a later subject in the same conversation arrives as new scope.
4. The reviewer returns feedback to the host through a CLI, through the user relay, or through bb.
5. The host judges the feedback and changes the reviewed artifact when appropriate.
6. If another round is useful, the same reviewer conversation receives the host's response, relevant changes, and any new scope instead of the full subject.
7. When the subject is a change to project files, a prose round checks how the change reads, such as its texts, names, and the order of its code and tests; earlier rounds do not look for wording and placement problems.
   When the first review of the change already focuses on texts, it covers these checks instead.
8. The host stops when further review is not useful and reports the outcome to the user.

When the reviewed subject is a plan that the host then implements, the same reviewer conversation continues with each implemented part before the host commits it.

The host keeps the round budget, which the runtime instructions define; the helper knows nothing about round numbers.

## Responsibilities

The reviewer's rules are files that every review path shares: the helper includes them in its prompts, and a reviewer in a bb thread reads them directly.

- `for-reviewer/rules.md` holds the reviewer's role, the read-only rule, and the meaning of the response fields.
- `for-reviewer/later-rounds.md` holds the rules for later rounds.
- `for-reviewer/review-method.md` owns the review criteria, finding verification, severity, and result categories.

The modules of `scripts/agent_review/` implement both commands.
In this documentation, **core** means the behavior of the helper that does not depend on how the reviewer is reached, while **CLI transport** means running a named reviewer through its CLI.

- `core.ts` holds the transport-independent review contract: round input parsing, prompt construction, the JSON schema, the response marker, the prompt text about the user-relay token, JSON extraction, normalization, and parse-repair prompts.
  It imports no other module of the skill.
- `cli.ts` composes the helper: argument parsing, validation, input-file reading, standard output, and normalized output.
- `reviewer.ts` holds reviewer sessions, the round deadline, retries, and transport failure classification.
- `runtime.ts` installs and loads the runtime dependencies.
- `snapshot.ts` records working-tree snapshots for both commands.
- `snapshot_cli.ts` composes the snapshot command.

Do not move or rename `scripts/agent_review.ts`: users allow the helper by this path in the permission settings of their agents, as the README tells them to.

## Host-specific behavior

Guidance for a particular host belongs in `hosts/`, not in the core.
Add a host-specific core branch only when the agent-agnostic path cannot remain correct, and confine host detection to that branch.

## Parts

Read every part whose files or behavior a change affects; some files belong to several parts.
A change to user relay needs both its own document and the one on review rounds.
`SKILL.md` selects the review path as [How a review runs](#how-a-review-runs) describes; for a change to what it says about one path, read the part on that path.

- [Review rounds](architecture/review-rounds.md) (`for-reviewer/`, `review-focus.md`, `review-loop.md`, `plan-and-implementation.md`, `meta-review.md`, `scripts/agent_review/core.ts`, `scripts/agent_review/cli.ts`, the deadline and the parse-repair retry in `scripts/agent_review/reviewer.ts`): what each round sends, how the helper reads its input, and how it treats time limits and malformed responses.
- [Working-tree snapshots](architecture/snapshots.md) (`scripts/snapshot.ts`, `scripts/agent_review/snapshot.ts`, `scripts/agent_review/snapshot_cli.ts`, `describeChanges()` in `core.ts`): how the reviewer learns what changed since its last review of the subject.
- [CLI reviewers](architecture/cli-reviewers.md) (`review-paths/cli.md`, `hosts/`, `reviewers/`, `scripts/agent_review/reviewer.ts`, `scripts/agent_review/runtime.ts`, `scripts/agent_review/runtime/`): the boundary with withagent, reviewer permissions, failures, and runtime dependencies.
- [User relay](architecture/user-relay.md) (`review-paths/user-relay.md`, `--agent manual`): what differs when the user carries the messages.
- [bb threads](architecture/bb-threads.md) (`review-paths/bb.md`): how the host runs a reviewer as its child thread, and what must hold while the user can write to that thread.
