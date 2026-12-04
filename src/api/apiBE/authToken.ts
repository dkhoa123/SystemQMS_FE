export type AuthTokenClaims = Record<string, unknown> & {
  exp?: number;
  Name?: string;
  name?: string;
  Username?: string;
  username?: string;
};

export function readAuthTokenClaims(token: string): AuthTokenClaims | null {
  try {
    const encodedPayload = token.split(".")[1];
    if (!encodedPayload) return null;

    const base64 = encodedPayload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = decodeURIComponent(
      atob(base64)
        .split("")
        .map((character) =>
          `%${character.charCodeAt(0).toString(16).padStart(2, "0")}`,
        )
        .join(""),
    );

    return JSON.parse(decoded) as AuthTokenClaims;
  } catch {
    return null;
  }
}

export function isAccessTokenValid(token: string | null): token is string {
  if (!token) return false;
  const claims = readAuthTokenClaims(token);
  return typeof claims?.exp === "number" && claims.exp * 1000 > Date.now();
}

export function getAuthDisplayName(token: string | null): string {
  if (!token) return "Người dùng";
  const claims = readAuthTokenClaims(token);
  const displayName = claims?.Name ?? claims?.name ?? claims?.Username ?? claims?.username;
  return typeof displayName === "string" && displayName.trim()
    ? displayName
    : "Người dùng";
}
