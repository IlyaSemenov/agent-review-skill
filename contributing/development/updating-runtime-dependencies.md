# Updating the runtime dependencies

The [runtime dependencies](../architecture/cli-reviewers.md#runtime-dependencies) are the npm packages that the helper installs on the user's machine.
When updating all npm dependencies of the project, include them.
After any change to their manifest, do steps 2 and 4.

1. Set the exact versions in `skills/agent-review/scripts/agent_review/runtime/package.json`.
2. Regenerate the lockfile with `npm install --package-lock-only --ignore-scripts` in that directory.
3. Set the same exact version of `withagent` in the root `devDependencies`, and run `bun install`.
4. Rerun the [two live rounds](live-checks.md#cli-reviewers) for every reviewer; tests with simulated reviewers cannot validate native CLI compatibility.

Commit the runtime lockfile together with the manifest and any corresponding changes to the root dependencies.
