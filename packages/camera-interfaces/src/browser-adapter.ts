import type {
  BrowserCameraEnv,
  CameraAdapter,
  CameraDeviceInfo,
  CameraDevicesListener,
  CameraLifecycleState,
  CameraStartOptions,
  CameraStateEvent,
  CameraStateListener,
  MediaStreamLike,
  MediaTrackLike,
  NegotiatedTrackInfo,
} from './types';

function readDefaultBrowserEnv(): BrowserCameraEnv {
  const g = globalThis as unknown as {
    isSecureContext?: boolean;
    navigator?: { mediaDevices?: BrowserCameraEnv['mediaDevices'] };
  };
  return {
    isSecureContext: Boolean(g.isSecureContext),
    mediaDevices: g.navigator?.mediaDevices ?? null,
  };
}

function getErrorName(err: unknown): string {
  if (err && typeof err === 'object' && 'name' in err && typeof (err as { name: unknown }).name === 'string') {
    return (err as { name: string }).name;
  }
  return 'UnknownError';
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

function buildConstraints(options: CameraStartOptions): Record<string, unknown> {
  const video: Record<string, unknown> = {};
  if (options.deviceId) {
    video.deviceId = { exact: options.deviceId };
  } else if (options.facingMode) {
    video.facingMode = { ideal: options.facingMode };
  }
  if (options.width) video.width = { ideal: options.width };
  if (options.height) video.height = { ideal: options.height };
  if (options.frameRate) video.frameRate = { ideal: options.frameRate };
  return {
    video: Object.keys(video).length > 0 ? video : true,
    audio: false,
  };
}

export class BrowserCameraAdapter implements CameraAdapter {
  public readonly adapterType = 'browser' as const;
  public readonly isSimulatedReplay = false;

  private readonly env: BrowserCameraEnv;
  private state: CameraLifecycleState = 'IDLE';
  private activeStream: MediaStreamLike | null = null;
  private ownedTracks: MediaTrackLike[] = [];
  private trackEndedHandlers = new Map<MediaTrackLike, () => void>();
  private negotiatedTrack: NegotiatedTrackInfo | null = null;
  private lastOptions: CameraStartOptions = {};
  private stateListeners = new Set<CameraStateListener>();
  private devicesListeners = new Set<CameraDevicesListener>();
  private deviceChangeHandler: (() => void) | null = null;
  private disposed = false;

  constructor(env?: BrowserCameraEnv) {
    this.env = env ?? readDefaultBrowserEnv();
    this.attachDeviceChangeListener();
  }

  getState(): CameraLifecycleState {
    return this.state;
  }

  getNegotiatedTrack(): NegotiatedTrackInfo | null {
    return this.negotiatedTrack;
  }

  getActiveStream(): MediaStreamLike | null {
    return this.activeStream;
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

  private transition(
    next: CameraLifecycleState,
    message: string,
    extra: { errorCode?: string; track?: NegotiatedTrackInfo | null } = {}
  ): void {
    const previousState = this.state;
    this.state = next;
    const evt: CameraStateEvent = {
      state: next,
      previousState,
      message,
      errorCode: extra.errorCode,
      track: extra.track !== undefined ? extra.track : this.negotiatedTrack,
      atUtc: new Date().toISOString(),
    };
    for (const listener of this.stateListeners) {
      listener(evt);
    }
  }

  private attachDeviceChangeListener(): void {
    const md = this.env.mediaDevices;
    if (!md || typeof md.addEventListener !== 'function') return;
    this.deviceChangeHandler = () => {
      if (this.disposed) return;
      void this.enumerateDevices()
        .then((devices) => {
          for (const listener of this.devicesListeners) {
            listener(devices);
          }
          // Detect silent unplug if active track's deviceId disappeared
          const activeId = this.negotiatedTrack?.deviceId;
          if (this.state === 'LIVE' && activeId && devices.length > 0 && !devices.some((d) => d.deviceId === activeId)) {
            this.releaseTracks();
            this.negotiatedTrack = null;
            this.transition('DEVICE_LOST', 'Active camera device was disconnected.', {
              errorCode: 'DEVICE_UNPLUGGED',
              track: null,
            });
          }
        })
        .catch(() => {
          // Swallow devicechange enumeration failures to keep lifecycle deterministic
        });
    };
    md.addEventListener('devicechange', this.deviceChangeHandler);
  }

  private detachDeviceChangeListener(): void {
    const md = this.env.mediaDevices;
    if (md && this.deviceChangeHandler && typeof md.removeEventListener === 'function') {
      md.removeEventListener('devicechange', this.deviceChangeHandler);
    }
    this.deviceChangeHandler = null;
  }

  private releaseTracks(): void {
    for (const track of this.ownedTracks) {
      const handler = this.trackEndedHandlers.get(track);
      if (handler && typeof track.removeEventListener === 'function') {
        track.removeEventListener('ended', handler);
      }
      try {
        track.stop();
      } catch {
        // Ignore browser stop errors during teardown
      }
    }
    this.trackEndedHandlers.clear();
    this.ownedTracks = [];
    this.activeStream = null;
  }

  async enumerateDevices(): Promise<CameraDeviceInfo[]> {
    const md = this.env.mediaDevices;
    if (!md || typeof md.enumerateDevices !== 'function') {
      return [];
    }
    const raw = await md.enumerateDevices();
    let idx = 1;
    return raw
      .filter((d) => d.kind === 'videoinput')
      .map((d) => {
        const label = d.label && d.label.trim().length > 0 ? d.label.trim() : `Camera ${idx}`;
        idx += 1;
        return {
          deviceId: d.deviceId,
          label,
          kind: 'videoinput' as const,
          adapterType: 'browser' as const,
          isSimulatedReplay: false,
        };
      });
  }

  async start(options: CameraStartOptions = {}): Promise<NegotiatedTrackInfo> {
    if (this.disposed) {
      const err = new Error('Camera adapter has been disposed.');
      this.transition('ERROR', err.message, { errorCode: 'DISPOSED', track: null });
      throw err;
    }

    // Release any previous active tracks before requesting a new stream
    this.releaseTracks();
    this.negotiatedTrack = null;
    this.lastOptions = { ...options };

    if (!this.env.isSecureContext) {
      const msg = 'Camera access requires a secure context (https:// or http://127.0.0.1 / localhost).';
      this.transition('INSECURE_CONTEXT', msg, { errorCode: 'INSECURE_CONTEXT', track: null });
      throw new Error(msg);
    }

    const md = this.env.mediaDevices;
    if (!md || typeof md.getUserMedia !== 'function') {
      const msg = 'This browser does not expose navigator.mediaDevices.getUserMedia().';
      this.transition('UNSUPPORTED', msg, { errorCode: 'UNSUPPORTED', track: null });
      throw new Error(msg);
    }

    this.transition('REQUESTING_PERMISSION', 'Waiting for explicit browser camera permission...', { track: null });

    let stream: MediaStreamLike;
    let fallbackUsed = false;
    try {
      stream = await md.getUserMedia(buildConstraints(options));
    } catch (err) {
      const name = getErrorName(err);
      if (name === 'OverconstrainedError') {
        // Exactly one fallback retry with safe default constraints
        try {
          fallbackUsed = true;
          stream = await md.getUserMedia({ video: true, audio: false });
        } catch (retryErr) {
          this.handleStartError(retryErr);
          throw retryErr;
        }
      } else {
        this.handleStartError(err);
        throw err;
      }
    }

    const tracks = stream.getTracks();
    const videoTracks = stream.getVideoTracks();
    const primary = videoTracks[0];
    if (!primary) {
      for (const t of tracks) {
        try {
          t.stop();
        } catch {
          // ignore
        }
      }
      const msg = 'MediaStream returned no video tracks.';
      this.transition('ERROR', msg, { errorCode: 'NO_VIDEO_TRACK', track: null });
      throw new Error(msg);
    }

    this.activeStream = stream;
    this.ownedTracks = tracks;

    const onEnded = () => {
      if (this.disposed || this.activeStream !== stream) return;
      this.releaseTracks();
      this.negotiatedTrack = null;
      this.transition('DEVICE_LOST', 'Camera stream ended unexpectedly.', {
        errorCode: 'TRACK_ENDED',
        track: null,
      });
    };
    this.trackEndedHandlers.set(primary, onEnded);
    if (typeof primary.addEventListener === 'function') {
      primary.addEventListener('ended', onEnded);
    }

    const settings = primary.getSettings();
    const negotiated: NegotiatedTrackInfo = {
      deviceId: typeof settings.deviceId === 'string' ? settings.deviceId : (options.deviceId ?? null),
      label: primary.label || 'Connected Camera',
      width: typeof settings.width === 'number' ? settings.width : null,
      height: typeof settings.height === 'number' ? settings.height : null,
      frameRate: typeof settings.frameRate === 'number' ? settings.frameRate : null,
      aspectRatio: typeof settings.aspectRatio === 'number' ? settings.aspectRatio : null,
      isSimulatedReplay: false,
      fallbackUsed,
    };
    this.negotiatedTrack = negotiated;
    this.transition(
      'LIVE',
      fallbackUsed
        ? 'Camera live using default fallback constraints.'
        : 'Live camera stream active.',
      { track: negotiated }
    );
    return negotiated;
  }

  private handleStartError(err: unknown): void {
    const name = getErrorName(err);
    const detail = getErrorMessage(err);
    switch (name) {
      case 'NotAllowedError':
      case 'PermissionDeniedError':
        this.transition('PERMISSION_DENIED', 'Camera permission denied. Allow access in browser site settings and retry.', {
          errorCode: name,
          track: null,
        });
        return;
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        this.transition('DEVICE_LOST', 'No matching camera device was found.', {
          errorCode: name,
          track: null,
        });
        return;
      case 'NotReadableError':
      case 'TrackStartError':
      case 'AbortError':
        this.transition('BUSY', 'Camera is already in use by another app or tab, or could not start.', {
          errorCode: name,
          track: null,
        });
        return;
      default:
        this.transition('ERROR', `Unable to start camera: ${detail}`, {
          errorCode: name,
          track: null,
        });
    }
  }

  async switchDevice(
    deviceId: string,
    options: Omit<CameraStartOptions, 'deviceId'> = {}
  ): Promise<NegotiatedTrackInfo> {
    this.releaseTracks();
    this.negotiatedTrack = null;
    return this.start({ ...this.lastOptions, ...options, deviceId });
  }

  async reconnect(): Promise<NegotiatedTrackInfo> {
    return this.start(this.lastOptions);
  }

  stop(reason = 'USER_STOP'): void {
    this.releaseTracks();
    this.negotiatedTrack = null;
    this.transition('STOPPED', `Camera stopped (${reason}). All tracks released.`, { track: null });
  }

  handleVisibilityChange(hidden: boolean): void {
    if (hidden && this.state === 'LIVE') {
      this.releaseTracks();
      this.negotiatedTrack = null;
      this.transition('STOPPED', 'Camera paused and tracks released because tab became hidden.', {
        errorCode: 'PAGE_HIDDEN',
        track: null,
      });
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.releaseTracks();
    this.negotiatedTrack = null;
    this.detachDeviceChangeListener();
    this.stateListeners.clear();
    this.devicesListeners.clear();
  }
}
