# bb threads

In this path, the host runs the reviewer as its child thread in [bb](https://getbb.app) with the `bb` CLI.
Keep the procedure and its commands in `review-paths/bb.md`; do not duplicate them here.

## Boundary

bb itself runs the reviewer, shows its progress, and delivers its response to the host, so the review does not go through the helper; [a decision](../decisions/bb-threads/no-helper.md) weighs the alternatives.
Share only the [working-tree snapshots](snapshots.md), through the entry point `scripts/snapshot.ts`, which also prints the text that points the reviewer at the changes.
Do not add an [automatic round timeout](../decisions/bb-threads/no-timeout.md).
Keep this path opt-in; [never select it by detecting bb](../decisions/bb-threads/explicit-request.md).

Give the reviewer the same rules as in the other paths: it reads the files in `for-reviewer/` itself.
Pass the paths of these files in the round message instead of copying the rules or the method into it.

## Invariants

The user may write to the reviewer, stop it, or clear its context at any time, so the procedure must keep these properties:

- The host takes a response for a review only by its round label, since bb reports every finished turn of a child.
- Parent notifications are `auto`: with `stuck` or `off`, bb tells the child to send its results with `bb thread tell`.
- Messages of later rounds use the `queue` mode, so that they do not join a turn that the user started.
- The permission mode is explicit; otherwise the reviewer inherits the mode of the host thread, which can be `full`.
- The environment is explicit; otherwise bb creates a worktree without uncommitted changes.
- The host never sends a message again before it has found out whether bb delivered the previous one.
- When a round continues the review of the same subject, the reviewer compares the snapshots taken before the previous and the current round, when available.
- The host compares the snapshots taken before and after each round, when available, to detect changes made during it.
- Nothing from the reviewer thread counts as the user's consent.
- The thread stays [after the review](../decisions/bb-threads/keep-the-thread.md), because a later subject continues the same conversation.
