import type {
  CameraAdapter,
  CameraDeviceInfo,
  CameraDevicesListener,
  CameraLifecycleState,
  CameraStartOptions,
  CameraStateEvent,
  CameraStateListener,
  MediaStreamLike,
  NegotiatedTrackInfo,
} from './types';

export interface SanitizedRtspEndpointOk {
  ok: true;
  protocol: 'rtsp:' | 'rtsps:';
  host: string;
  port: number;
  hasCredentials: boolean;
  redactedEndpoint: string;
}

export interface SanitizedRtspEndpointErr {
  ok: false;
  error: string;
}

export type SanitizedRtspEndpoint = SanitizedRtspEndpointOk | SanitizedRtspEndpointErr;

/**
 * Validates an RTSP/RTSPS endpoint and strips embedded credentials before any
 * storage, logging, or API response (CAM-005 / OPS-001 / SEC-002).
 */
export function sanitizeRtspEndpoint(rawUrl: string): SanitizedRtspEndpoint {
  const trimmed = String(rawUrl ?? '').trim();
  if (!trimmed || trimmed.length > 512) {
    return { ok: false, error: 'RTSP endpoint must be a non-empty URL (<= 512 chars).' };
  }
  if (/[\r\n\0\t ]/.test(trimmed)) {
    return { ok: false, error: 'RTSP endpoint must not contain whitespace or control characters.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'RTSP endpoint is not a valid URL.' };
  }

  if (parsed.protocol !== 'rtsp:' && parsed.protocol !== 'rtsps:') {
    return { ok: false, error: `Unsupported protocol "${parsed.protocol}"; expected rtsp:// or rtsps://.` };
  }
  if (!parsed.hostname) {
    return { ok: false, error: 'RTSP endpoint must include a hostname or IP address.' };
  }

  const defaultPort = parsed.protocol === 'rtsps:' ? 322 : 554;
  const port = parsed.port ? Number(parsed.port) : defaultPort;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return { ok: false, error: 'RTSP port must be between 1 and 65535.' };
  }

  const hasCredentials = parsed.username.length > 0 || parsed.password.length > 0;
  const portPart = parsed.port ? `:${port}` : '';
  const pathPart = `${parsed.pathname || ''}${parsed.search || ''}`;
  const redactedEndpoint = `${parsed.protocol}//${hasCredentials ? '[REDACTED]@' : ''}${parsed.hostname}${portPart}${pathPart}`;

  return {
    ok: true,
    protocol: parsed.protocol,
    host: parsed.hostname,
    port,
    hasCredentials,
    redactedEndpoint,
  };
}

export interface RtspCameraAdapterOptions {
  id: string;
  label: string;
  endpoint: string;
  enabled?: boolean;
  licenseAcknowledged?: boolean;
}

/**
 * Phase-gated RTSP camera adapter (CAM-005).
 * Disabled by default; never stores plaintext credentials and never fabricates a LIVE stream.
 */
export class RtspCameraAdapter implements CameraAdapter {
  public readonly adapterType = 'rtsp' as const;
  public readonly isSimulatedReplay = false;

  public readonly id: string;
  public readonly label: string;
  public readonly enabled: boolean;
  public readonly licenseAcknowledged: boolean;
  public readonly redactedEndpoint: string;

  private state: CameraLifecycleState = 'IDLE';
  private stateListeners = new Set<CameraStateListener>();
  private devicesListeners = new Set<CameraDevicesListener>();

  constructor(opts: RtspCameraAdapterOptions) {
    const sanitized = sanitizeRtspEndpoint(opts.endpoint);
    if (!sanitized.ok) {
      throw new Error(sanitized.error);
    }
    this.id = opts.id;
    this.label = opts.label;
    this.enabled = opts.enabled === true;
    this.licenseAcknowledged = opts.licenseAcknowledged === true;
    this.redactedEndpoint = sanitized.redactedEndpoint;
  }

  getState(): CameraLifecycleState {
    return this.state;
  }

  getNegotiatedTrack(): NegotiatedTrackInfo | null {
    return null;
  }

  getActiveStream(): MediaStreamLike | null {
    return null;
  }

  private transition(next: CameraLifecycleState, message: string, errorCode?: string): void {
    const previousState = this.state;
    this.state = next;
    const evt: CameraStateEvent = {
      state: next,
      previousState,
      message,
      ...(errorCode ? { errorCode } : {}),
      track: null,
      atUtc: new Date().toISOString(),
    };
    for (const listener of this.stateListeners) {
      listener(evt);
    }
  }

  async enumerateDevices(): Promise<CameraDeviceInfo[]> {
    if (!this.enabled) return [];
    return [
      {
        deviceId: this.id,
        label: `${this.label} (${this.redactedEndpoint})`,
        kind: 'videoinput',
        adapterType: 'rtsp',
        isSimulatedReplay: false,
      },
    ];
  }

  async start(_options?: CameraStartOptions): Promise<NegotiatedTrackInfo> {
    if (!this.enabled) {
      this.transition(
        'ERROR',
        'RTSP adapter is phase-gated and disabled by default (enable explicitly after codec/licence review).',
        'RTSP_PHASE_GATED'
      );
      throw new Error('RTSP_PHASE_GATED: RTSP adapter is disabled by default.');
    }
    if (!this.licenseAcknowledged) {
      this.transition(
        'ERROR',
        'RTSP source requires explicit codec/licence acknowledgement before connecting.',
        'RTSP_LICENSE_REQUIRED'
      );
      throw new Error('RTSP_LICENSE_REQUIRED: explicit licence acknowledgement required.');
    }
    this.transition(
      'ERROR',
      'Live RTSP ingest worker is not attached in this build; source remains offline (never faked LIVE).',
      'RTSP_DECODE_UNAVAILABLE'
    );
    throw new Error('RTSP_DECODE_UNAVAILABLE: live RTSP decoder worker is not connected.');
  }

  async switchDevice(_deviceId: string, options?: Omit<CameraStartOptions, 'deviceId'>): Promise<NegotiatedTrackInfo> {
    return this.start(options);
  }

  async reconnect(): Promise<NegotiatedTrackInfo> {
    return this.start();
  }

  stop(reason = 'USER_STOP'): void {
    this.transition('STOPPED', `RTSP source stopped (${reason}).`);
  }

  handleVisibilityChange(hidden: boolean): void {
    if (hidden && this.state === 'LIVE') {
      this.stop('PAGE_HIDDEN');
    }
  }

  onStateChange(listener: CameraStateListener): () => void {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  onDevicesChange(listener: CameraDevicesListener): () => void {
    this.devicesListeners.add(listener);
    return () => {
      this.devicesListeners.delete(listener);
    };
  }

  dispose(): void {
    this.stateListeners.clear();
    this.devicesListeners.clear();
  }
}
