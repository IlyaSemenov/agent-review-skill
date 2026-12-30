# agent-review

Get a second opinion from another coding agent without leaving your current one.

Ask Claude Code to have Codex review your plan or diff, or the other way round.
Your agent checks the findings, fixes what it accepts, and takes its objections back to the reviewer.

- **A discussion, not a list of comments.** The reviewer keeps the conversation, so your agent can defend a decision and ask whether the objection still holds.
- **Stays focused on huge diffs.** Snapshots of your Git working tree show the reviewer what changed since its last review, including edits your agent forgot to mention. It can find those changes without rereading the entire diff.
- **Checks the solution against the task.** The reviewer asks whether the change solves the right problem and whether the design fits before it judges the details of the code.
- **Follows a plan to the last commit.** The reviewer of your plan also checks each implemented part before your agent commits it.
- **You stay in control.** You see every finding that still applies and what your agent decided about it. Disagreements that remain are left to you.

Supported reviewers:

- Claude Code (`claude`)
- Codex (`codex`)
- OpenCode (`opencode`)
- pi (`pi`)
- any other agent, if you [relay the messages yourself](#relay-the-messages-yourself)

## Install

```bash
npx skills add -g https://github.com/IlyaSemenov/agent-review-skill
```

Then ask any agent that supports skills:

```text
Use $agent-review with codex to review the uncommitted changes.
```

## Usage

Name the subject and the reviewer.
The subject can be a plan, a diff, code, or a design note.
The skill runs only when you ask for it.

```text
Use $agent-review with claude on this plan.
```

You can also ask for a specific model or reasoning level:

```text
Use $agent-review with codex on gpt-5.5, high reasoning, to review src/reviewer.py.
```

### Review a plan and its implementation

If your agent implements the plan, the same reviewer checks each part before your agent commits it.
Your agent stops after each commit, and after the plan review if a disagreement remains.
Say "YOLO" to skip these stops; it still stops for decisions that only you can make.

```text
Plan this feature, review the plan with $agent-review and codex, then implement it. YOLO.
```

### Relay the messages yourself

Use any reviewer, such as an agent on another machine or in a web chat.
Your agent gives you a prompt to send, and you paste the answer back, as JSON or plain text.
Text that you add around pasted JSON counts as your own comment.

```text
Use $agent-review with user relay to review this plan.
```

There are no snapshots in this mode.

### Review in a bb thread

Inside [bb](https://getbb.app), the reviewer can work in a child thread, where you can watch its progress, write to it, or stop it:

```text
Use $agent-review with codex in a bb thread to review the uncommitted changes.
```

Your agent runs this review with the `bb` CLI instead of the review helper.
You need Node.js and the reviewer enabled as a provider in bb and logged in.

bb has no read-only mode, so any reviewer, including Claude Code and Codex, can modify project files there.
In a Git work tree, your agent compares snapshots taken before and after each round.
It tells you which files changed, or that it could not take a snapshot.

### Give feedback on the skill

After a review, ask what in the process helped, what was useless, and what was missing.
You get one report from both agents to pass on to the skill's maintainer.

```text
Ask the reviewer for a meta-review of this review and add your own view as the host.
```

## Requirements

- Node.js 22.18 or newer

To run a reviewer through its CLI, you also need:

- macOS or Linux; on Linux, the Claude Code reviewer needs `bubblewrap` and `socat` for its sandbox
- the reviewer's CLI (`claude`, `codex`, `opencode`, or `pi`) on your `PATH`, logged in
- `npm` on your `PATH` and network access to install the pinned dependencies on first use

## Permissions

### What reviewers can change

Every reviewer is told not to change anything.
What else prevents it depends on how you run the reviewer.

Through its CLI:

- **Codex** runs in a read-only sandbox without your MCP servers.
- **Claude Code** has only read, shell, and web tools. Its shell runs in a sandbox that blocks writes to the project, apart from your own sandbox exceptions.
- **OpenCode and pi** can run commands and modify files without asking. Your agent asks you to confirm this once per review.

In a bb thread, any reviewer can modify files.
When you relay the messages, it depends on where you run the reviewer.

### Allow the helper in auto-approval modes

In modes such as Codex auto review or Claude Code auto mode, the review helper may be blocked because it sends project context to another agent.
Your agent then asks you to authorize the review.
To let that agent run all future reviews on this machine, send it this prompt:

```text
Allow the agent-review skill helper to run without approval prompts.
Find the agent-review skill directory you load skills from (the one containing SKILL.md); if it is a symlink, keep the unresolved path.
Let HELPER be the absolute path of scripts/agent_review.ts in that directory.
- If you are Claude Code: add "Bash(node HELPER *)" to permissions.allow in ~/.claude/settings.json, keeping existing entries. Write HELPER as it appears in a shell command, quoted only if it contains characters that require shell quoting.
- If you are Codex: append prefix_rule(pattern=["node", "HELPER"], decision="allow") to ~/.codex/rules/default.rules, with HELPER as the plain path without shell quotes, and tell me to restart Codex.
Show me the exact entry you added.
```

The rule lets any session of that agent send review input to a reviewer without being blocked.
In Codex, it also runs the helper outside the sandbox, which the reviewer's CLI needs to use its login.
Add a new rule if you reinstall the skill at another path.

## How it works

1. Your agent sends the reviewer the subject and what to focus on.
2. The reviewer applies the [review method](skills/agent-review/for-reviewer/review-method.md) of [top-down-review](https://github.com/IlyaSemenov/top-down-review-skill), which comes with the skill, and returns its findings.
3. Your agent lists the findings, decides on each one, tells you the decisions, and applies the fixes.
4. When another round would help, the same reviewer checks the changes and answers the objections. Ten rounds is a soft limit.
5. For changes to project files, the reviewer also checks the texts, names, and order of the code and tests, usually in a separate last round.
6. You get a report: what was fixed, what was rejected, and what remains unresolved or unverified.

While the reviewer works, your agent leaves the reviewed files alone unless you insist.
If you drop the work under review or replace it entirely, your agent cancels the round.
It reports only the number of findings that concern work you dropped or replaced.
When your agent runs the reviewer's CLI directly, each round times out after 15 minutes unless you ask for another limit.

Snapshots are stored locally in the Git object database of your repository.
They include untracked files, except those that Git ignores.

To review with your current agent alone, in a single pass, install top-down-review itself.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md).
