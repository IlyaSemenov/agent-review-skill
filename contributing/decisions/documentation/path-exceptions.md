# Exceptions of a review path in its own document

The review paths share most instructions, such as those in `skills/agent-review/review-loop.md`, but each path departs from some of them.
For example, a bb thread does not use the response marker line.

The shared documents state each rule concretely for the paths that use the helper, and the document of another path says how it departs from them.
So adding a path takes its own document and an entry in `skills/agent-review/SKILL.md`.

The alternatives:

- Naming the exceptions next to the shared rule shows them where the host reads the rule.
  But every host then reads the exceptions of paths that it does not follow, and their number grows with each path.
- Rewording the shared rule to fit every path, such as "the previous snapshot" instead of `--since-snapshot`, needs no exceptions.
  But the rule stops naming what to do, and an agent has to guess.

The cost: whoever changes a shared rule has to check whether the document of each path still departs from it correctly.
