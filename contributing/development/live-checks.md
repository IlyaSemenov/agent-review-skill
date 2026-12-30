# Live checks

Tests simulate reviewers, so check a change to a review path with real ones.
Cover what the change affects.

## CLI reviewers

Run two successful rounds through the helper, covering first-run installation, session creation, and resume with recalled context.

Separately verify:

- a missing session;
- authentication failures;
- model and reasoning forwarding;
- timeout behavior;
- a cancelled later round: which processes of the reviewer remain, and whether the conversation can be resumed;
- a cancelled first round, including a restart when the helper returned no session id;
- a host sandbox that blocks writes to the reviewer's own files or the network; on macOS, simulate it with `sandbox-exec`, which also blocks `ps`.

Verify a permission change on both a new and a resumed session, with write attempts:

- in the repository;
- in the home directory;
- through every remaining tool.

## User relay

Dogfood changes through the actual copy-and-paste path because fence stripping, user annotations, and role confusion are relay-specific failure modes.

## bb threads

Check the options and the described behavior of `bb` against `bb guide threads`, `bb guide thread-messaging`, and `bb guide thread-inspection`.
After changing the procedure, run it from a bb thread:

- a first and a later round, with recalled context;
- a response that bb cuts in its notification;
- an interruption, a round that the host cancels, and a message from the user to the reviewer;
- a host thread that is itself a child.

Let another agent follow the changed instructions as the host in a child thread, and ask it where they made it guess.
