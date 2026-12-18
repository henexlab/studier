import React, { useState } from "react";
import { resendSignupCode, verifySignupCode } from "../lib/supabase";

// Confirms a new account with the six-digit code Neon Auth emails. Used
// after "Create account", and on the sign-in page when an account that was
// never confirmed tries to sign in. A right code signs the person in.
export default function EmailCodeForm({ email, onVerified }) {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function confirm(event) {
    event.preventDefault();
    setMessage("");
    setNotice("");
    const cleanCode = code.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleanCode)) {
      setMessage("Enter the 6-digit code from the email.");
      return;
    }
    setLoading(true);
    const { error } = await verifySignupCode(email, cleanCode);
    setLoading(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    onVerified();
  }

  async function resend() {
    setMessage("");
    setNotice("");
    const { error } = await resendSignupCode(email);
    if (error) {
      setMessage(error.message);
      return;
    }
    setNotice(`A new code is on its way to ${email}.`);
  }

  return (
    <form className="form-stack" onSubmit={confirm}>
      <p>
        We sent a 6-digit code to {email}. Enter it here to confirm your email. The email may take a
        minute, and it is worth checking your spam folder.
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

      {message ? <p className="error-box">{message}</p> : null}
      {notice ? <p className="success-box">{notice}</p> : null}

      <button className="primary-button" disabled={loading}>
        {loading ? "Checking..." : "Confirm"}
      </button>

      <p className="auth-switch-text">
        <button type="button" className="text-link text-link-button" onClick={resend}>
          Send a new code
        </button>
      </p>
    </form>
  );
}
