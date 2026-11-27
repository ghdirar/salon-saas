/**
 * Extracts a human-readable message from any thrown value. Handles native
 * `Error` instances as well as Supabase/PostgREST error objects (which have
 * a `.message` property but are plain objects, not `Error` instances, so
 * `String(err)` on them yields the useless "[object Object]").
 */
export function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const message = (err as { message: unknown }).message
    if (typeof message === 'string' && message) return message
  }
  if (typeof err === 'string') return err
  try {
    return JSON.stringify(err)
  } catch {
    return String(err)
  }
}
