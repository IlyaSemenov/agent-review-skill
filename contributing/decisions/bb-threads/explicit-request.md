# Review in a bb thread only on request

A host can tell that it runs inside bb, and a thread shows more than a review via CLI: its progress is visible, and the user can talk to the reviewer.
Selecting this path automatically would give these advantages to everyone who uses bb.

But bb has no read-only permission mode.
Via CLI, Codex runs read-only, and Claude Code cannot write to the project except through the user's own sandbox exceptions, while in a bb thread only the review instructions prohibit writes.
Snapshots can reveal changes to the recorded files after a round, but not prevent them.
So a review runs in a bb thread only when the user asks for it.

Revisit the choice if bb gets a read-only mode.
