"use client";

import { useState } from "react";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase-client";

/** Exchange the Firebase ID token for an httpOnly session cookie, then reload
    into the dashboard so server components pick up the new session. */
async function startSession(user: User) {
  const idToken = await user.getIdToken();
  const res = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) throw new Error("Could not start your session. Please try again.");
  window.location.assign("/dashboard");
}

function prettyError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email or password is incorrect.";
    case "auth/email-already-in-use":
      return "That email already has an account — try signing in.";
    case "auth/weak-password":
      return "Password should be at least 6 characters.";
    case "auth/invalid-email":
      return "That doesn't look like a valid email.";
    case "auth/popup-closed-by-user":
      return "Google sign-in was cancelled.";
    case "auth/unauthorized-domain":
      return "This domain isn't authorized in Firebase Auth yet.";
    default:
      return (e as Error)?.message || "Something went wrong. Please try again.";
  }
}

export default function LoginPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<void>) {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(prettyError(e));
    } finally {
      setBusy(false);
    }
  }

  const google = () =>
    run(async () => {
      const cred = await signInWithPopup(auth, new GoogleAuthProvider());
      await startSession(cred.user);
    });

  const submitEmail = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const cred =
        mode === "signup"
          ? await createUserWithEmailAndPassword(auth, email, password)
          : await signInWithEmailAndPassword(auth, email, password);
      await startSession(cred.user);
    });
  };

  const forgot = () =>
    run(async () => {
      if (!email) {
        setError("Enter your email above first, then tap reset.");
        return;
      }
      await sendPasswordResetEmail(auth, email);
      setNotice("Password reset email sent — check your inbox.");
    });

  return (
    <div className="mx-auto max-w-md px-5 py-12">
      <div className="flash-card p-7">
        <span className="tick-b" />
        <h1 className="font-head text-3xl font-extrabold uppercase">
          {mode === "signup" ? "Create your artist account" : "Artist log in"}
        </h1>
        <p className="mt-1 text-sm text-inksoft">
          {mode === "signup"
            ? "Set up access, then build your booking profile."
            : "Sign in to your Stencil dashboard."}
        </p>

        <button onClick={google} disabled={busy} className="btn-ink mt-6 w-full">
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3 font-mono text-[11px] text-inksoft">
          <span className="h-px flex-1 bg-inksoft/40" /> OR <span className="h-px flex-1 bg-inksoft/40" />
        </div>

        <form onSubmit={submitEmail}>
          <div>
            <label htmlFor="email" className="field-label">Email</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="text-input"
              placeholder="you@example.com"
            />
          </div>
          <div className="mt-4">
            <label htmlFor="password" className="field-label">Password</label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="text-input"
              placeholder="••••••••"
            />
          </div>

          {error && <p className="mt-4 font-mono text-xs text-flashred">{error}</p>}
          {notice && <p className="mt-4 font-mono text-xs text-flashgreen">{notice}</p>}

          <button type="submit" disabled={busy} className="btn-primary mt-5 w-full">
            {busy ? "…" : mode === "signup" ? "Create account" : "Log in"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between font-mono text-xs text-inksoft">
          <button
            type="button"
            onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setError(null); setNotice(null); }}
            className="underline hover:text-stencil"
          >
            {mode === "signup" ? "Have an account? Log in" : "New here? Create an account"}
          </button>
          {mode === "signin" && (
            <button type="button" onClick={forgot} disabled={busy} className="underline hover:text-stencil">
              Forgot password?
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
