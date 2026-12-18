// Server-side auth helpers. Server-only: never reaches the client bundle.
import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { DecodedIdToken } from "firebase-admin/auth";
import { auth } from "./firebase-admin";
import { getArtistById } from "./store";
import type { Artist } from "./types";

export const SESSION_COOKIE = "__session";
// Session cookie lifetime. createSessionCookie allows up to 14 days.
export const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 5; // 5 days

/**
 * Read and verify the session cookie. Returns the decoded claims, or null if
 * there is no valid session. `checkRevoked: true` means a revoked session
 * (e.g. after logout) is rejected — at the cost of an RPC per call, so this is
 * wrapped in React cache() to dedupe within a single request (layout + page).
 */
export const getSession = cache(async (): Promise<DecodedIdToken | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    return await auth.verifySessionCookie(token, true);
  } catch {
    return null;
  }
});

/**
 * Gate a page on an approved-or-pending artist account.
 * - Not signed in        -> /login
 * - Signed in, no profile -> /onboarding
 * Returns the UID and the artist profile (which may be active:false/pending).
 */
export async function requireArtist(): Promise<{ uid: string; artist: Artist }> {
  const session = await getSession();
  if (!session) redirect("/login");
  const artist = await getArtistById(session.uid);
  if (!artist) redirect("/onboarding");
  return { uid: session.uid, artist };
}

/** Revoke refresh tokens for the current session and clear the cookie. */
export async function destroySession(): Promise<void> {
  const session = await getSession();
  if (session) {
    try {
      await auth.revokeRefreshTokens(session.uid);
    } catch {
      // Best-effort revoke; we still clear the cookie below.
    }
  }
  (await cookies()).delete(SESSION_COOKIE);
}
