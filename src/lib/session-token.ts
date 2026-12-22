import { SessionPayload } from './types';

export const SESSION_COOKIE_NAME = 'kps-admin-session';
export const CSRF_COOKIE_NAME = 'kps-csrf-token';
export const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
export const MAX_SESSION_AGE_MS = 12 * 60 * 60 * 1000; // 12 hours absolute cap

function getSessionSecret(): string {
  if (process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16) {
    return process.env.ADMIN_SESSION_SECRET;
  }
  const base = process.env.ADMIN_PASSWORD || process.env.OWNER_PASSWORD || 'kps-clinic-dev-session-secret';
  return `kps-hmac-${base}-2026`;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  const enc = new TextEncoder();
  const bodyBytes = enc.encode(JSON.stringify(payload));
  const bodyB64 = base64UrlEncode(bodyBytes);
  const key = await importHmacKey(getSessionSecret());
  const sigBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(bodyB64));
  const sigB64 = base64UrlEncode(new Uint8Array(sigBuffer));
  return `${bodyB64}.${sigB64}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [bodyB64, sigB64] = parts;

  try {
    const key = await importHmacKey(getSessionSecret());
    const enc = new TextEncoder();
    const sigBytes = base64UrlDecode(sigB64);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer,
      enc.encode(bodyB64)
    );
    if (!valid) return null;

    const payloadJson = new TextDecoder().decode(base64UrlDecode(bodyB64));
    const payload = JSON.parse(payloadJson) as SessionPayload;

    const now = Date.now();
    if (!payload.userId || !payload.role) return null;
    if (now - payload.lastActivity > INACTIVITY_TIMEOUT_MS) return null;
    if (now - payload.issuedAt > MAX_SESSION_AGE_MS) return null;

    return payload;
  } catch {
    return null;
  }
}

export function generateCsrfToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}
