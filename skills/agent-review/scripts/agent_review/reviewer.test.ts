import assert from "node:assert/strict"
import { describe, test } from "node:test"

import type { AgentErrorCode, SessionOptions } from "withagent"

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

/** Stands in for the error of withagent, which the helper loads only at run time. */
function agentError(
  code: AgentErrorCode,
  message: string = code,
  details: { stderr?: string; exitCode?: number; cause?: unknown } = {},
): Error {
  return Object.assign(new Error(message), {
    name: "AgentError",
    code,
    ...details,
  })
}

type SessionTrace = {
  opened: SessionOptions[]
  prompts: string[]
  timeouts: number[]
  closed: number
}

function fakeReviewer(
  respond: (call: number) => string | Promise<string> = validReview,
): { loadReviewer: LoadReviewer; trace: SessionTrace } {
  const trace: SessionTrace = {
    opened: [],
    prompts: [],
    timeouts: [],
    closed: 0,
  }
  return {
    trace,
    loadReviewer: async () => async (options) => {
      trace.opened.push(options)
      return {
        id: options.resume ?? "native-1",
        send: async (prompt, { timeoutMs }) => {
          trace.prompts.push(prompt)
          trace.timeouts.push(timeoutMs)
          return { text: await respond(trace.prompts.length) }
        },
        close: async () => {
          trace.closed += 1
        },
      }
    },
  }
}

function hasReason(reason: string, message = /./) {
  return (error: unknown) =>
    error instanceof OperationalError &&
    error.reason === reason &&
    message.test(error.message)
}

describe("CLI review", () => {
  test("starts a new session, returns its native id, and closes it", async () => {
    const reviewer = fakeReviewer()

    const review = await requestReview({
      agent: "claude",
      prompt: "review prompt",
      timeoutSeconds: 30,
      cwd: REPO,
      loadReviewer: reviewer.loadReviewer,
    })

    assert.equal(review.session_id, "native-1")
    assert.equal(reviewer.trace.opened[0]?.cwd, REPO)
    assert.equal(reviewer.trace.opened[0]?.resume, undefined)
    assert.deepEqual(reviewer.trace.prompts, ["review prompt"])
    assert.equal(reviewer.trace.closed, 1)
  })

  test("resumes the requested native session", async () => {
    const reviewer = fakeReviewer()

    const review = await requestReview({
      agent: "codex",
      prompt: "follow-up",
      timeoutSeconds: 30,
      resumeSessionId: "existing",
      cwd: REPO,
      loadReviewer: reviewer.loadReviewer,
    })

    assert.equal(review.session_id, "existing")
    assert.equal(reviewer.trace.opened[0]?.resume, "existing")
  })

  test("forwards model and reasoning to the reviewer", async () => {
    const reviewer = fakeReviewer()
    await requestReview({
      agent: "pi",
      prompt: "review",
      timeoutSeconds: 30,
      model: "some/model",
      reasoning: "high",
      cwd: REPO,
      loadReviewer: reviewer.loadReviewer,
    })
    assert.equal(reviewer.trace.opened[0]?.model, "some/model")
    assert.equal(reviewer.trace.opened[0]?.effort, "high")
  })

  test("sets the configured permission mode for each reviewer", async () => {
    const permissions: Record<string, unknown> = {}
    for (const agent of AVAILABLE_AGENTS) {
      const reviewer = fakeReviewer()
      await requestReview({
        agent,
        prompt: "review",
        timeoutSeconds: 30,
        cwd: REPO,
        loadReviewer: reviewer.loadReviewer,
      })
      permissions[agent] = reviewer.trace.opened[0]?.permissions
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
      const reviewer = fakeReviewer((call) =>
        call === 1 ? "not json" : validReview(),
      )

      const review = await requestReview({
        agent: "pi",
        prompt: "review",
        timeoutSeconds: 60,
        cwd: REPO,
        loadReviewer: reviewer.loadReviewer,
      })

      assert.equal(review.session_id, "native-1")
      assert.equal(reviewer.trace.opened.length, 1)
      assert.equal(reviewer.trace.prompts.length, 2)
      assert.match(reviewer.trace.prompts[1] ?? "", /did not match/)
    })

    test("is reported when too little repair budget remains", async () => {
      const reviewer = fakeReviewer(() => "not json")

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
      assert.equal(reviewer.trace.prompts.length, 1)
    })

    test("is reported when the repair attempt times out", async () => {
      const reviewer = fakeReviewer((call) => {
        if (call === 1) return "not json"
        throw agentError("timeout")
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
    test("covers loading, startup, and the turn", async () => {
      const reviewer = fakeReviewer()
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
      const startup = reviewer.trace.opened[0]?.startupTimeoutMs ?? Infinity
      assert.ok(startup <= 19_960)
      assert.ok((reviewer.trace.timeouts[0] ?? Infinity) <= startup)
    })

    test("does not open a session after loading exhausts the budget", async () => {
      const reviewer = fakeReviewer()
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
      assert.equal(reviewer.trace.opened.length, 0)
    })

    test("does not discard a review that completes right after it", async () => {
      const reviewer = fakeReviewer(async () => {
        await new Promise((resolve) => setTimeout(resolve, 300))
        return validReview()
      })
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
      assert.equal(reviewer.trace.closed, 1)
    })

    test("is reported with the configured budget", async () => {
      const reviewer = fakeReviewer(() => {
        throw agentError("timeout")
      })

      await assert.rejects(
        requestReview({
          agent: "codex",
          prompt: "review",
          timeoutSeconds: 30,
          cwd: REPO,
          loadReviewer: reviewer.loadReviewer,
        }),
        hasReason("timeout", /exceeded the configured timeout of 30 seconds/),
      )
      assert.equal(reviewer.trace.closed, 1)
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
          classifyFailure(agentError(code as AgentErrorCode)).reason,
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
          classifyFailure(agentError("agent_failed", message)).reason,
          reason,
        )
      }
    })

    test("when the host sandbox blocks reviewer startup", () => {
      for (const code of ["EPERM", "EACCES"]) {
        const message = `Command 'codex' failed to start: spawn ${code}`
        const cause = Object.assign(new Error(`spawn ${code}`), { code })
        const error = agentError("agent_failed", message, { cause })
        assert.equal(classifyFailure(error).reason, "sandbox_restriction")
      }
    })

    test("include stderr only when the reviewer exits", () => {
      const stderr = "Error: Operation not permitted (os error 1)"
      const exited = agentError("agent_failed", "The agent exited", {
        stderr,
        exitCode: 1,
      })
      assert.equal(classifyFailure(exited).reason, "sandbox_restriction")
      assert.match(classifyFailure(exited).message, /not permitted/)

      const answered = agentError("agent_failed", "Bad model", { stderr })
      assert.equal(classifyFailure(answered).reason, "agent_cli_failed")
      assert.equal(classifyFailure(answered).message, "Bad model")
    })
  })
})
