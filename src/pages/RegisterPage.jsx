import React, { useState } from "react";
import { MIN_PASSWORD_LENGTH, supabase, supabaseReady } from "../lib/supabase";
import EmailCodeForm from "../components/EmailCodeForm";
import { CONSENT_VERSION, hasLocalConsent } from "./ConsentPage";
import { PRIVACY_POLICY_VERSION } from "./PrivacyPolicyPage";
import Hero from "../components/Hero";
import PrivacyPolicyModal from "../components/PrivacyPolicyModal";

function normalizeInviteCode(value) {
  return value.trim().toUpperCase();
}

function navigateTo(path) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

// Since the move to Neon (December 2026) the sign-up details below are kept
// on this device until the emailed code is entered, then handed to the
// complete_signup database function, which enforces the invite code and
// writes the profile (see src/lib/supabase.js). The rest of this note
// describes the Supabase arrangement it replaced.
//
// Registration Step 5. The invite code stays, but the account is now
// created by supabase.auth.signUp alone, with the invite code, display
// name and consent version carried in as sign-up metadata rather than
// written by a second call afterwards. The public.handle_new_user
// trigger (Registration Step 1) reads that metadata, enforces the
// invite code at the database itself, and writes the profile row. This
// page's own validate_invite_code check before signUp stays in place
// as a friendly pre-check, on fevnote's Register.jsx pattern: it gives
// a clear "invite code is not valid" message before the account is
// even attempted, while the trigger remains the real enforcement point
// behind it.
//
// A privacy policy version is not stamped here yet. Studier does not
// have a published privacy policy to record agreement to; see
// harness-docs/PLAN-privacy-policy.md. Adding privacy_version to the
// metadata below is the last part of that plan's Step 4, once the
// policy itself exists.
export default function RegisterPage() {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkEmailFor, setCheckEmailFor] = useState("");
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  async function register(event) {
    event.preventDefault();
    setMessage("");

    if (!hasLocalConsent()) {
      navigateTo("/");
      return;
    }

    const cleanDisplayName = displayName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanInviteCode = normalizeInviteCode(inviteCode);

    if (!cleanDisplayName) {
      setMessage("Display name is required.");
      return;
    }

    if (!cleanEmail) {
      setMessage("Email is required.");
      return;
    }

    if (!password || password.length < MIN_PASSWORD_LENGTH) {
      setMessage(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    if (!cleanInviteCode) {
      setMessage("Invite code is required.");
      return;
    }

    if (!privacyAgreed) {
      setMessage("Please read and agree to the privacy policy before creating an account.");
      return;
    }

    setLoading(true);

    // Friendly pre-check only. The database trigger enforces this for
    // real; this call exists so an expired or already-used code fails
    // with a clear message here rather than a generic one from signUp.
    const { data: inviteOk, error: inviteError } = await supabase.rpc("validate_invite_code", {
      p_code: cleanInviteCode
    });

    // A failed call used to be indistinguishable from a rejected code, so
    // someone holding a perfectly good invite would be told their invite
    // was bad and would have no way to get past it.
    if (inviteError) {
      setLoading(false);
      setMessage(`Could not check the invite code: ${inviteError.message}`);
      return;
    }

    if (inviteOk !== true) {
      setLoading(false);
      setMessage("Invite code is not valid or has reached its limit.");
      return;
    }

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          invite_code: cleanInviteCode,
          display_name: cleanDisplayName,
          consent_version: CONSENT_VERSION,
          privacy_version: PRIVACY_POLICY_VERSION
        }
      }
    });

    setLoading(false);

    if (signUpError) {
      setMessage(signUpError.message);
      return;
    }

    // Supabase silently no-ops instead of erroring when the email already
    // has an account, so it does not reveal which emails are registered.
    // An empty identities array is how that shows up.
    if (signUpData?.user?.identities && signUpData.user.identities.length === 0) {
      setMessage("An account with this email already exists. Try signing in instead.");
      return;
    }

    // With email confirmation switched on, signUp returns a user but no
    // session, and the account cannot sign in until the link is
    // followed. Without confirmation switched on, a session comes back
    // immediately and there is nothing to wait for.
    if (!signUpData?.session) {
      setCheckEmailFor(cleanEmail);
      return;
    }

    navigateTo("/admin");
  }

  if (checkEmailFor) {
    return (
      <div className="page-shell">
        <main className="container narrow">
          <section className="card hero-card">
            <Hero />
            <h1>Check your email</h1>
            <EmailCodeForm email={checkEmailFor} onVerified={() => navigateTo("/admin")} />
            <p className="auth-switch-text">
              <a href="/login">Back to sign in</a>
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

          <h1>Create account</h1>

          <form className="form-stack" onSubmit={register}>
            <label className="form-block">
              <span className="form-label">Display name</span>
              <input
                className="text-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </label>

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

            <label className="form-block">
              <span className="form-label">Invite code</span>
              <input
                className="text-input"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
              />
            </label>

            <p className="muted-text">
              Our{" "}
              <button type="button" className="text-link text-link-button" onClick={() => setPrivacyOpen(true)}>
                privacy policy
              </button>{" "}
              explains what Studier collects about you and about the people who answer your tests.
            </p>

            <label className="consent-check-row">
              <input
                type="checkbox"
                checked={privacyAgreed}
                onChange={(e) => setPrivacyAgreed(e.target.checked)}
              />
              <span>I have read the privacy policy and agree to it.</span>
            </label>

            {message ? <p className="error-box">{message}</p> : null}

            <button className="primary-button" disabled={loading || !privacyAgreed}>
              {loading ? "Creating..." : "Create account"}
            </button>
          </form>

          <p className="auth-switch-text">
            Already have an account? <a href="/login">Sign in</a>
          </p>
        </section>
      </main>

      <PrivacyPolicyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}
