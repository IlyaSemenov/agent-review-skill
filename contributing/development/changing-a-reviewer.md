# Adding or changing a reviewer

These steps cover a reviewer that runs through its CLI; [CLI reviewers](../architecture/cli-reviewers.md) describes the contract to keep.

1. For a new reviewer, add its withagent name to `AVAILABLE_AGENTS` and its permission mode to `PERMISSIONS`.
2. Add focused cases to the [tests](../conventions/testing.md).
3. For a new reviewer or the changed behavior, run the [live checks of a CLI reviewer](live-checks.md#cli-reviewers).
4. Update the concrete reviewer list in `skills/agent-review/SKILL.md` and `README.md`.
5. Dogfood the reviewer on synthetic material after its focused tests pass.
