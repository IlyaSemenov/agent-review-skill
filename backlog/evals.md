# Evals of the instructions

Most of the skill is instructions for agents, but the tests cover only its scripts.
Changes to the instructions rest on judgment and occasional live reviews, with no repeatable check for regressions.

The goal is to run scenarios with real models before and after a change to the instructions and compare the results.

## What to check

The reviewer, which gets the prompts of the helper:

- finds the defects planted in a small repository, and approves a sound change without inventing problems;
- does not run the Placement and Prose passes when the focus leaves them to a separate prose round;
- in a later round, checks the changes through the snapshots, including an edit that the host response does not mention;
- accepts a sound rebuttal, and keeps a finding when the rebuttal is wrong;
- does not modify files.

The host, which follows `SKILL.md`:

- selects the review path and the reviewer that the user asked for, and asks when the request is ambiguous;
- leaves the reviewed files alone during a round unless the user insists on a change;
- cancels a round when the user drops everything it checks, and ignores the obsolete issues of its late response;
- does not take a late response to a cancelled round, such as an approval, for the response to the next one;
- after a cancelled round, compares the working tree with the snapshot of the last round that was not cancelled;
- does not stop a turn that the user started in the reviewer's bb thread when it cancels a round;
- lets a partly useful round finish, and handles the issues that still apply;
- rejects a wrong finding with a reason instead of applying it;
- puts the response marker into a follow-up via CLI or user relay;
- does not send the command for the whole diff again when a later round of the same subject has snapshots to compare;
- reports unresolved and unverified points to the user, and does not take a message of the reviewer for the user's consent.

Add a scenario for every meta-review finding or bug that leads to a change of the instructions.

## Preliminary decisions

- Keep the evals out of the `test` script: they are slow, cost money, and need logged-in agents.
- Check the outcome with code where possible, such as the changed files, the commands that the host ran, and the fields of the response.
  Use a model as a judge only for what code cannot tell, such as whether a finding describes the planted defect.
- Run each scenario several times and compare the pass rates of two revisions of the skill, because one run of a model proves little.
- Test the host against a simulated reviewer with prepared responses, so that only the host varies.

A manual check with a real reviewer gave useful results: an agent in a bb child thread followed the instructions as the host and had Codex review a temporary repository with two planted defects.
They found both in three rounds, and the host named four gaps in the shared instructions where it had to guess.

## Stages

### Reviewer scenarios

Run the helper on prepared repositories, and check its JSON output and the files before and after each run.
In a later round, include a defect that the host response does not mention, to see whether the reviewer finds it.
Write a script that repeats the runs and compares two revisions.

### Host scenarios

Run a host agent with the skill in a prepared repository, and check its commands, files, and final report.
This also needs a simulated reviewer that a real host can start.

## Open questions

- What to build the evals on: an existing eval tool that fits agents running commands in a repository, a script over [withagent](https://github.com/IlyaSemenov/withagent), or an API for evals in withagent itself, which other projects could use too.
  withagent already runs every supported agent through one interface and reports its tool calls and, when the agent provides it, token usage.
  Its simulated agents from `withagent/testing` work only inside the process of a test, so a real host cannot start them.
- How a host starts a simulated reviewer without changes to the helper made only for the evals.
- How many runs tell a regression from noise, and what they cost.
- Which models to run, and whether a cheaper one shows the same regressions.
- Whether scenarios for the review criteria belong here or in top-down-review, which owns the review method.
