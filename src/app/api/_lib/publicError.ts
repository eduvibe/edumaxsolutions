type BackendErrorLike = {
  code?: unknown;
};

/** Convert backend errors into safe client messages without changing response shapes. */
export function publicServiceError(error: unknown, context: string): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as BackendErrorLike).code ?? "")
      : "";

  console.error(`[api] ${context} failed`, { code: code || "unknown" });

  if (code === "23505") return "A record with these details already exists.";
  if (code === "23503") return "This record is linked to other data and cannot be changed or removed.";
  if (code === "23502" || code === "23514" || code === "22P02") {
    return "Some submitted information is invalid.";
  }
  if (code === "42501") return "You are not authorized to perform this action.";

  return "The request could not be completed. Please try again.";
}
