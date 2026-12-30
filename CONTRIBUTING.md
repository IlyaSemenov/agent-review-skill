# Contributing to agent-review

This guide covers working on the skill; [README.md](README.md) covers using it.

## Setup

Install the tools listed in `mise.toml` with [mise](https://mise.jdx.dev), then install the dependencies:

```bash
mise install
bun install
```

Run a script below with `bun run <script>`.

## Scripts

- `test`: runs the tests.
- `types`: type-checks the scripts of the skill and their tests.
- `lint`: lints and formats the code, fixing what it can.
- `sync-review-method`: replaces the skill's copy of the review method with the one on the `main` branch of [top-down-review](https://github.com/IlyaSemenov/top-down-review-skill).

## Documentation

- [Agent instructions](AGENTS.md): rules for scope, documentation, and checks that every change follows.
- [Architecture](contributing/architecture.md): how a review runs, what each part of the skill is responsible for, and what to preserve when changing it.
- Conventions:
  - [Documentation](contributing/conventions/documentation.md): where to record knowledge, and how to write each kind of document.
  - [Skill instructions](contributing/conventions/documentation/skill-instructions.md): how to write the documents that the host and the reviewer follow, and in which of them to put a rule.
  - [User documentation](contributing/conventions/documentation/user-documentation.md): how to write the README for users of the skill.
  - [Testing](contributing/conventions/testing.md): where to place tests and how to write them.
- Development:
  - [Adding or changing a reviewer](contributing/development/changing-a-reviewer.md): the steps for a reviewer that runs through its CLI.
  - [Updating the runtime dependencies](contributing/development/updating-runtime-dependencies.md): how to update the npm packages that the helper installs on the user's machine.
  - [Live checks](contributing/development/live-checks.md): what to try with real reviewers after changing a review path.
- [Decisions](contributing/decisions.md): trade-offs between designs, to weigh before proposing another design.
- [Backlog](backlog.md): work to do, ideas, and questions to research.
