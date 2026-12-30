# No automatic timeout in a bb thread

The helper shows no progress during a round via CLI, so a stuck reviewer looks the same as one that thinks for long.
Its time limit bounds the wait, but can also interrupt a slow review.
In a bb thread, the user sees the reviewer's messages, tool calls, and pending approvals, and can stop it.

So the skill sets no time limit for a round in a bb thread.
A time limit would free the user from watching the thread, but it could stop a reviewer that is still working on a large subject, or a turn that the user has started in the thread.

The cost: when nobody looks at the thread, a stuck review waits until the user returns.
