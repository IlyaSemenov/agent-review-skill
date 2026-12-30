# Architecture

- Describe the responsibilities of modules, their boundaries and the directions of their dependencies, execution flows, invariants, and extension points.
- Briefly explain the non-obvious reasons for the current design, and link a [decision](decisions.md) that weighs its alternatives.
- State a requirement of a contract as an obligation, such as "must be split" or "keep it explicit", rather than as a description of usage.
- Keep the description of one mechanism in one topic, even when several modules take part in it.
- Leave the procedure that the host follows, with its commands, in the runtime documents, and record here what a change to that procedure must preserve.
- Name a file or a directory when its path defines a responsibility, a boundary, or an extension point and helps decide where to make a change.
- List each part of the architecture in the [overview](../../architecture.md#parts) with the files that it describes, so that a reader opens only the parts that cover the files they change.
- Describe a limitation of the current implementation in the topic of the mechanism that has it, and track the question of whether and how to remove it in the [backlog](backlog.md).
