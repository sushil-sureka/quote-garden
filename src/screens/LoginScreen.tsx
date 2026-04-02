import { FormEvent, useState } from "react";
import { useAuth } from "../auth/AuthContext";

export function LoginScreen() {
  const { signIn, signUp, authError, clearAuthError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    clearAuthError();
    if (!email.trim() || !password) return;
    setBusy(true);
    try {
      if (mode === "signin") {
        await signIn(email, password);
      } else {
        await signUp(email, password);
      }
    } catch {
      /* authError set in context */
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="screen screen-narrow login-screen">
      <h1 className="screen-title">Quote Garden</h1>
      <p className="screen-lead">
        Sign in with your email and password. Your quotes are stored in your own
        secure cloud account.
      </p>
      <div className="card">
        <div className="tabs login-tabs">
          <button
            type="button"
            className={`tab ${mode === "signin" ? "tab-active" : ""}`}
            onClick={() => {
              setMode("signin");
              clearAuthError();
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            className={`tab ${mode === "signup" ? "tab-active" : ""}`}
            onClick={() => {
              setMode("signup");
              clearAuthError();
            }}
          >
            Create account
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <label className="field">
            <span className="field-label">Email</span>
            <input
              className="input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span className="field-label">Password</span>
            <input
              className="input"
              type="password"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </label>
          {authError ? (
            <p className="bulk-error" role="alert">
              {authError}
            </p>
          ) : null}
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy
              ? "…"
              : mode === "signin"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>
      </div>
    </div>
  );
}
