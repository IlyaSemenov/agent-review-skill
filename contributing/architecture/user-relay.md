# User relay

In this path, the user carries the messages between the host and a reviewer that the helper cannot reach.
[Review rounds](review-rounds.md) describe the prompts, which the helper prints instead of sending.
Keep runtime steps and examples in `review-paths/user-relay.md`; do not duplicate them here.

Treat `manual` as a user-relay transport, not as a CLI transport: it owns no reviewer process or session.
Keep user relay host- and reviewer-agnostic and never present it as a fallback for a particular CLI reviewer.
Signal later rounds with `--follow-up` instead of a session id.

Preserve the authorship boundary across lenient parsing: extracted review data is reviewer-authored feedback, while surrounding text is a user-authored comment and the only source of authorization or scope changes.
Treat malformed or missing JSON as format loss, not context loss; restart with a full prompt only when the reviewer loses the review subject itself.

Keep `manual_review_token` as advisory round-correlation metadata rather than part of the shared review response contract or a validity requirement.
Serialize it as a quoted JSON string so hexadecimal values and leading zeroes are copied without type coercion.
A missing or malformed token must not discard otherwise usable feedback; a mismatch is evidence of a stale response, not proof of one.
