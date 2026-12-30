# Skill instructions

The documents in `skills/agent-review/` are instructions that the host and the reviewer follow during a review.
Paths below are relative to that directory.

## Choosing a document

- Keep `SKILL.md` as the runtime router and move detailed instructions into its linked runtime documents.
- Keep the files that the reviewer reads in `for-reviewer/`; the other runtime documents are for the host.
- Keep the runtime guidance for each review path in its own document in `review-paths/`.
  Put the path's exceptions to shared rules there too: for example, `review-paths/bb.md`, not `review-loop.md`, says that a bb thread does not use the response marker line.
  Among the runtime documents shared by all paths, only `SKILL.md` lists the paths.
  [A decision](../../decisions/documentation/path-exceptions.md) weighs the alternatives.
- Keep host-specific runtime guidance in `hosts/` and reviewer-specific runtime guidance in `reviewers/`.
- Keep the concrete reviewer list only in `SKILL.md` and the `README.md` at the repository root.
- Change review criteria, finding verification, or severity in `skills/top-down-review/review-method.md` of [top-down-review](https://github.com/IlyaSemenov/top-down-review-skill), then run the `sync-review-method` script.
  Never edit `for-reviewer/review-method.md` here.

## Writing a rule

- Before changing a rule, read the part of the [architecture](../../architecture.md#parts) that covers its document.
- Write a rule concretely enough for an agent to act on it: name the option, the file, or the message.
- When you add a review path, do not reword a concrete rule in a shared runtime document to cover it.
  For example, keep "do not pass `--since-snapshot`" instead of "do not pass the previous snapshot", and state the equivalent for the new path in its own document.

## Changes after a meta-review

- When a change responds to a meta-review, write each new or changed rule for the common cases within its scope, rather than only for the incident the meta-review describes.
  Depending on the rule, these cases may include the kinds of subjects reviewed, usually code changes, plans, and documents in product projects, the review paths it affects, or both.
- When the change is reviewed, state in the review input that the incident is one example and name those common cases.
