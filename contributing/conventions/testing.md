# Testing

## Placing tests

- Keep the tests of a module beside it: `snapshot.test.ts` tests `snapshot.ts`.
- Test each behavior at the lowest level that can check it: prompt construction in `core.test.ts`, and only the composition of a round in `cli.test.ts`.
- Leave to the [live checks](../development/live-checks.md) what only real reviewers can show, such as whether a reviewer CLI accepts its options and resumes a conversation.
  No test checks how agents follow the instructions of the skill; [a backlog item](../../backlog/evals.md) tracks it.

## Writing tests

- Simulate reviewers with `createTestAgents()` from `withagent/testing`.
- Protect the isolation of user relay with focused tests: the full and the follow-up prompt, the token as a quoted string, and the rejection of CLI-only options.
- Order the tests of a file and of each `describe` block as the chapters of a description of the contract: the main case first, then its variations, errors, and edge cases.
  Add a new test at its place in this order rather than at the end of its file or block.
- Add a `describe` block where the file gives a reason for it: several functions or behaviors in one file, or a fixture that belongs to some cases but not all.
