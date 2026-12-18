import crypto from 'node:crypto';

// Receives Neon Auth's send.otp webhook and emails the six-digit code
// through Resend, from the shared henex sender address. Without this,
// Neon would send the code itself from its own shared address with
// Neon branding.
//
// Neon signs every call with an Ed25519 key published at the auth
// server's JWKS address. The signature is checked before anything is
// sent, so nobody else can use this endpoint to send mail.
//
// Environment variables (set in Vercel, never in the repository):
//   RESEND_API_KEY      Resend API key
//   NEON_AUTH_BASE_URL  optional, defaults to Studier's Neon Auth address below
//   EMAIL_FROM          optional, defaults to "Studier <no-reply@mail.henex.uk>"

const DEFAULT_FROM = 'Studier <no-reply@mail.henex.uk>';
const MAX_AGE_MS = 5 * 60 * 1000;
// Not a secret: the same public address the sign-in proxy uses.
const DEFAULT_AUTH_BASE_URL = 'https://ep-wispy-grass-bktu9dxi.neonauth.c-2.ap-southeast-2.aws.neon.tech/neondb/auth';

function authBaseUrl() {
  return (process.env.NEON_AUTH_BASE_URL || DEFAULT_AUTH_BASE_URL).replace(/\/+$/, '');
}

let cachedJwks = null;

async function getJwks(forceRefresh) {
  if (cachedJwks && !forceRefresh) return cachedJwks;
  const response = await fetch(`${authBaseUrl()}/.well-known/jwks.json`);
  if (!response.ok) throw new Error(`JWKS fetch failed: ${response.status}`);
  cachedJwks = await response.json();
  return cachedJwks;
}

async function verify(rawBody, headers) {
  const signature = headers.get('neon-better-auth-signature') ?? headers.get('x-neon-signature');
  const kid = headers.get('neon-better-auth-signature-kid') ?? headers.get('x-neon-signature-kid');
  const timestamp = headers.get('neon-better-auth-timestamp') ?? headers.get('x-neon-timestamp');
  if (!signature || !kid || !timestamp) return false;

  const age = Date.now() - Number.parseInt(timestamp, 10);
  if (!Number.isFinite(age) || age > MAX_AGE_MS || age < -MAX_AGE_MS) return false;

  let jwks = await getJwks(false);
  let jwk = jwks.keys?.find((key) => key.kid === kid);
  if (!jwk) {
    jwks = await getJwks(true);
    jwk = jwks.keys?.find((key) => key.kid === kid);
  }
  if (!jwk) return false;

  const [headerB64, emptyPayload, signatureB64] = signature.split('.');
  if (emptyPayload !== '' || !headerB64 || !signatureB64) return false;

  const payloadB64 = Buffer.from(rawBody, 'utf8').toString('base64url');
  const signedPayloadB64 = Buffer.from(`${timestamp}.${payloadB64}`, 'utf8').toString('base64url');
  const signingInput = `${headerB64}.${signedPayloadB64}`;

  const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  return crypto.verify(null, Buffer.from(signingInput), publicKey, Buffer.from(signatureB64, 'base64url'));
}

const SUBJECTS = {
  'email-verification': 'Your Studier sign-up code',
  'forget-password': 'Your Studier password reset code',
  'sign-in': 'Your Studier sign-in code',
};

const INTROS = {
  'email-verification': 'Enter this code in Studier to finish creating your account.',
  'forget-password': 'Enter this code in Studier to choose a new password.',
  'sign-in': 'Enter this code in Studier to sign in.',
};

function buildEmail(otpType, code) {
  const intro = INTROS[otpType] ?? 'Enter this code in Studier.';
  const text = `${intro}\n\n${code}\n\nThe code expires in a few minutes. If you did not ask for it, you can ignore this email.`;
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.5;color:#222">
<p>${intro}</p>
<p style="font-size:28px;font-weight:600;letter-spacing:4px">${code}</p>
<p style="color:#666;font-size:14px">The code expires in a few minutes. If you did not ask for it, you can ignore this email.</p>
</div>`;
  return { subject: SUBJECTS[otpType] ?? 'Your Studier code', text, html };
}

// Shows only whether each setting is present, never its value, so a
// missing setting can be spotted from outside.
export async function GET() {
  const from = process.env.EMAIL_FROM || DEFAULT_FROM;
  return Response.json({
    resendKeySet: Boolean(process.env.RESEND_API_KEY),
    neonAuthBaseUrlSet: Boolean(process.env.NEON_AUTH_BASE_URL),
    usingDefaultAuthBaseUrl: !process.env.NEON_AUTH_BASE_URL,
    fromDomain: (from.match(/@([^>\s]+)/) || [])[1] || null,
  });
}

export async function POST(request) {
  if (!process.env.RESEND_API_KEY) {
    console.error('[neon-auth-email] not configured', {
      resendKeySet: false,
    });
    return Response.json({ error: 'Not configured' }, { status: 500 });
  }

  const rawBody = await request.text();

  let valid = false;
  try {
    valid = await verify(rawBody, request.headers);
  } catch (error) {
    console.error('[neon-auth-email] signature check error', error?.message);
    valid = false;
  }
  if (!valid) {
    console.error('[neon-auth-email] invalid signature');
    return Response.json({ error: 'Invalid signature' }, { status: 401 });
  }

  const payload = JSON.parse(rawBody);
  if (payload.event_type !== 'send.otp') return Response.json({ ignored: true });

  const to = payload.user?.email;
  const code = payload.event_data?.otp_code;
  if (!to || !/^\d{4,10}$/.test(String(code ?? ''))) {
    return Response.json({ error: 'Missing email or code' }, { status: 400 });
  }

  const { subject, text, html } = buildEmail(payload.event_data.otp_type, String(code));

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || DEFAULT_FROM,
      to: [to],
      subject,
      text,
      html,
    }),
  });

  // A failure returns 500 so Neon retries the delivery. Resend's own
  // error message (for example an unverified sending domain) is logged;
  // it never contains the key or the code.
  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.json();
      detail = body?.message || body?.name || '';
    } catch {
      // no readable body
    }
    console.error('[neon-auth-email] Resend refused', response.status, detail);
    return Response.json({ error: 'Email send failed' }, { status: 500 });
  }
  console.log('[neon-auth-email] sent', payload.event_data.otp_type);
  return Response.json({ sent: true });
}
