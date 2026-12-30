# Working-tree snapshots

A snapshot records the working tree before a round, so that in a later round the reviewer can find what changed since, including edits that the host did not mention, without reading the whole diff again.
[A decision](../decisions/rounds/working-tree-snapshots.md) weighs the alternatives.

## Recording

Record the working tree, including untracked files that are not ignored, as a tree object, and return its name as `snapshot`.
Stage into a temporary copy of the index inside the Git directory, with Git hooks disabled, so that Git leaves the repository's index and working tree untouched; clean and process filters configured in the repository still run.
Bound recording by `MAX_SNAPSHOT_MS`.

Never fail a round because of a snapshot: when recording fails, or the previous snapshot cannot be looked up or is not a tree, run the round without the missing parts and return the reason.
Treat only Git's "not a git repository" error as the absence of a work tree, and accept as the previous snapshot only a tree object itself, not a commit or tag that peels to one.

## Commands

The host chooses the snapshot to compare with: the one taken before the last round that reviewed the same subject and was not cancelled.
So the text for the reviewer must not call that round the previous one.

Both commands share the code that records snapshots and describes the changes.
The helper adds the description to the reviewer's prompt, and the snapshot command prints it in `changes` for the host to forward.

- The helper records the working tree before sending the prompt of a CLI round whose working directory is in a Git work tree.
  It also bounds recording by a tenth of the round budget, and counts it against the round deadline.
  It takes the previous snapshot as `--since-snapshot`, only together with `--resume-session-id`, and reports a failure as `snapshot_error`.
  It takes no snapshots for `--agent manual`.
- The snapshot command serves reviews that run without the helper, such as in a bb thread.
  It takes the previous snapshot as `--since` and reports a failure as `error`.

## Text for the reviewer

Given a previous snapshot, produce one of the following instructions for the reviewer:

- to list the changes with `git diff --no-relative --name-status <previous> <current>`, then diff the listed paths within the review subject, if any, as `':(top,literal)<path>'` pathspecs and verify every hunk in them, including hunks the host response does not mention, finding what changed through this diff rather than by rerunning the commands of earlier review input that show the whole subject;
- that the working tree matches the previous snapshot;
- that the changes are unavailable in this round, so it checks the current review subject, as defined by the latest review input, for changes the host response does not mention.

In helper prompts, place it after the rules for later rounds.
