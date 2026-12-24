type ProbeResult = { available: true; value: unknown } | { available: false };
type RelationState =
  | { kind: "available" }
  | { kind: "missing"; retryAt: number }
  | { kind: "probing"; promise: Promise<ProbeResult> };

const relationStates = new Map<string, RelationState>();
const MISSING_RELATION_RETRY_MS = 5 * 60 * 1000;

function isMissingRelationError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const value = error as { code?: unknown; status?: unknown; message?: unknown; details?: unknown };
  const code = typeof value.code === "string" ? value.code : "";
  if (code === "PGRST205" || code === "42P01") return true;
  if (value.status !== 404) return false;
  const message = [value.message, value.details]
    .filter((part): part is string => typeof part === "string")
    .join(" ")
    .toLowerCase();
  return message.includes("table") || message.includes("relation") || message.includes("schema cache");
}

export function isOptionalSupabaseRelationMissing(relation: string): boolean {
  const state = relationStates.get(relation);
  if (state?.kind !== "missing") return false;
  if (Date.now() < state.retryAt) return true;
  relationStates.delete(relation);
  return false;
}

/**
 * Read an optional table without repeatedly calling a relation PostgREST has
 * confirmed is absent. The first in-flight query also acts as the availability
 * probe; concurrent callers wait for it instead of generating a burst of 404s.
 * Missing-table results are retried after a short cooldown so newly applied
 * migrations can be discovered without a deploy.
 */
export async function readOptionalSupabaseRelation<T>(
  relation: string,
  read: () => Promise<T>,
  fallback: T,
): Promise<T> {
  let state = relationStates.get(relation);
  if (state?.kind === "missing") {
    if (Date.now() < state.retryAt) return fallback;
    relationStates.delete(relation);
    state = undefined;
  }

  const runKnownRelation = async (): Promise<T> => {
    try {
      return await read();
    } catch (error) {
      if (isMissingRelationError(error)) {
        relationStates.set(relation, { kind: "missing", retryAt: Date.now() + MISSING_RELATION_RETRY_MS });
      }
      return fallback;
    }
  };

  if (state?.kind === "available") return runKnownRelation();
  if (state?.kind === "probing") {
    const result = await state.promise;
    return result.available ? runKnownRelation() : fallback;
  }

  const promise: Promise<ProbeResult> = Promise.resolve()
    .then(read)
    .then(
      (value) => {
        relationStates.set(relation, { kind: "available" });
        return { available: true, value } as const;
      },
      (error: unknown) => {
        if (isMissingRelationError(error)) {
          relationStates.set(relation, { kind: "missing", retryAt: Date.now() + MISSING_RELATION_RETRY_MS });
        } else {
          relationStates.delete(relation);
        }
        return { available: false } as const;
      },
    );
  relationStates.set(relation, { kind: "probing", promise });
  const result = await promise;
  return result.available ? result.value as T : fallback;
}
