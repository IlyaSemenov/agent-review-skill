# agent-review Agent Guide

## Overview

You are developing the `agent-review` skill in `skills/agent-review/`, not running a review as its host or reviewer.
The skill lets a coding agent have its work reviewed by another agent and discuss the findings with it over several rounds.

Read [README.md](README.md) completely before changing what users see, such as the ways to run a review, the supported reviewers, their permissions, or the requirements.

Before starting a task, find the documents that cover it in the [project documentation](CONTRIBUTING.md#documentation) and read them; the [architecture](contributing/architecture.md#parts) lists which of its documents cover which files.

## Scope

- Keep instructions for a running host or reviewer in `skills/agent-review/`, and instructions for developers of the skill in this file and the project documentation.
- Before changing the skill's instructions, read the [conventions for writing them](contributing/conventions/documentation/skill-instructions.md).
- Keep the executable entry points in `skills/agent-review/scripts/` thin, and the implementation with its tests in `skills/agent-review/scripts/agent_review/`.
- Organize modules around cohesive responsibilities.

## Tests

- Before adding or moving a test, read the [testing conventions](contributing/conventions/testing.md).

## Documentation

- When a change makes a statement in a document false or produces knowledge that would change what its reader decides, update the document that owns it, as the [documentation conventions](contributing/conventions/documentation.md) describe.
  Fix a false statement rather than add an explanation next to it.
- Mention a rejected alternative only as a one-clause reason or in a [decision](contributing/conventions/documentation.md#decisions).
- Before changing a design that a decision records, read the decision and update it in the same change.
- Record deferred work as a [backlog item](contributing/conventions/documentation/backlog.md); when the [backlog](backlog.md) has an item for the task, update the item in the same change.
- Add JSDoc or a comment where the contract, an invariant, a safety constraint, or a limitation is not obvious from the code, and update it with the code.
- Use One Sentence Per Line for connected prose, including JSDoc and code comments: do not wrap a sentence across lines.
- Keep semantically connected explanations as prose paragraphs, and use lists for separate assertions.
- Write project names in prose as Claude Code, Codex, and OpenCode; use lowercase only for CLI commands and `--agent` identifiers.

## Checks

- Run the `types` script when types or the TypeScript configuration change.
- Run the `test` script when the scripts of the skill or the files in `skills/agent-review/for-reviewer/`, which the helper puts into its prompts, change.
- Run the [live checks](contributing/development/live-checks.md) of a review path when a change affects how it starts, continues, or receives a review.
