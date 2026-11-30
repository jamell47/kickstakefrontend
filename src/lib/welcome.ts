/**
 * Dynamic, gaming-flavored welcome greeting based on time of day.
 *
 * Uses the authenticated user's `username` from the auth store. If no
 * username is available we fall back to a neutral "player" greeting so the
 * home screen never shows a raw `undefined`.
 */

export type DayPart = 'morning' | 'afternoon' | 'evening';

/** Resolve the current part of the day (24h hour). */
export function getDayPart(hour: number): DayPart {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  return 'evening';
}

/** Main greeting line, e.g. "Good morning, John! ☀️🎮" */
export function getGreeting(username: string | null | undefined, now: Date = new Date()): string {
  const part = getDayPart(now.getHours());
  const name = username?.trim() || 'player';
  const emoji = part === 'morning' ? '☀️' : part === 'afternoon' ? '🔥' : '🌙';
  return `Good ${part}, ${name}! ${emoji}🎮`;
}

/** Short tagline shown beneath the greeting. */
export function getTagline(): string {
  return 'Ready for your next battle? Play smart. Win big. Rise. 🏆';
}
