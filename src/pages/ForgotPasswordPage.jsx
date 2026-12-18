import React, { useState } from "react";
import { MIN_PASSWORD_LENGTH, requestPasswordReset, resetPasswordWithCode, supabaseReady } from "../lib/supabase";
import Hero from "../components/Hero";

// Password reset with an emailed six-digit code, one screen in three steps:
// email, then code and new password, then done. Neon Auth answers the same
// whether or not the address has an account, and this page says the same
// thing either way: confirming or denying that an email is registered is
// itself a privacy leak. Since the move to Neon (December 2026) this
// replaces the Supabase reset link and the separate ResetPasswordPage.
export default function ForgotPasswordPage() {
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function sendCode(event) {
    if (event) event.preventDefault();
    setMessage("");
    setNotice("");

    if (!supabaseReady) {
      setMessage("The database connection is not configured.");
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setMessage("Enter your email.");
      return;
    }

    setLoading(true);
    const { error } = await requestPasswordReset(cleanEmail);
    setLoading(false);

    if (error) {
      setMessage(error.message || "Could not send the reset code. Please try again.");
      return;
    }

    if (step === "code") setNotice(`A new code is on its way to ${cleanEmail}.`);
    setStep("code");
  }

  async function savePassword(event) {
    event.preventDefault();
    setMessage("");
    setNotice("");

    const cleanCode = code.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleanCode)) {
      setMessage("Enter the 6-digit code from the email.");
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setMessage(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirmPassword) {
      setMessage("The two passwords do not match.");
      return;
    }

    setLoading(true);
    const { error } = await resetPasswordWithCode(email, cleanCode, password);
    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setStep("done");
  }

  if (step === "done") {
    return (
      <div className="page-shell">
        <main className="container narrow">
          <section className="card hero-card">
            <Hero />
            <h1>Password changed</h1>
            <p>Your new password is saved. Sign in with it now.</p>
            <p className="auth-switch-text">
              <a href="/login">Go to sign in</a>
            </p>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <main className="container narrow">
        <section className="card hero-card">
          <Hero />

          <h1>Reset your password</h1>

          {step === "email" ? (
            <>
              <p>Enter the email on your account and we'll send a 6-digit code.</p>
              <form className="form-stack" onSubmit={sendCode}>
                <label className="form-block">
                  <span className="form-label">Email</span>
                  <input
                    className="text-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>

                {message ? <p className="error-box">{message}</p> : null}

                <button className="primary-button" disabled={loading}>
                  {loading ? "Sending..." : "Send code"}
                </button>
              </form>
            </>
          ) : (
            <form className="form-stack" onSubmit={savePassword}>
              <p>
                If an account exists for {email.trim()}, a 6-digit code is on its way. Enter it below
                with your new password. It is worth checking your spam folder.
              </p>

              <label className="form-block">
                <span className="form-label">Code</span>
                <input
                  className="text-input"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={10}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </label>

              <label className="form-block">
                <span className="form-label">New password</span>
                <input
                  className="text-input"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>

              <label className="form-block">
                <span className="form-label">Confirm new password</span>
                <input
                  className="text-input"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </label>

              {message ? <p className="error-box">{message}</p> : null}
              {notice ? <p className="success-box">{notice}</p> : null}

              <button className="primary-button" disabled={loading}>
                {loading ? "Saving..." : "Save new password"}
              </button>

              <p className="auth-switch-text">
                <button type="button" className="text-link text-link-button" onClick={() => sendCode()}>
                  Send a new code
                </button>
              </p>
            </form>
          )}

          <p className="auth-switch-text">
            <a href="/login">Back to sign in</a>
          </p>
        </section>
      </main>
    </div>
  );
}
