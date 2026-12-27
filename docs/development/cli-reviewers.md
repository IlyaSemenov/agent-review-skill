# CLI reviewer development

This document records the boundary of the CLI transport, which runs reviewers through [withagent](https://github.com/IlyaSemenov/withagent), and the workflow for changing a reviewer integration.
Keep shared orchestration rules in [Core development](core.md).

## Runtime dependencies

Keep the helper's runtime npm dependencies only in `scripts/agent_review/runtime/package.json`:

- Pin exact versions and commit the matching `package-lock.json`.
- Regenerate the lockfile with `npm install --package-lock-only --ignore-scripts` in that directory after every manifest change.
- Keep the root `devDependencies` entry for `withagent` at the same exact version; it provides types, and the tests import it.
- When updating all npm dependencies, include the runtime manifest.
- After changing the runtime manifest, rerun the live two-round check for every reviewer; mocked tests cannot validate native CLI compatibility.

Keep installation and loading in `scripts/agent_review/runtime.ts`:

- Install the locked dependency set with `npm ci` into `${XDG_CACHE_HOME:-~/.cache}/agent-review/<hash>`, where the hash covers the runtime manifest and lockfile.
- Install into a temporary sibling directory and rename it into place; treat an existing hash directory as a complete install.
- In the helper, never import runtime dependencies statically, except for their types; load them by resolving from the hash directory.
- Count installation against the round deadline.

## Boundary

Keep `scripts/agent_review/reviewer.ts` responsible for the round deadline, the parse-repair retry, reviewer permissions, and transport failure classification.
Delegate the following responsibilities to withagent:

- resume exactly the requested conversation or fail;
- limit startup and turns;
- answer approval requests: deny them in the `native` and `read-only` modes when there is no handler, and approve them in `full`;
- stop the reviewer and make a bounded attempt to stop its descendants.

Fix defects in these behaviors in withagent.
Keep host-facing rules for a named reviewer in `skills/agent-review/reviewers/<identifier>.md`.

### Sessions

- Open one withagent session per round with `createSession()`, and close it after the round.
- Use its `id` as the helper's `session_id`, and pass it back as `resume`.
- Keep that session identifier internal to the host review loop and do not expose a user-facing continuation command.

### Deadlines

- Bound session startup and each turn by the time that remains in the round.
- Accept a turn that withagent returns shortly after the deadline; do not discard a finished review.

### Model and reasoning

Forward `--model` and `--reasoning` unchanged as `model` and `effort`, and let the reviewer CLI validate them.

### Failures

Map withagent error codes to helper failure reasons in `REASONS`.
Detect sandbox and network restrictions in `classifyFailure()` because withagent has no dedicated error codes for them:

- If the operating system blocks startup, recognize EPERM or EACCES in the error's `cause` as `sandbox_restriction`.
- Recognize other restrictions as `sandbox_restriction` or `dependency_unavailable` by the error message.

Take stderr into account only when the reviewer has exited by itself: otherwise the error message already tells the reason, and stderr can hold unrelated diagnostics.

### Permissions

Treat CLI reviewers as user-selected trusted local agents.
Keep network access and web search available to reviewers.
Keep the permission mode of each reviewer in `PERMISSIONS`, and choose the first one that fits:

1. `read-only`, when withagent supports it for the reviewer.
   It turns off MCP servers.
   Claude Code merges its settings with the user's own, so the user's `excludedCommands`, `allowWrite`, and `additionalDirectories` still apply.
   Codex needs `web_search="live"` in `NATIVE_ARGS` for web search.
2. `native`, when the reviewer runs inspection commands without asking, as pi does.
   In `full`, pi would also trust the settings and extensions of the reviewed project.
3. `full`, when the reviewer asks for approval, which nobody can give during a review.

Keep the generated reviewer prompt responsible for prohibiting file and repository changes for every reviewer.

Verify a permission change live on both a new and a resumed session, with write attempts:

- in the repository;
- in the home directory;
- through every remaining tool.

## Adding or changing a reviewer

1. For a new reviewer, add its withagent name to `AVAILABLE_AGENTS` and its permission mode to `PERMISSIONS`.
2. For a new reviewer or the changed behavior, run two successful live rounds through the helper, covering first-run installation, session creation, and resume with recalled context.
   Separately verify:
   - a missing session;
   - authentication failures;
   - model and reasoning forwarding;
   - timeout behavior;
   - a host sandbox that blocks writes to the reviewer's own files or the network; on macOS, simulate it with `sandbox-exec`, which also blocks `ps`.
3. Add focused cases to the test suite colocated in `scripts/agent_review/`.
   Simulate reviewers with `createTestAgents()` from `withagent/testing`.
4. Update the concrete reviewer list in `skills/agent-review/SKILL.md` and `README.md`, and keep it only there.
5. Dogfood the reviewer on synthetic material after its focused tests pass.
