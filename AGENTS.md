# Agent Review Development

You are developing the `agent-review` skill in `skills/agent-review/`, not running a review as its host or reviewer.

## How a review runs

One review is a sequence of rounds controlled by the host agent:

1. The user asks a host agent to obtain a peer review.
2. The host identifies the review subject and selects whether the review runs via CLI, via user relay, or in a bb thread according to `skills/agent-review/SKILL.md`.
3. The reviewer receives the full subject and review instructions in the first round of its conversation; a later subject in the same conversation arrives as new scope.
4. The reviewer returns feedback to the host through a CLI, through the user relay, or through bb.
5. The host judges the feedback and changes the reviewed artifact when appropriate.
6. If another round is useful, the same reviewer conversation receives the host's response, relevant changes, and any new scope instead of the full subject.
7. When the subject is a change to project files, a prose round checks how the change reads, such as its texts, names, and the order of its code and tests; earlier rounds do not look for wording and placement problems.
   When the first review of the change already focuses on texts, it covers these checks instead.
8. The host stops when further review is not useful and reports the outcome to the user.

When the reviewed subject is a plan that the host then implements, the same reviewer conversation continues with each implemented part before the host commits it.

`scripts/agent_review.ts`, the helper, implements one round of this process for review via CLI and user relay; in a bb thread, the host runs the round with the `bb` CLI.
In this documentation, **core** means its transport-independent behavior, while **CLI transport** means the shared CLI-review execution path.

The snapshot command, `scripts/snapshot.ts`, records the working tree for reviews that run without the helper, such as in a bb thread.
Keep both executable entrypoints thin.
Keep the implementation and its colocated tests in `scripts/agent_review/`.
Organize modules around cohesive responsibilities and update the linked development documents when those boundaries change.

Use these role names consistently while editing the skill:

- **Developer agent** — the agent modifying this repository.
- **Host agent** — the agent executing the installed skill for a user.
- **Reviewer agent** — the peer agent evaluating the host agent's artifact.
- **User** — the person directing the host and, when review runs via user relay, carrying messages between sessions.

Keep developer instructions in this file and its linked development documents.
Keep runtime instructions for the host agent in `skills/agent-review/SKILL.md` and its linked runtime documents.
Do not place instructions addressed to a running host or reviewer in developer documentation.

## Where to make changes

Classify the requested change by where it acts in the review flow, then read the matching document before editing:

- Changes to the reviewer rules, helper input, prompt construction, round behavior, working-tree snapshots, response fields, normalization, retries, timeout, or helper output: read [Core development](docs/development/core.md).
- Changes to `--agent manual`, user relay, relay prompts, or lenient interpretation of pasted reviewer responses: read both [User-relay development](docs/development/user-relay.md) and [Core development](docs/development/core.md).
- Changes to how a named reviewer is invoked, resumed, parsed, registered, or diagnosed, or to the helper's runtime dependencies: read [CLI reviewer development](docs/development/cli-reviewers.md).
- Changes to how a reviewer runs in a bb thread: read [bb thread development](docs/development/bb-threads.md).
- Changes to instructions followed by a host running the installed skill: edit the matching runtime document selected by `skills/agent-review/SKILL.md` and read the development document for the behavior being documented.
- Changes to review criteria, finding verification, or severity: change `skills/top-down-review/review-method.md` in [top-down-review](https://github.com/IlyaSemenov/top-down-review-skill), then run `bun run sync-review-method`.
  Never edit `skills/agent-review/for-reviewer/review-method.md` here.

Read every listed document when a task spans multiple areas.

## Changes after a meta-review

When a change responds to a meta-review, write each new or changed rule for the common cases within its scope, rather than only for the incident the meta-review describes.
Depending on the rule, these cases may include the kinds of subjects reviewed, usually code changes, plans, and documents in product projects, the review paths it affects, or both.
When the change is reviewed, state in the review input that the incident is one example and name those common cases.

## Commands

```bash
bun run types
bun run lint
bun test
bun run sync-review-method
```

## Documentation rules

- Keep the concrete reviewer list only in `skills/agent-review/SKILL.md` and `README.md`.
- Keep the files that the reviewer reads in `skills/agent-review/for-reviewer/`; the other runtime documents are for the host.
- Keep the runtime guidance for each review path in its own document in `skills/agent-review/review-paths/`.
  Put the path's exceptions to shared rules there too: for example, `review-paths/bb.md`, not `review-loop.md`, says that a bb thread does not use the response marker line.
  Among the runtime documents shared by all paths, only `SKILL.md` lists the paths.
- When you add a review path, do not reword a concrete rule in a shared runtime document to cover it.
  For example, keep "do not pass `--since-snapshot`" instead of "do not pass the previous snapshot", and state the equivalent for the new path in its own document.
- Keep host-specific runtime guidance in `skills/agent-review/hosts/` and reviewer-specific runtime guidance in `skills/agent-review/reviewers/`.
- Keep `SKILL.md` as the runtime router and move detailed instructions into its linked runtime documents.
- Write project names in prose as Claude Code, Codex, and OpenCode; use lowercase only for CLI commands and `--agent` identifiers.
- Use `…` only for genuinely open sets, not for the concrete reviewer list.
