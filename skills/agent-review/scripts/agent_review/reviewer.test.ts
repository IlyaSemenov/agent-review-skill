import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { AgentError, type AgentErrorCode } from "withagent"
import {
  createTestAgents,
  type TestAgentsOptions,
  type TestSession,
} from "withagent/testing"

import { OperationalError } from "./core.ts"
import {
  AVAILABLE_AGENTS,
  classifyFailure,
  type LoadReviewer,
  requestReview,
} from "./reviewer.ts"

const REPO = "/repo"

function validReview(): string {
  return JSON.stringify({
    verdict: "approve",
    issues: [],
    open_questions: [],
    loop_signal: false,
    approval_reason: "looks good",
    verification: "read the diff",
    process_feedback: [],
  })
}

function createTestReviewer(
  respond: TestAgentsOptions["respond"] = validReview,
): { loadReviewer: LoadReviewer; sessions: readonly TestSession[] } {
  const { createSession, sessions } = createTestAgents({ respond })
  return { loadReviewer: async () => createSession, sessions }
}

function hasReason(reason: string, message = /./) {
  return (error: unknown) =>
    error instanceof OperationalError &&
    error.reason === reason &&
    message.test(error.message)
}

describe("CLI review", () => {
  test("starts a new session, returns its native id, and closes it", async () => {
    const reviewer = createTestReviewer()

    const review = await requestReview({
      agent: "claude",
      prompt: "review prompt",
      timeoutSeconds: 30,
      cwd: REPO,
      loadReviewer: reviewer.loadReviewer,
    })

    const session = reviewer.sessions[0]
    assert.equal(review.session_id, session?.id)
    assert.equal(session?.options.cwd, REPO)
    assert.equal(session?.options.resume, undefined)
    assert.deepEqual(session?.prompts, ["review prompt"])
    assert.equal(session?.state, "closed")
  })

  test("resumes the requested native session", async () => {
    const reviewer = createTestReviewer()

    const review = await requestReview({
      agent: "codex",
      prompt: "follow-up",
      timeoutSeconds: 30,
      resumeSessionId: "existing",
      cwd: REPO,
      loadReviewer: reviewer.loadReviewer,
    })

    assert.equal(review.session_id, "existing")
    assert.equal(reviewer.sessions[0]?.options.resume, "existing")
  })

  test("forwards model and reasoning to the reviewer", async () => {
    const reviewer = createTestReviewer()
    await requestReview({
      agent: "pi",
      prompt: "review",
      timeoutSeconds: 30,
      model: "some/model",
      reasoning: "high",
      cwd: REPO,
      loadReviewer: reviewer.loadReviewer,
    })
    assert.equal(reviewer.sessions[0]?.options.model, "some/model")
    assert.equal(reviewer.sessions[0]?.options.effort, "high")
  })

  test("sets the configured permission mode for each reviewer", async () => {
    const permissions: Record<string, unknown> = {}
    for (const agent of AVAILABLE_AGENTS) {
      const reviewer = createTestReviewer()
      await requestReview({
        agent,
        prompt: "review",
        timeoutSeconds: 30,
        cwd: REPO,
        loadReviewer: reviewer.loadReviewer,
      })
      permissions[agent] = reviewer.sessions[0]?.options.permissions
    }
    assert.deepEqual(permissions, {
      claude: "read-only",
      codex: "read-only",
      opencode: "full",
      pi: "native",
    })
  })

  describe("malformed output", () => {
    test("is repaired once in the same session", async () => {
      const reviewer = createTestReviewer(({ turn }) =>
        turn === 1 ? "not json" : validReview(),
      )

      const review = await requestReview({
        agent: "pi",
        prompt: "review",
        timeoutSeconds: 60,
        cwd: REPO,
        loadReviewer: reviewer.loadReviewer,
      })

      assert.equal(reviewer.sessions.length, 1)
      assert.equal(review.session_id, reviewer.sessions[0]?.id)
      assert.equal(reviewer.sessions[0]?.prompts.length, 2)
      assert.match(reviewer.sessions[0]?.prompts[1] ?? "", /did not match/)
    })

    test("is reported when too little repair budget remains", async () => {
      const reviewer = createTestReviewer(() => "not json")

      await assert.rejects(
        requestReview({
          agent: "pi",
          prompt: "review",
          timeoutSeconds: 20,
          cwd: REPO,
          loadReviewer: reviewer.loadReviewer,
        }),
        hasReason(
          "agent_cli_failed",
          /Raw output:\nnot json\n.*repair attempt was skipped/,
        ),
      )
      assert.equal(reviewer.sessions[0]?.prompts.length, 1)
    })

    test("is reported when the repair attempt times out", async () => {
      const reviewer = createTestReviewer(({ turn }) => {
        if (turn === 1) return "not json"
        throw new AgentError("timeout", "The turn timed out")
      })

      await assert.rejects(
        requestReview({
          agent: "pi",
          prompt: "review",
          timeoutSeconds: 60,
          cwd: REPO,
          loadReviewer: reviewer.loadReviewer,
        }),
        hasReason(
          "agent_cli_failed",
          /Raw output:\nnot json\n.*repair attempt did not complete/,
        ),
      )
    })
  })

  describe("round deadline", () => {
    test("covers loading and startup", async () => {
      const reviewer = createTestReviewer()
      await requestReview({
        agent: "codex",
        prompt: "review",
        timeoutSeconds: 30,
        startedAt: performance.now() - 10_000,
        cwd: REPO,
        loadReviewer: async (timeoutMs) => {
          assert.ok(timeoutMs <= 20_000)
          await new Promise((resolve) => setTimeout(resolve, 50))
          return await reviewer.loadReviewer(timeoutMs)
        },
      })
      const startup = reviewer.sessions[0]?.options.startupTimeoutMs ?? Infinity
      assert.ok(startup <= 19_960)
    })

    test("does not open a session after loading exhausts the budget", async () => {
      const reviewer = createTestReviewer()
      await assert.rejects(
        requestReview({
          agent: "codex",
          prompt: "review",
          timeoutSeconds: 1,
          startedAt: performance.now() - 980,
          cwd: REPO,
          loadReviewer: async (timeoutMs) => {
            await new Promise((resolve) => setTimeout(resolve, 50))
            return await reviewer.loadReviewer(timeoutMs)
          },
        }),
        hasReason("timeout"),
      )
      assert.equal(reviewer.sessions.length, 0)
    })

    test("does not discard a review that completes right after it", async () => {
      const reviewer = createTestReviewer(
        (_, { signal }) =>
          new Promise((resolve) => {
            signal.addEventListener("abort", () => resolve(validReview()))
          }),
      )
      const startedAt = performance.now() - 800

      const review = await requestReview({
        agent: "codex",
        prompt: "review",
        timeoutSeconds: 1,
        startedAt,
        cwd: REPO,
        loadReviewer: reviewer.loadReviewer,
      })

      assert.ok(performance.now() - startedAt > 1_000)
      assert.equal(review.verdict, "approve")
      assert.equal(reviewer.sessions[0]?.state, "closed")
    })

    test("stops the turn and is reported with the configured budget", async () => {
      const reviewer = createTestReviewer(() => new Promise(() => {}))
      const startedAt = performance.now() - 9_800

      await assert.rejects(
        requestReview({
          agent: "codex",
          prompt: "review",
          timeoutSeconds: 10,
          startedAt,
          cwd: REPO,
          loadReviewer: reviewer.loadReviewer,
        }),
        hasReason("timeout", /exceeded the configured timeout of 10 seconds/),
      )
      assert.ok(performance.now() - startedAt < 12_000)
      assert.equal(reviewer.sessions[0]?.state, "closed")
    })
  })

  describe("failures", () => {
    test("of installing the runtime dependencies", async () => {
      const cases = [
        ["npm error network request failed", "dependency_unavailable"],
        [
          "EPERM: operation not permitted, mkdir '/Users/reviewer/.cache/agent-review'",
          "sandbox_restriction",
        ],
      ] as const
      for (const [message, reason] of cases) {
        await assert.rejects(
          requestReview({
            agent: "claude",
            prompt: "review",
            timeoutSeconds: 30,
            cwd: REPO,
            loadReviewer: async () => {
              throw new Error(message)
            },
          }),
          hasReason(reason),
        )
      }
    })

    test("that withagent recognizes", () => {
      const reasons = {
        agent_not_found: "agent_cli_unavailable",
        auth_required: "auth_unavailable",
        session_not_found: "session_lost",
        session_mismatch: "session_lost",
        protocol_error: "agent_cli_failed",
      } as const
      for (const [code, reason] of Object.entries(reasons)) {
        assert.equal(
          classifyFailure(new AgentError(code as AgentErrorCode, "Failed"))
            .reason,
          reason,
        )
      }
    })

    test("identified by their messages", () => {
      const reasons = {
        "getaddrinfo ENOTFOUND api.openai.com": "dependency_unavailable",
        "EACCES: permission denied, open '/Users/r/.pi/sessions'":
          "sandbox_restriction",
        "model unavailable": "agent_cli_failed",
      }
      for (const [message, reason] of Object.entries(reasons)) {
        assert.equal(
          classifyFailure(new AgentError("agent_failed", message)).reason,
          reason,
        )
      }
    })

    test("when the host sandbox blocks reviewer startup", () => {
      for (const code of ["EPERM", "EACCES"]) {
        const message = `Command 'codex' failed to start: spawn ${code}`
        const cause = Object.assign(new Error(`spawn ${code}`), { code })
        const error = new AgentError("agent_failed", message, { cause })
        assert.equal(classifyFailure(error).reason, "sandbox_restriction")
      }
    })

    test("include stderr only when the reviewer exits", () => {
      const stderr = "Error: Operation not permitted (os error 1)"
      const exited = new AgentError("agent_failed", "The agent exited", {
        stderr,
        exitCode: 1,
      })
      assert.equal(classifyFailure(exited).reason, "sandbox_restriction")
      assert.match(classifyFailure(exited).message, /not permitted/)

      const answered = new AgentError("agent_failed", "Bad model", { stderr })
      assert.equal(classifyFailure(answered).reason, "agent_cli_failed")
      assert.equal(classifyFailure(answered).message, "Bad model")
    })
  })
})
