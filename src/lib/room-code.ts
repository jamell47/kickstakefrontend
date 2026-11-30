/**
 * Room code utilities — normalize & validate eFootball match room codes.
 *
 * eFootball room codes are numeric. They may appear with separators
 * (e.g. "483-291-002") or as a plain string ("483291002").
 * We strip all non-digits, validate length, and return a normalized code.
 */

/** Minimum/maximum length of a valid room code (digits only). */
export const MIN_ROOM_CODE_LENGTH = 6;
export const MAX_ROOM_CODE_LENGTH = 10;

/**
 * Normalize a raw clipboard/input value into a valid room code.
 * Returns `null` if the value is not a valid room code.
 *
* @example
 *   normalizeRoomCode('483-291-002') // → '483291002'
 *   normalizeRoomCode('hello')       // → null
 */
export function normalizeRoomCode(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim();
  const digits = raw.replace(/\D/g, '');
  if (digits.length < MIN_ROOM_CODE_LENGTH || digits.length > MAX_ROOM_CODE_LENGTH) {
    return null;
  }
  return digits;
}

/** Pretty-format a room code in groups of 3 (e.g. 483 291 002). */
export function formatRoomCode(code: string): string {
  const digits = code.replace(/\D/g, '');
  return digits.replace(/(\d{3})(?=\d)/g, '$1 ').trim();
}

/**
 * Determine whether a clipboard string "looks like" a room code.
 * Used to avoid showing the modal for arbitrary copied text.
 */
export function looksLikeRoomCode(value: string | null | undefined): boolean {
  return normalizeRoomCode(value) !== null;
}
