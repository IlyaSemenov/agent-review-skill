# No helper for review in a bb thread

In a review via CLI, the helper starts the reviewer, waits for its response, parses it, and resumes the conversation in later rounds.
bb runs the reviewer in a child thread by itself and wakes the host with the final response.

So the host starts and continues the thread with the `bb` CLI, following `skills/agent-review/review-paths/bb.md`, and judges the Markdown report without a parser; the user can read the same report in the thread.
The rules for the reviewer are files that the helper puts into its prompts and a reviewer in a bb thread reads by itself, so they are not duplicated.

The alternatives:

- A bb transport in the helper that waits for the response and validates it would keep one procedure for the host.
  But it competes with the user, who can write to the reviewer, stop it, or clear its context at any time.
  It was implemented in almost 500 lines, and 7 of the 10 findings in its second review round were about waiting, timeouts, and parsing.
- A helper that only builds the prompt, starts the thread, and exits avoids these races.
  But what remains in it is one `bb` command and a message that names two files to read.
  It was written, but not tried in a live review.

The costs of the chosen design:

- No code validates the response, so the host asks the reviewer for what is missing.
- bb reports every finished turn of the reviewer, including answers to the user, so the host recognizes a review by a round label.
- bb cuts long responses in its notification, at 12,000 characters when checked, and the host reads the rest with another command.

Verified live: several rounds with a Codex reviewer, a cut response, a round stopped by the host and followed by another in the same thread, and a host that is itself a child thread.
Not verified: whether bb wakes the host when the user presses Stop, since no notification came when the host itself stopped the thread; Codex as the host; a whole review by another reviewer than Codex.

Revisit the choice if bb stops delivering the responses of child threads to their parent.
