# bb thread development

This document records the invariants of review in a [bb](https://getbb.app) thread, where the host runs the reviewer as its child thread with the `bb` CLI.
Keep the runtime procedure and its commands in `skills/agent-review/review-paths/bb.md`; do not duplicate them here.

## Boundary

Do not run the review through the helper: bb itself runs the reviewer, shows its progress, and delivers its response to the host.
Share only the working-tree snapshots, through the entrypoint `scripts/snapshot.ts`, which also prints the text that points the reviewer at the changes.
Do not add an automatic round timeout.
The user can watch the reviewer's progress in its thread.
Keep this path opt-in; never select it by detecting bb.

Give the reviewer the same rules as in the other paths: it reads the rules files described in [Core development](core.md) and the review method itself.
Pass the paths of these files in the round message instead of copying the rules or the method into it.

## Invariants

The user may write to the reviewer, stop it, or clear its context at any time, so the procedure must keep these properties:

- The host takes a response for a review only by its round label, since bb reports every finished turn of a child.
- Parent notifications are `auto`: with `stuck` or `off`, bb tells the child to send its results with `bb thread tell`.
- Messages of later rounds use the `queue` mode, so that they do not join a turn that the user started.
- The permission mode is explicit; otherwise the reviewer inherits the mode of the host thread, which can be `full`.
- The environment is explicit; otherwise bb creates a worktree without uncommitted changes.
- The host never sends a message again before it has found out whether bb delivered the previous one.
- The reviewer sees in later rounds only what changed since the previous one, and the host learns from the snapshots around a round whether files changed during it.
- Nothing from the reviewer thread counts as the user's consent.

## Validation

Check the options and the described behavior of `bb` against `bb guide threads`, `bb guide thread-messaging`, and `bb guide thread-inspection`.
After changing the procedure, run it live from a bb thread and cover what the change affects:

- a first and a later round, with recalled context;
- a response that bb cuts in its notification;
- an interruption, and a message from the user to the reviewer;
- a host thread that is itself a child.
