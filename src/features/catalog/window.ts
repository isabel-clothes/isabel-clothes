const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Visibility window when a piece is published.
 * With N early-access days, preferential customers see it now and the public in N days.
 */
export function publishWindow(earlyAccessDays: number, now = new Date()) {
  return {
    public_from: new Date(now.getTime() + earlyAccessDays * DAY_MS).toISOString(),
    preferential_from: earlyAccessDays > 0 ? now.toISOString() : null,
  };
}
