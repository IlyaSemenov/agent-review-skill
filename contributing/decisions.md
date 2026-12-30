# Decisions

## Rounds

- [Working-tree snapshots](decisions/rounds/working-tree-snapshots.md): later rounds point the reviewer at the changes between two recorded states of the files, rather than have it read the whole diff again or rely on the host's account of its changes.

## Review in a bb thread

- [No helper](decisions/bb-threads/no-helper.md): the host runs the `bb` CLI by itself, rather than through a transport of the helper.
- [No automatic timeout](decisions/bb-threads/no-timeout.md): the user decides when to stop the reviewer, while reviews via CLI have a time limit.
- [Only on request](decisions/bb-threads/explicit-request.md): a host inside bb still reviews via CLI by default.
- [Keep the thread](decisions/bb-threads/keep-the-thread.md): the reviewer's thread stays after the review, rather than being archived by the host.

## Documentation

- [Exceptions of a review path in its own document](decisions/documentation/path-exceptions.md): each path documents its exceptions; the alternatives are listing them in the shared rules or generalizing those rules to fit every path.
