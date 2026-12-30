# Review focus

In round 1, the reviewer receives the [review method](for-reviewer/review-method.md).
The review focus adapts the method to the request and the subject.
In the focus, do not repeat the method's criteria or ask the reviewer to read the method.

Compose the focus for round 1 and place it in the review input after the subject, under a `Review focus:` heading:

- Put concerns the user named first.
- State the need behind the change separately from its solution: the concrete scenario it serves, such as a user's task in the product or an operation of a library's consumer.
  If you inferred the need, say so and name what you inferred it from; if you do not know it, say that.
  If you have evidence of that need that the reviewer cannot access, such as the user's report or the consumer's code, include the relevant excerpt.
  When the solution came from you, another agent, or an earlier review, name that source and present the solution as one candidate, unless the user required it as the next item describes.
  When you know that the change reverses a decision recorded in the project, name that decision.
- Report the decisions the user made or approved that the reviewer cannot learn from the subject or the project, such as an exception to a project convention or a changed plan decision:
  - State as a requirement what the user demanded or explicitly made binding, whoever proposed it, with the reason when the user gave one.
    Approving a proposal, agreeing to its cost, or suggesting an idea is not such a demand.
  - State any other decision as a proposal.
    Name its source, such as you, another agent, an earlier review, or the user, give the reasons you know, and report how the user responded, if they did, such as "I proposed dropping the time from the page title because the title is long; the user agreed."
    When the user chose among offered options, name them and the one the source recommended, if any.
- When the user narrowed the task, for example by asking you to fix one regression and leave related defects for separate work, state the outcome the change must achieve and the boundary the user set, in the user's terms rather than as a broader criterion of your own.
  When the outcome is judged against more than one revision, such as the base of the change and the revision before a regression, state which cases each revision applies to.
- When the user explicitly narrowed the review, name the parts of the method to apply.
- Add risks specific to the subject that the method does not name, such as idempotency of a queue consumer.
- Name areas to check, not your own conclusions about them.
  List changed user-facing texts, such as documentation, release notes, and product messages, among those areas.
  When the project documents conventions for the kind of a changed text, name that document next to the text, such as the changeset guide next to a changed changeset.
- When a separate [prose round](review-loop.md#prose-round) will check the change, tell the reviewer not to run the method's Placement and Prose passes on this change until that round, but to report a problem they cover when it notices one while running the other passes.
  Leave no other pass to that round, including Documentation and Naming.
- When you will publish texts with the change that the subject does not contain, such as a commit message, an MR/PR description, or a comment on the issue, have them reviewed in the separate prose round, or in the round that first reviews the change when there will be no separate prose round.
  Leave them out only when the user narrowed the review to exclude them.
  Draft them before that round, include each in its input with the document that holds the project's conventions for it, and ask the reviewer to check that each is accurate and follows those conventions, or the style of earlier ones when none are documented.
  When a later fix changes what such a text describes, update it and send the new text with the next round.

Omit the heading when nothing applies.
When adding scope in a later round, state its focus only if it differs from round 1.
When the user narrows the task in a later round, state the new outcome and boundary as for round 1 and name the earlier criteria they replace.

Except as directed in [Prose round](review-loop.md#prose-round) and for the passes left to it, do not narrow the review yourself in any round: state a check you emphasize, such as behavior equivalence of a refactoring, as a priority rather than as the only check.

When you already ran checks relevant to the subject, such as tests or browser measurements, list them with their results and what you did not verify under a `Host checks:` heading after the focus.
