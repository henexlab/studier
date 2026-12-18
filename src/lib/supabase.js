import { createClient } from "@neon/neon-js";

// Studier moved from Supabase to Neon in December 2026 (database in Sydney,
// sign-in through Neon Auth). This file keeps the name and the `supabase`
// export it had before, so the pages that only read and write tables
// (`supabase.from(...)`, `supabase.rpc(...)`) did not need to change.
// Neon's Data API speaks the same query language as Supabase's.
//
// What did change is sign-in. `supabase.auth` below is a small layer that
// offers the handful of Supabase auth calls the app used, on top of Neon
// Auth. Neon Auth confirms an email address with a six-digit code rather
// than a link, so registration and password reset now ask for a code; the
// helpers for that are exported separately at the bottom of this file.
//
// Two addresses, both designed to be public:
// - VITE_NEON_DATA_API_URL is where every table read and write goes. Row
//   Level Security in the database decides what each request may see.
// - Sign-in goes to /api/auth on this same site (api/neon-auth-proxy.js
//   forwards it to Neon Auth), so the sign-in cookie belongs to Studier and
//   Safari does not drop it.

const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL || "";
const authSetting = import.meta.env.VITE_NEON_AUTH_URL || "/api/auth";

function resolveAuthUrl(value) {
  if (value.startsWith("/")) return `${window.location.origin}${value}`;
  return value;
}

export const supabaseReady = Boolean(dataApiUrl);

// allowAnonymous: participants answer a published test without signing in.
// The Data API refuses a request with no token at all, so the client fetches
// a short-lived anonymous token for them. The database's anonymous role may
// only read published test content and call the participant functions.
const client = supabaseReady
  ? createClient({
      auth: { url: resolveAuthUrl(authSetting), allowAnonymous: true },
      dataApi: { url: dataApiUrl }
    })
  : null;

const auth = client ? client.auth : null;

export const MIN_PASSWORD_LENGTH = 8;

// The Neon Auth client either returns { data, error } or throws on an HTTP
// failure. Both become { data, error } here, with error shaped like
// Supabase's ({ message, code, status }) so existing pages can show it.
async function call(run) {
  try {
    const result = await run();
    if (result?.error) return { data: null, error: normaliseError(result.error) };
    return { data: result?.data ?? null, error: null };
  } catch (thrown) {
    return { data: null, error: normaliseError(thrown) };
  }
}

function normaliseError(error) {
  const body = error?.body ?? error?.error ?? {};
  const code = error?.code ?? body.code ?? null;
  const raw = error?.message ?? body.message ?? "";
  return { code, status: error?.status ?? error?.statusCode ?? null, message: describeError(code, raw) };
}

function describeError(code, raw) {
  switch (code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "Email or password is incorrect.";
    case "EMAIL_NOT_VERIFIED":
      return "This account has not been confirmed yet. Enter the code we emailed you.";
    case "PASSWORD_TOO_SHORT":
      return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    case "PASSWORD_TOO_LONG":
      return "Password is too long.";
    case "INVALID_EMAIL":
      return "Please enter a valid email address.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Try signing in instead.";
    case "INVALID_OTP":
      return "That code is not right. Check the email and try again.";
    case "OTP_EXPIRED":
      return "That code has expired. Ask for a new one.";
    case "TOO_MANY_ATTEMPTS":
      return "Too many tries. Ask for a new code.";
    default:
      break;
  }
  const lower = String(raw).toLowerCase();
  if (lower.includes("failed to fetch") || lower.includes("network") || lower.includes("load failed")) {
    return "Could not reach the server. Check your connection and try again.";
  }
  return raw || "Something went wrong. Please try again.";
}

function toSession(data) {
  const user = data?.user;
  if (!user) return null;
  return { user: { id: user.id, email: user.email } };
}

// On Supabase a database trigger read the invite code, display name and
// consent versions from the sign-up metadata and wrote the profile row.
// Neon's user table cannot carry a trigger, so the details are kept on this
// device between "Create account" and entering the emailed code, and handed
// to the complete_signup database function once the new account is signed
// in. That function uses up the invite code and creates the profile.
const PENDING_SIGNUP_KEY = "studier.pendingSignup";

function readPendingSignup() {
  try {
    const raw = window.localStorage.getItem(PENDING_SIGNUP_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writePendingSignup(value) {
  try {
    if (value) window.localStorage.setItem(PENDING_SIGNUP_KEY, JSON.stringify(value));
    else window.localStorage.removeItem(PENDING_SIGNUP_KEY);
  } catch {
    // Private browsing can refuse storage. The account still exists; only
    // the profile would be missing, and the app already copes with that.
  }
}

async function completeSignupIfPending(session) {
  const pending = readPendingSignup();
  const email = session?.user?.email?.toLowerCase();
  if (!pending || !email || pending.email !== email) return;

  // Right after the code is accepted the client can still be holding the
  // signed-out state for a moment, and the call then goes out as an
  // anonymous visitor, which may not call complete_signup. So: fetch the
  // session afresh and retry a few times. If every try fails, the details
  // stay on this device and the next app start tries again.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
    await call(() => auth.getSession({ fetchOptions: { headers: { "X-Force-Fetch": "true" } } }));

    let error;
    try {
      ({ error } = await client.rpc("complete_signup", {
        p_invite_code: pending.inviteCode || null,
        p_display_name: pending.displayName || null,
        p_consent_version: pending.consentVersion || null,
        p_privacy_version: pending.privacyVersion || null
      }));
    } catch (thrown) {
      error = thrown;
    }

    if (!error) {
      writePendingSignup(null);
      return;
    }
  }
}

let knownUserId;

function notifySessionChanged() {
  try {
    auth.$store.notify("$sessionSignal");
  } catch {
    // Listeners still catch up on the next focus refresh.
  }
}

const authLayer = {
  async getSession() {
    const { data } = await call(() => auth.getSession());
    const session = toSession(data);
    if (session) await completeSignupIfPending(session);
    return { data: { session }, error: null };
  },

  onAuthStateChange(callback) {
    const unsubscribe = auth.useSession.subscribe(async (state) => {
      if (state?.isPending) return;
      const session = toSession(state?.data);
      const userId = session?.user?.id ?? null;
      if (userId === knownUserId) return;
      knownUserId = userId;
      if (session) await completeSignupIfPending(session);
      callback(session ? "SIGNED_IN" : "SIGNED_OUT", session);
    });
    return { data: { subscription: { unsubscribe } } };
  },

  async signInWithPassword({ email, password }) {
    const { error } = await call(() => auth.signIn.email({ email: email.trim(), password }));
    if (error) return { data: null, error };
    notifySessionChanged();
    return { data: {}, error: null };
  },

  // options.data carries invite_code, display_name, consent_version and
  // privacy_version, exactly as RegisterPage passed them to Supabase.
  async signUp({ email, password, options }) {
    const meta = options?.data || {};
    const cleanEmail = email.trim();
    const { data, error } = await call(() =>
      auth.signUp.email({ email: cleanEmail, password, name: meta.display_name || cleanEmail })
    );
    if (error) return { data: null, error };
    writePendingSignup({
      email: cleanEmail.toLowerCase(),
      inviteCode: meta.invite_code || null,
      displayName: meta.display_name || null,
      consentVersion: meta.consent_version || null,
      privacyVersion: meta.privacy_version || null
    });
    // No session yet: the account must confirm its email with a code first.
    return { data: { user: data?.user ?? null, session: null }, error: null };
  },

  async signOut() {
    await call(() => auth.signOut());
    notifySessionChanged();
    return { error: null };
  }
};

export const supabase = client
  ? {
      from: (...args) => client.from(...args),
      rpc: (...args) => client.rpc(...args),
      auth: authLayer
    }
  : null;

// Accepts the six-digit code from the sign-up email. A right code confirms
// the email and signs the person in.
export async function verifySignupCode(email, code) {
  const { error } = await call(() => auth.emailOtp.verifyEmail({ email: email.trim(), otp: code.trim() }));
  if (error) return { error };
  notifySessionChanged();
  return { error: null };
}

// Sends a fresh confirmation code.
export async function resendSignupCode(email) {
  const { error } = await call(() =>
    auth.emailOtp.sendVerificationOtp({ email: email.trim(), type: "email-verification" })
  );
  return { error };
}

// Sends a password reset code. Neon Auth answers the same whether or not
// the address has an account, so this never reveals who is registered.
export async function requestPasswordReset(email) {
  const { error } = await call(() =>
    auth.emailOtp.sendVerificationOtp({ email: email.trim(), type: "forget-password" })
  );
  return { error };
}

// Sets a new password with the emailed reset code. Every existing session
// for the account is signed out.
export async function resetPasswordWithCode(email, code, password) {
  const { error } = await call(() =>
    auth.emailOtp.resetPassword({ email: email.trim(), otp: code.trim(), password })
  );
  return { error };
}

// Deletes the sign-in account itself, after delete_my_account has removed
// the app data. The database cannot delete from Neon's user table.
export async function deleteSignInAccount() {
  const { error } = await call(() => auth.deleteUser({}));
  return { error };
}
