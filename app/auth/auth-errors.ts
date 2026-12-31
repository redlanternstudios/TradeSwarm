type Mode = "signin" | "signup"

/** Only user-actionable messages are shown; never expose provider internals. */
export function accountError(error: unknown, mode: Mode): string {
  const details = error && typeof error === "object" ? error as { name?: unknown; message?: unknown; code?: unknown; status?: unknown } : {}
  const name = typeof details.name === "string" ? details.name : ""
  const message = typeof details.message === "string" ? details.message : ""
  const code = typeof details.code === "string" ? details.code : ""
  if (name === "AuthRetryableFetchError" || name === "TypeError" || /failed to fetch|networkerror|network request failed|load failed|fetch failed/i.test(message) || (typeof details.status === "number" && details.status >= 500)) {
    return mode === "signin"
      ? "The sign-in service couldn’t be reached. Please try again shortly."
      : "The account service couldn’t be reached. We couldn’t confirm your account was created. Please try again shortly."
  }
  if (mode === "signin") {
    if (code === "invalid_credentials" || /invalid login credentials/i.test(message)) {
      return "The email or password was not accepted. Please check your details and try again."
    }
    if (code === "email_not_confirmed") {
      return "Please verify your email before signing in."
    }
  }
  if (code === "over_request_rate_limit" || code === "over_email_send_rate_limit" || details.status === 429) {
    return "Too many attempts. Please wait a moment before trying again."
  }
  return mode === "signin"
    ? "We couldn’t sign you in. Please try again."
    : "We couldn’t confirm your account was created. Please try again."
}
