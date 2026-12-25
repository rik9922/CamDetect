export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogRecord {
  ts: string;
  level: LogLevel;
  component: string;
  correlationId?: string;
  msg: string;
  meta?: Record<string, unknown>;
}

const REDACTED_KEY_RE = /(token|authorization|password|secret|credential|rtspurl|framebytes|imagebase64|rawframe|videoblob|pixelbuffer|dataurl)/i;

export function redactValue(value: unknown, key?: string): unknown {
  if (key && REDACTED_KEY_RE.test(key)) return '[REDACTED]';
  if (typeof value === 'string') {
    if (value.startsWith('data:image/') || value.startsWith('data:video/')) {
      return '[REDACTED_MEDIA_DATA_URL]';
    }
    return value.replace(/(rtsps?:\/\/)[^/?#\s]+@/gi, '$1[REDACTED]@');
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = redactValue(v, k);
    }
    return out;
  }
  return value;
}

export interface Logger {
  debug(msg: string, meta?: Record<string, unknown>, correlationId?: string): LogRecord;
  info(msg: string, meta?: Record<string, unknown>, correlationId?: string): LogRecord;
  warn(msg: string, meta?: Record<string, unknown>, correlationId?: string): LogRecord;
  error(msg: string, meta?: Record<string, unknown>, correlationId?: string): LogRecord;
}

export function createLogger(
  component: string,
  sink: (line: string) => void = (line) => process.stdout.write(line + '\n')
): Logger {
  const emit = (level: LogLevel, msg: string, meta?: Record<string, unknown>, correlationId?: string): LogRecord => {
    const record: LogRecord = {
      ts: new Date().toISOString(),
      level,
      component,
      msg,
      ...(correlationId ? { correlationId } : {}),
      ...(meta ? { meta: redactValue(meta) as Record<string, unknown> } : {}),
    };
    sink(JSON.stringify(record));
    return record;
  };

  return {
    debug: (msg, meta, cid) => emit('debug', msg, meta, cid),
    info: (msg, meta, cid) => emit('info', msg, meta, cid),
    warn: (msg, meta, cid) => emit('warn', msg, meta, cid),
    error: (msg, meta, cid) => emit('error', msg, meta, cid),
  };
}

export interface RuntimeConfig {
  host: '127.0.0.1' | 'localhost';
  port: number;
  allowedOrigins: string[];
  allowRemoteBind: false;
}

const ALLOWED_LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost']);

export function loadRuntimeConfig(env: Record<string, string | undefined> = process.env): RuntimeConfig {
  const rawHost = (env.UVI_RUNTIME_HOST ?? '127.0.0.1').trim();
  if (!ALLOWED_LOOPBACK_HOSTS.has(rawHost)) {
    throw new Error(
      `Invalid UVI_RUNTIME_HOST "${rawHost}". Local-first policy requires loopback binding ("127.0.0.1" or "localhost").`
    );
  }

  const rawPort = env.UVI_RUNTIME_PORT ?? '4310';
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error(`Invalid UVI_RUNTIME_PORT "${rawPort}". Expected integer between 1024 and 65535.`);
  }

  const rawOrigins = env.UVI_ALLOWED_ORIGINS ?? 'http://127.0.0.1:4174,http://localhost:4174';
  const allowedOrigins = rawOrigins
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  for (const origin of allowedOrigins) {
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`Invalid origin "${origin}" in UVI_ALLOWED_ORIGINS.`);
    }
    if (!ALLOWED_LOOPBACK_HOSTS.has(parsed.hostname)) {
      throw new Error(`Disallowed non-loopback origin "${origin}" in UVI_ALLOWED_ORIGINS.`);
    }
  }

  return {
    host: rawHost as '127.0.0.1' | 'localhost',
    port,
    allowedOrigins,
    allowRemoteBind: false,
  };
}

export function isOriginAllowed(originHeader: string | null, allowedOrigins: readonly string[]): boolean {
  if (!originHeader) return true; // curl / same-origin non-CORS request
  return allowedOrigins.includes(originHeader);
}
