import type {
  AgentError,
  AgentErrorCode,
  PermissionMode,
  Session,
  SessionOptions,
  TurnResult,
} from "withagent"

import {
  buildRepairPrompt,
  errorMessage,
  normalizeReview,
  OperationalError,
  parseJsonObject,
  type Review,
} from "./core.ts"
import { loadWithagent } from "./runtime.ts"

export const AVAILABLE_AGENTS = ["claude", "codex", "opencode", "pi"] as const
export type AgentName = (typeof AVAILABLE_AGENTS)[number]

const MAX_PARSE_ATTEMPTS = 2
const MIN_PARSE_REPAIR_MS = 30_000
const PERMISSION_FAILURE =
  /eperm|eacces|operation not permitted|permission denied/i
const NETWORK_FAILURE =
  /enotfound|eai_again|network|could not resolve|unable to resolve/i

/**
 * What each reviewer may do.
 * OpenCode and pi have no read-only mode.
 * pi runs every command without asking even in the `native` mode, and `full` would also trust the settings and extensions of the reviewed project.
 */
const PERMISSIONS: Record<AgentName, PermissionMode> = {
  claude: "read-only",
  codex: "read-only",
  opencode: "full",
  pi: "native",
}

const NATIVE_ARGS: Partial<Record<AgentName, readonly string[]>> = {
  codex: ["-c", 'web_search="live"'],
}

/** Maps withagent error codes directly to the helper's failure reasons. */
const REASONS: Partial<Record<AgentErrorCode, string>> = {
  invalid_options: "invalid_input",
  agent_not_found: "agent_cli_unavailable",
  auth_required: "auth_unavailable",
  session_not_found: "session_lost",
  session_mismatch: "session_lost",
  timeout: "timeout",
}

export type ReviewerSession = Pick<Session, "id" | "close"> & {
  send(
    prompt: string,
    options: { timeoutMs: number },
  ): Promise<Pick<TurnResult, "text">>
}

export type OpenReviewerSession = (
  options: SessionOptions,
) => Promise<ReviewerSession>

/** Loads the package that opens reviewer sessions, within the time left for the round. */
export type LoadReviewer = (timeoutMs: number) => Promise<OpenReviewerSession>

export type CliReview = Review & { session_id: string }

/** Runs one review round with the reviewer's CLI. */
export async function requestReview(options: {
  agent: AgentName
  prompt: string
  timeoutSeconds: number
  /** The `performance.now()` value at which the round budget started; defaults to the call time. */
  startedAt?: number
  resumeSessionId?: string
  model?: string
  reasoning?: string
  cwd: string
  loadReviewer?: LoadReviewer
}): Promise<CliReview> {
  const {
    agent,
    prompt,
    timeoutSeconds,
    startedAt = performance.now(),
    resumeSessionId,
    model,
    reasoning,
    cwd,
    loadReviewer = loadWithagentReviewer,
  } = options
  const deadline = startedAt + timeoutSeconds * 1_000

  try {
    const openSession = await loadReviewer(remainingMs(deadline)).catch(
      (error: unknown) => {
        throw classifyLoadFailure(error)
      },
    )
    const session = await openSession({
      agent,
      cwd,
      resume: resumeSessionId,
      model,
      effort: reasoning,
      permissions: PERMISSIONS[agent],
      nativeArgs: NATIVE_ARGS[agent],
      startupTimeoutMs: remainingMs(deadline),
    })
    try {
      const review = await reviewInSession(agent, session, prompt, deadline)
      return { ...review, session_id: session.id }
    } finally {
      await session.close()
    }
  } catch (error) {
    const failure = classifyFailure(error)
    if (failure.reason !== "timeout") throw failure
    throw new OperationalError(
      "timeout",
      `Agent '${agent}' review exceeded the configured timeout of ${timeoutSeconds} seconds.`,
    )
  }
}

async function reviewInSession(
  agent: AgentName,
  session: ReviewerSession,
  prompt: string,
  deadline: number,
): Promise<Review> {
  let currentPrompt = prompt
  let parseFailure:
    | { attempts: number; message: string; rawOutput: string }
    | undefined
  for (let attempt = 1; attempt <= MAX_PARSE_ATTEMPTS; attempt += 1) {
    let output: string
    try {
      const timeoutMs = remainingMs(deadline)
      output = (await session.send(currentPrompt, { timeoutMs })).text
    } catch (error) {
      if (
        parseFailure !== undefined &&
        classifyFailure(error).reason === "timeout"
      ) {
        throw malformedReviewError(
          agent,
          parseFailure,
          "The structured-output repair attempt did not complete before the round deadline.",
        )
      }
      throw error
    }

    try {
      return normalizeReview(parseJsonObject(output))
    } catch (error) {
      parseFailure = {
        attempts: attempt,
        message: errorMessage(error),
        rawOutput: output,
      }
    }

    if (attempt === MAX_PARSE_ATTEMPTS)
      throw malformedReviewError(agent, parseFailure)

    if (deadline - performance.now() < MIN_PARSE_REPAIR_MS) {
      throw malformedReviewError(
        agent,
        parseFailure,
        `The structured-output repair attempt was skipped because fewer than ${MIN_PARSE_REPAIR_MS / 1_000} seconds remained.`,
      )
    }
    currentPrompt = buildRepairPrompt(parseFailure.message)
  }

  throw new Error("Unreachable parse-attempt state")
}

/** Turns anything that a round throws into the reason that the host acts on. */
export function classifyFailure(error: unknown): OperationalError {
  if (error instanceof OperationalError) return error
  if (!isAgentError(error))
    return new OperationalError("agent_cli_failed", errorMessage(error))

  const reason = REASONS[error.code]
  if (reason !== undefined) return new OperationalError(reason, error.message)

  // A reviewer that exits by itself explains why only on stderr.
  const hasExited = error.exitCode !== undefined || error.signal !== undefined
  const message = [error.message, hasExited && error.stderr?.trim()]
    .filter(Boolean)
    .join("\n")
  // A reviewer that keeps running can report a denied command of its own, so there the message must name the files of the reviewer.
  if (
    isPermissionError(error.cause) ||
    (PERMISSION_FAILURE.test(message) &&
      (hasExited || /\.pi|\.claude|\.codex|opencode/i.test(message)))
  ) {
    return new OperationalError("sandbox_restriction", message)
  }
  return new OperationalError(
    NETWORK_FAILURE.test(message)
      ? "dependency_unavailable"
      : "agent_cli_failed",
    message,
  )
}

function classifyLoadFailure(error: unknown): OperationalError {
  if (error instanceof OperationalError) return error
  const message = errorMessage(error)
  return new OperationalError(
    PERMISSION_FAILURE.test(message)
      ? "sandbox_restriction"
      : "dependency_unavailable",
    message,
  )
}

/** Checks for an OS permission error in the cause of a failed reviewer launch. */
function isPermissionError(cause: unknown): boolean {
  const { code } = (cause ?? {}) as NodeJS.ErrnoException
  return code === "EPERM" || code === "EACCES"
}

/** Recognizes the error by its name, because the package with its class is loaded at run time. */
function isAgentError(error: unknown): error is AgentError {
  return error instanceof Error && error.name === "AgentError"
}

async function loadWithagentReviewer(
  timeoutMs: number,
): Promise<OpenReviewerSession> {
  const { createSession } = await loadWithagent({ timeoutMs })
  return createSession
}

function malformedReviewError(
  agent: AgentName,
  failure: { attempts: number; message: string; rawOutput: string },
  detail?: string,
): OperationalError {
  const attempts = `${failure.attempts} attempt${failure.attempts === 1 ? "" : "s"}`
  const suffix = detail === undefined ? "" : `\n${detail}`
  return new OperationalError(
    "agent_cli_failed",
    `Agent '${agent}' returned malformed structured output after ${attempts}: ${failure.message}\nRaw output:\n${failure.rawOutput}${suffix}`,
  )
}

function remainingMs(deadline: number): number {
  const remaining = Math.ceil(deadline - performance.now())
  if (remaining <= 0)
    throw new OperationalError("timeout", "The review exceeded its deadline.")
  return remaining
}
