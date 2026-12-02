const BADGE_MAX = 9;

/** Tab badge text: nothing at zero, then 1–9, then "9+". */
export function unreadBadge(
  unread: number,
  formatNumber: (n: number) => string,
): string | undefined {
  if (unread <= 0) return undefined;
  return unread > BADGE_MAX ? `${formatNumber(BADGE_MAX)}+` : formatNumber(unread);
}
