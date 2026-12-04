export const UNLOCK_COOKIE = "atk_demo_unlocked";

const ATTRIBUTES = "HttpOnly; SameSite=Lax; Path=/; Max-Age=86400";
const SEPARATOR = ".";
const MAX_IDS = 50;
const REPORT_ID = /^ATK-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

/** Report IDs unlocked in this browser (demo only; Phase 4 ties unlocks to verified payments). */
export function readUnlocked(cookieHeader: string | null): Set<string> {
  if (!cookieHeader) return new Set();
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1 || part.slice(0, eq).trim() !== UNLOCK_COOKIE) continue;
    const value = part.slice(eq + 1).trim();
    return new Set(
      value
        .split(SEPARATOR)
        .filter((id) => REPORT_ID.test(id))
        .slice(-MAX_IDS),
    );
  }
  return new Set();
}

/** `Set-Cookie` value that adds `reportId`, keeping the most recent `MAX_IDS` unlocks. */
export function withUnlocked(set: Set<string>, reportId: string): string {
  const ids = [...set].filter((id) => id !== reportId && REPORT_ID.test(id));
  ids.push(reportId);
  return `${UNLOCK_COOKIE}=${ids.slice(-MAX_IDS).join(SEPARATOR)}; ${ATTRIBUTES}`;
}
