# Documentation

## What to document

- Before adding text, ask what the reader would do differently after reading it.
- Update a document when its content becomes false or when new knowledge would change what its reader decides; a code change alone needs no record.
- Describe the current behavior without the history of its changes.
- Remove the description of a removed capability together with its instructions.
- Pay attention to exceptions, non-obvious boundaries, and how a contract is enforced.

## Choosing a document

- Express a local invariant in code and tests.
- Explain the non-obvious purpose and limits of a declaration in its JSDoc, and an algorithmic choice or a dependency between parameters in a comment beside its code.
- Move knowledge into the project documentation when readers need to find it by task, apply it across several files, or keep it at a module boundary.
- Give each rule or fact one owning document; when several documents answer one question, gather the answer in one of them and link it from the others.

### Skill instructions

- [Write an instruction of the skill](documentation/skill-instructions.md) in `skills/agent-review/` when the host or the reviewer must do something during a review.
- Do not place instructions addressed to a running host or reviewer in the documentation for contributors, or link that documentation from the skill: users install only the skill.

### User documentation

- [Write user documentation](documentation/user-documentation.md) in `README.md` when users of the skill need to know what they can ask for and what happens then.

### Architecture

- [Describe the architecture](documentation/architecture.md) in `contributing/architecture.md` when a developer needs to understand how the skill or a part of it works and what to preserve when changing it.

### Decisions

- Explain the reason for a design or a rule in one clause next to its description.
- [Record a decision](documentation/decisions.md) when an alternative has a real advantage that the chosen design gives up, such as in speed, cost, or safety, or looks better than it is and would be proposed again.

### Conventions

- Record a convention in `contributing/conventions/` when developers could make different choices in a recurring situation and the project needs one rule; write it down with the first change that needs it.
- State the situation of the choice, what to do, and when an exception is justified.
- Write a convention as a list, and keep closely related instructions in one item so that readers find and apply them together.

### Development

- Describe a recurring operation that the scripts in [CONTRIBUTING.md](../../CONTRIBUTING.md#scripts) do not cover in `contributing/development/<task>.md`.
- State its prerequisites, actions, and expected result, and how to choose the next step based on the observed behavior.

### Backlog

- Describe a limitation of the current implementation where it affects what its reader does.
- Track work to return to, such as an idea, a question to research, removing a limitation, or a plan, as an [item of the backlog](documentation/backlog.md).

### Agent instructions

- Put instructions for developer agents in `AGENTS.md`, and in the file of a specific agent, such as `CLAUDE.md`, only a reference to it and the rules specific to that agent.
- Keep in `AGENTS.md` only rules that most changes need, and move the rules of one topic to its document.
- Link a document from `AGENTS.md` where a concrete instruction needs it, rather than listing documents.

## Navigation

- Add a new document to the nearest overview, and a new topic in `contributing/` to the [documentation catalog](../../CONTRIBUTING.md#documentation).
- Keep every document for contributors reachable by links from the catalog.
- When moving knowledge between documents, keep its content, and resolve the contradictions that the move reveals.
- Update every link to a document when moving or removing it.
- Describe a link so that the reader sees when to open the document.
- Put a link where the reader makes the decision that depends on it.
- Start a topic as one file `<topic>.md`.
  When a part of it is convenient to study and change on its own, move the part to `<topic>/<part>.md`, and keep in the original file the overall model, the shared rules, and, in its last section, links to the parts.
- Write code paths in backticks, relative to the repository root unless the document specifies another base directory.
  To point to a specific place in a file, name the function or other symbol.

## Format

- Follow the prose rules in the Documentation section of [AGENTS.md](../../AGENTS.md#documentation).
- Name the participants of a review by their [roles](../architecture.md#roles): developer agent, host agent, reviewer agent, and user.
- Describe the base mechanism and its contract first, then its extensions and variants.
- Order a list of rules from the most important, or in another order that its reader follows, such as the order of the work, and add a new rule at its place in that order rather than at the end.
- Use a table only when a list cannot show the relations of several equally important dimensions.
- Use `…` only for genuinely open sets, not for the concrete reviewer list.
