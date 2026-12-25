import { randomBytes, timingSafeEqual } from 'node:crypto';

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

export function isHostLoopback(hostHeader: string | null): boolean {
  if (!hostHeader) return false;
  const trimmed = hostHeader.trim().toLowerCase();
  if (trimmed.startsWith('[')) {
    const end = trimmed.indexOf(']');
    if (end === -1) return false;
    return LOOPBACK_HOSTS.has(trimmed.slice(0, end + 1));
  }
  const hostOnly = trimmed.split(':')[0] ?? '';
  return LOOPBACK_HOSTS.has(hostOnly);
}

export function generatePairingToken(): string {
  return randomBytes(24).toString('base64url');
}

export function isValidToken(provided: string | null, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export class RateLimiter {
  private hits = new Map<string, number[]>();

  constructor(
    private readonly maxRequests = 120,
    private readonly windowMs = 60_000
  ) {}

  check(key: string, now = Date.now()): { allowed: boolean; remaining: number; retryAfterMs: number } {
    const cutoff = now - this.windowMs;
    const prev = (this.hits.get(key) ?? []).filter((t) => t > cutoff);
    if (prev.length >= this.maxRequests) {
      const oldest = prev[0] ?? now;
      this.hits.set(key, prev);
      return { allowed: false, remaining: 0, retryAfterMs: Math.max(1, this.windowMs - (now - oldest)) };
    }
    prev.push(now);
    this.hits.set(key, prev);
    return { allowed: true, remaining: this.maxRequests - prev.length, retryAfterMs: 0 };
  }
}

export async function readJsonBodyBounded(
  req: Request,
  maxBytes = 65_536
): Promise<{ ok: true; data: unknown } | { ok: false; status: 400 | 413; error: string }> {
  const lenHeader = req.headers.get('content-length');
  if (lenHeader !== null && Number(lenHeader) > maxBytes) {
    return { ok: false, status: 413, error: `Request body exceeds ${maxBytes} bytes limit.` };
  }
  const text = await req.text();
  if (Buffer.byteLength(text, 'utf8') > maxBytes) {
    return { ok: false, status: 413, error: `Request body exceeds ${maxBytes} bytes limit.` };
  }
  if (text.trim().length === 0) {
    return { ok: true, data: {} };
  }
  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, error: 'Malformed JSON request body.' };
  }
}
