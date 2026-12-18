import React, { useMemo, useState } from "react";
import { supabase, supabaseReady } from "../lib/supabase";
import Hero from "../components/Hero";
import EmailCodeForm from "../components/EmailCodeForm";
import PrivacyPolicyModal from "../components/PrivacyPolicyModal";

function navigateTo(path) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [confirmEmailFor, setConfirmEmailFor] = useState("");

  const registered = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("registered") === "1";
  }, []);

  async function login(event) {
    event.preventDefault();
    setMessage("");

    if (!supabaseReady) {
      setMessage("The database connection is not configured.");
      return;
    }

    if (!email.trim() || !password) {
      setMessage("Please enter your email and password.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });

    setLoading(false);

    if (error) {
      // Supabase's own wording ("Email not confirmed") is accurate but easy
      // to misread as a typo error. Naming the actual cause, and where to
      // go to resolve it, matches fevnote's describeAuthError.
      // Neon Auth emails a fresh confirmation code when an unconfirmed
      // account tries to sign in, so the code form can open straight away.
      if (error.code === "EMAIL_NOT_VERIFIED") {
        setConfirmEmailFor(email.trim());
      } else {
        setMessage(error.message);
      }
      return;
    }

    navigateTo("/admin");
  }

  if (confirmEmailFor) {
    return (
      <div className="page-shell">
        <main className="container narrow">
          <section className="card hero-card">
            <Hero />
            <h1>Confirm your email</h1>
            <EmailCodeForm email={confirmEmailFor} onVerified={() => navigateTo("/admin")} />
            <p className="auth-switch-text">
              <button type="button" className="text-link text-link-button" onClick={() => setConfirmEmailFor("")}>
                Back to sign in
              </button>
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

          <h1>Sign in</h1>
          <p>Sign in to create and manage user tests.</p>

          {registered ? (
            <p className="success-box">
              Account created. Please sign in.
            </p>
          ) : null}

          <form className="form-stack" onSubmit={login}>
            <label className="form-block">
              <span className="form-label">Email</span>
              <input
                className="text-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="form-block">
              <span className="form-label">Password</span>
              <input
                className="text-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            <p className="auth-switch-text">
              <a href="/forgot-password">Forgot your password?</a>
            </p>

            {message ? <p className="error-box">{message}</p> : null}

            <button className="primary-button" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="auth-switch-text">
            Need an account? <a href="/register">Register</a>
          </p>

          <p className="auth-switch-text">
            <button type="button" className="text-link text-link-button" onClick={() => setPrivacyOpen(true)}>
              Privacy policy
            </button>
          </p>
        </section>
      </main>

      <PrivacyPolicyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}
