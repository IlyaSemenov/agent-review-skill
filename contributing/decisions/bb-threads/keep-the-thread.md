# Keep the reviewer's thread after the review

A new subject, such as the implementation of a reviewed plan, continues the same reviewer conversation, and the host cannot know whether one will come.

So the host leaves the thread in place, and the user archives it when it is in the way.
Archiving by the host would keep the thread list tidy, but it would hide the review while the user may still want to read it or ask the reviewer about it.

Archiving does not lose the conversation.
Verified with Codex and Claude Code reviewers whose threads were archived for less than a minute, with their runtime stopped:

- `bb thread tell` to an archived thread fails with `Thread is archived` and queues nothing.
- After `bb thread unarchive <id>`, the same command works, the reviewer remembers the earlier messages, and the thread keeps its parent and environment.
- A response after that still reaches the host by itself, checked with Codex.

According to the documentation of bb, archiving the host's thread also archives the reviewer's thread, while deleting a thread or clearing its context loses the conversation.
A thread that stayed archived for days was not checked.
