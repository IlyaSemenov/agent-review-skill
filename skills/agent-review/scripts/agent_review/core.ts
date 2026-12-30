export const HOST_RESPONSE_MARKER = "=== AGENT_REVIEW_RESPONSE ==="
const ISSUE_KEYS = [
  "id",
  "title",
  "severity",
  "recommendation",
  "rationale",
] as const

const REQUIRED_OUTPUT_KEYS = [
  "verdict",
  "issues",
  "open_questions",
  "loop_signal",
  "approval_reason",
  "verification",
] as const
const VERDICTS = ["approve", "needs_changes", "discuss"] as const
const SEVERITIES = ["blocker", "major", "minor", "polish"] as const

export type Review = {
  verdict: (typeof VERDICTS)[number]
  issues: Array<{
    id: string
    title: string
    severity: (typeof SEVERITIES)[number]
    recommendation: string
    rationale: string
  }>
  open_questions: string[]
  loop_signal: boolean
  approval_reason: string
  verification: string
  process_feedback: string[]
}

export class OperationalError extends Error {
  reason: string

  constructor(reason: string, message: string) {
    super(message)
    this.name = "OperationalError"
    this.reason = reason
  }
}

/** The working-tree changes since an earlier round: a range of two snapshots, or a marker that the range could not be computed. */
type WorkingTreeChanges = { from: string; to: string } | { unavailable: true }

export type RoundInput = {
  reviewInput?: string
  hostResponse?: string
  hasResponseMarker: boolean
}

export function parseRoundInput(payload: string): RoundInput {
  const emptyInputMessage =
    "Review input is empty. Put review material in the file passed to --input-file. " +
    `Use either plain review input or, for a follow-up, an '${HOST_RESPONSE_MARKER}' line with new scope above it, the host response below it, or both.`
  const stripped = payload.trim()
  if (!stripped) throw new Error(emptyInputMessage)

  const lines = payload.split(/\r?\n/)
  const markerIndex = lines.findIndex(
    (line) => line.trim() === HOST_RESPONSE_MARKER,
  )
  if (markerIndex === -1)
    return { reviewInput: stripped, hasResponseMarker: false }

  const reviewInput = lines.slice(0, markerIndex).join("\n").trim() || undefined
  const hostResponse =
    lines
      .slice(markerIndex + 1)
      .join("\n")
      .trim() || undefined
  if (reviewInput === undefined && hostResponse === undefined)
    throw new Error(emptyInputMessage)
  return { reviewInput, hostResponse, hasResponseMarker: true }
}

/**
 * The first line of a full prompt, which tells the reviewer who writes to it.
 * Without it, the reviewer takes the prompt for a message from the user and applies the user's preferences for talking to them, such as the language.
 */
const SENDER_NOTE =
  "This message is from another agent, the host of this review, not from the user."

export function buildPrompt(options: {
  followUp: boolean
  /** The reviewer rules for this kind of round. */
  rules: string
  reviewMethod: string
  reviewInput?: string
  hostResponse?: string
  changes?: WorkingTreeChanges
  manualRoundToken?: string
}): string {
  const {
    followUp,
    rules,
    reviewMethod,
    reviewInput,
    hostResponse,
    changes,
    manualRoundToken,
  } = options
  const initialRound = !followUp
  const sections: string[] = []
  if (initialRound) sections.push(SENDER_NOTE, "")
  sections.push(rules.trim())
  if (initialRound) {
    sections.push(
      "",
      "<review_method>",
      reviewMethod.trim(),
      "</review_method>",
    )
  }

  if (!initialRound && changes !== undefined) {
    sections.push("", describeChanges(changes))
  }

  if (hostResponse !== undefined) {
    if (sections.length > 0) sections.push("")
    sections.push(
      "Host agent response to your previous feedback:",
      hostResponse.trim(),
    )
  }

  if (reviewInput !== undefined) {
    if (sections.length > 0) sections.push("")
    sections.push(
      initialRound ? "Review input:" : "New review input:",
      reviewInput.trimEnd(),
    )
  }

  if (!initialRound) {
    if (manualRoundToken !== undefined) {
      sections.push(
        "",
        `In your JSON response, set manual_review_token to the string ${JSON.stringify(manualRoundToken)} exactly.`,
      )
    }
    return `${sections.join("\n")}\n`
  }

  let responseInstruction = "Return exactly one bare JSON object."
  let schemaDescription = describeSchema()
  if (manualRoundToken !== undefined) {
    responseInstruction =
      "Return exactly one quadruple-backtick code fence containing a single JSON object."
    schemaDescription = `${schemaDescription}\n- manual_review_token: string, exactly ${JSON.stringify(manualRoundToken)}`
  }

  sections.push(
    "",
    responseInstruction,
    "It must have exactly these keys:",
    schemaDescription,
    "If there are no issues, return an empty issues array.",
  )
  return `${sections.join("\n")}\n`
}

/**
 * Points the reviewer at the working-tree changes since an earlier round.
 * Does not call it the previous round, because the host skips cancelled rounds and meta-reviews.
 */
export function describeChanges(changes: WorkingTreeChanges): string {
  if ("unavailable" in changes) {
    return "The changes to the working tree since the last round that reviewed this subject and was not cancelled are unavailable in this round. Check the current review subject for changes the host response does not mention, using the paths, materials, and commands of the latest review input that defines it, and `git status --short` when the subject is in the working tree."
  }
  const { from, to } = changes
  if (from === to) {
    return "The working tree matches the snapshot taken at the start of the last round that reviewed this subject and was not cancelled."
  }
  return [
    `Run \`git diff --no-relative --name-status ${from} ${to}\` to list every change to the working tree since the start of the last round that reviewed this subject and was not cancelled, including new and deleted files.`,
    `Then run \`git diff --no-relative ${from} ${to} -- ':(top,literal)<path>'\`, repeating that argument for each listed path within the review subject, and skip it when no listed path is within the subject. Verify every hunk in those paths, including those the host response does not mention.`,
    "Find what changed through this diff, not by rerunning the commands of earlier review input that show the whole subject, such as its diff against a base branch; to check these changes, read the working tree only for surrounding code and for the invariants and consumers they affect.",
  ].join(" ")
}

function describeSchema(): string {
  return [
    `- verdict: one of ${VERDICTS.join(", ")}`,
    `- issues: array of objects, each with exactly: ${ISSUE_KEYS.join(", ")}`,
    `    - severity: one of ${SEVERITIES.join(", ")}`,
    "    - every value is a non-empty string",
    "- open_questions: array of strings",
    "- loop_signal: boolean",
    "- approval_reason: string",
    "- verification: string",
    "- process_feedback: array of strings",
  ].join("\n")
}

export function looksLikeReviewPayload(
  value: unknown,
): value is Record<string, unknown> {
  return isRecord(value) && REQUIRED_OUTPUT_KEYS.every((key) => key in value)
}

export function normalizeReview(payload: unknown): Review {
  if (!looksLikeReviewPayload(payload)) {
    throw new Error("Agent response does not match the expected review payload")
  }

  const verdict = payload.verdict
  if (
    typeof verdict !== "string" ||
    !VERDICTS.includes(verdict as Review["verdict"])
  ) {
    throw new Error(`Unsupported verdict: ${String(verdict)}`)
  }

  if (!Array.isArray(payload.issues)) throw new Error("issues must be a list")
  const issues = payload.issues.map((issue, index) => {
    if (!isRecord(issue))
      throw new Error(`issue #${index + 1} must be an object`)
    const severity = issue.severity
    if (
      typeof severity !== "string" ||
      !SEVERITIES.includes(severity as Review["issues"][number]["severity"])
    ) {
      throw new Error(
        `issue #${index + 1} has unsupported severity: ${String(severity)}`,
      )
    }
    const normalized = {
      id: String(issue.id ?? "").trim(),
      title: String(issue.title ?? "").trim(),
      severity: severity as Review["issues"][number]["severity"],
      recommendation: String(issue.recommendation ?? "").trim(),
      rationale: String(issue.rationale ?? "").trim(),
    }
    if (Object.values(normalized).some((value) => !value)) {
      throw new Error(`issue #${index + 1} has empty required fields`)
    }
    return normalized
  })

  if (
    !Array.isArray(payload.open_questions) ||
    !payload.open_questions.every((item) => typeof item === "string")
  ) {
    throw new Error("open_questions must be a list of strings")
  }
  if (typeof payload.loop_signal !== "boolean")
    throw new Error("loop_signal must be a boolean")
  if (typeof payload.approval_reason !== "string") {
    throw new Error("approval_reason must be a string")
  }
  if (typeof payload.verification !== "string") {
    throw new Error("verification must be a string")
  }
  const processFeedback =
    "process_feedback" in payload ? payload.process_feedback : []
  if (
    !Array.isArray(processFeedback) ||
    !processFeedback.every((item) => typeof item === "string")
  ) {
    throw new Error("process_feedback must be a list of strings")
  }

  return {
    verdict: verdict as Review["verdict"],
    issues,
    open_questions: payload.open_questions
      .map((item) => item.trim())
      .filter(Boolean),
    loop_signal: payload.loop_signal,
    approval_reason: payload.approval_reason.trim(),
    verification: payload.verification.trim(),
    process_feedback: processFeedback
      .map((item) => item.trim())
      .filter(Boolean),
  }
}

export function buildRepairPrompt(parseError: string): string {
  return [
    "Your previous response did not match the required structured JSON output.",
    `Parsing error: ${parseError}`,
    "Return exactly one bare JSON object with exactly these keys:",
    describeSchema(),
    "",
  ].join("\n")
}

export function parseJsonObject(text: string): Record<string, unknown> {
  const stripped = stripCodeFence(text)
  let directError: unknown
  try {
    const value = JSON.parse(stripped) as unknown
    if (!isRecord(value)) throw new Error("text payload is not a JSON object")
    return value
  } catch (error) {
    directError = error
  }

  const candidates: Array<{
    length: number
    end: number
    value: Record<string, unknown>
  }> = []
  for (let start = 0; start < stripped.length; start += 1) {
    if (stripped[start] !== "{") continue
    const end = findObjectEnd(stripped, start)
    if (end === -1) continue
    try {
      const value = JSON.parse(stripped.slice(start, end)) as unknown
      if (isRecord(value)) candidates.push({ length: end - start, end, value })
    } catch {
      // Continue scanning for another complete object.
    }
  }
  if (candidates.length === 0) throw directError
  candidates.sort(
    (left, right) => right.length - left.length || right.end - left.end,
  )
  const [candidate] = candidates
  if (!candidate) throw directError
  return candidate.value
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function stripCodeFence(text: string): string {
  const stripped = text.trim()
  if (!stripped.startsWith("```")) return stripped
  const lines = stripped.split(/\r?\n/).slice(1)
  if (lines.length > 0 && lines.at(-1)?.trim().startsWith("```")) lines.pop()
  return lines.join("\n").trim()
}

function findObjectEnd(text: string, start: number): number {
  let depth = 0
  let inString = false
  let escaped = false
  for (let index = start; index < text.length; index += 1) {
    const character = text[index]
    if (inString) {
      if (escaped) escaped = false
      else if (character === "\\") escaped = true
      else if (character === '"') inString = false
      continue
    }
    if (character === '"') inString = true
    else if (character === "{") depth += 1
    else if (character === "}") {
      depth -= 1
      if (depth === 0) return index + 1
    }
  }
  return -1
}
