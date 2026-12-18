// Forwards sign-in requests from the app's own domain to Neon Auth.
//
// Why: Safari blocks cookies set by another site, so the sign-in cookie has
// to come from the app's own domain. A plain vercel.json rewrite to Neon was
// tried first and Neon refused it ("Invalid hostname header"), because the
// rewrite passes on the app's hostname. This function makes a clean request
// to Neon instead, the same way Neon's own Next.js helper does.
//
// vercel.json sends /api/auth/<path> here as /api/neon-auth-proxy?path=<path>.

const REQUEST_HEADERS = ['user-agent', 'authorization', 'referer', 'content-type', 'x-neon-client-info'];
const RESPONSE_HEADERS = ['content-type', 'date', 'set-auth-jwt', 'set-auth-token', 'x-neon-ret-request-id'];
const COOKIE_PREFIX = '__Secure-neon-auth';

// Not a secret: this address is public and the browser could call it directly.
const DEFAULT_AUTH_BASE_URL = 'https://ep-wispy-grass-bktu9dxi.neonauth.c-2.ap-southeast-2.aws.neon.tech/neondb/auth';

function authBaseUrl() {
  return (process.env.NEON_AUTH_BASE_URL || DEFAULT_AUTH_BASE_URL).replace(/\/+$/, '');
}

function neonCookies(cookieHeader) {
  if (!cookieHeader) return '';
  return cookieHeader
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.startsWith(COOKIE_PREFIX))
    .join('; ');
}

// Keep the cookie on this domain: drop Domain and Partitioned, force Secure,
// and use SameSite=Lax since every request is now same-site.
function rewriteSetCookie(value) {
  const parts = value.split(';').map((part) => part.trim()).filter(Boolean);
  const [nameValue, ...attributes] = parts;
  const kept = attributes.filter((attr) => {
    const key = attr.split('=')[0].trim().toLowerCase();
    return !['domain', 'partitioned', 'samesite', 'secure'].includes(key);
  });
  return [nameValue, ...kept, 'Secure', 'SameSite=Lax'].join('; ');
}

function originOf(request, url) {
  const origin = request.headers.get('origin');
  if (origin) return origin;
  const referer = request.headers.get('referer');
  if (referer) return referer.split('/').slice(0, 3).join('/');
  return url.origin;
}

async function handle(request) {
  const base = authBaseUrl();
  if (!base) {
    return Response.json({ error: 'Sign-in is not set up on this deployment.', code: 'NOT_CONFIGURED' }, { status: 500 });
  }

  const url = new URL(request.url);
  const path = (url.searchParams.get('path') || '').replace(/^\/+/, '');
  if (!path || path.split('/').some((segment) => segment === '..' || segment === '.')) {
    return Response.json({ error: 'Not found', code: 'NOT_FOUND' }, { status: 404 });
  }
  url.searchParams.delete('path');

  const upstream = new URL(`${base}/${path}`);
  upstream.search = url.searchParams.toString();

  const headers = new Headers();
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set('Origin', originOf(request, url));
  const cookie = neonCookies(request.headers.get('cookie'));
  if (cookie) headers.set('Cookie', cookie);

  const hasBody = !['GET', 'HEAD'].includes(request.method);
  let response;
  try {
    response = await fetch(upstream.toString(), {
      method: request.method,
      headers,
      body: hasBody ? await request.text() : undefined,
      redirect: 'manual',
    });
  } catch {
    return Response.json({ error: 'Could not reach the sign-in service.', code: 'NETWORK_ERROR' }, { status: 502 });
  }

  const out = new Headers();
  for (const name of RESPONSE_HEADERS) {
    const value = response.headers.get(name);
    if (value) out.set(name, value);
  }
  const location = response.headers.get('location');
  if (location) out.set('location', location);
  for (const value of response.headers.getSetCookie?.() || []) {
    out.append('Set-Cookie', rewriteSetCookie(value));
  }
  out.set('Cache-Control', 'no-store');

  return new Response(hasBody || request.method === 'GET' ? await response.arrayBuffer() : null, {
    status: response.status,
    statusText: response.statusText,
    headers: out,
  });
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const PUT = handle;
export const DELETE = handle;
