import type { TokenClaims } from "./types";

export function decodeToken(token: string | null): TokenClaims | null {
  if (!token) return null;
  try {
    const part = token.split(".")[1];
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "="));
    const claims = JSON.parse(json) as TokenClaims;
    if (!claims.sub || !claims.role) return null;
    return claims;
  } catch {
    return null;
  }
}

export function isExpired(claims: TokenClaims | null, skewMs = 5000) {
  if (!claims) return true;
  if (!claims.exp) return false;
  return claims.exp * 1000 - skewMs <= Date.now();
}
