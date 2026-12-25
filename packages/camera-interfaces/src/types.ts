import type { CameraAdapterType, CameraSessionState } from '@uvi/contracts';

export type CameraLifecycleState =
  | 'IDLE'
  | 'REQUESTING_PERMISSION'
  | 'LIVE'
  | 'REPLAY_ACTIVE'
  | 'STOPPED'
  | 'PERMISSION_DENIED'
  | 'DEVICE_LOST'
  | 'BUSY'
  | 'UNSUPPORTED'
  | 'INSECURE_CONTEXT'
  | 'ERROR';

export function toContractSessionState(state: CameraLifecycleState): CameraSessionState {
  switch (state) {
    case 'IDLE':
    case 'REQUESTING_PERMISSION':
    case 'LIVE':
    case 'STOPPED':
    case 'PERMISSION_DENIED':
    case 'DEVICE_LOST':
    case 'ERROR':
      return state;
    case 'REPLAY_ACTIVE':
      // Replay clips are strictly simulated and must never be persisted as LIVE
      return 'IDLE';
    case 'BUSY':
    case 'UNSUPPORTED':
    case 'INSECURE_CONTEXT':
      return 'ERROR';
  }
}

export interface CameraDeviceInfo {
  deviceId: string;
  label: string;
  kind: 'videoinput';
  adapterType: CameraAdapterType;
  isSimulatedReplay: boolean;
}

export interface CameraStartOptions {
  deviceId?: string;
  width?: number;
  height?: number;
  frameRate?: number;
  facingMode?: 'user' | 'environment';
}

export interface NegotiatedTrackInfo {
  deviceId: string | null;
  label: string;
  width: number | null;
  height: number | null;
  frameRate: number | null;
  aspectRatio: number | null;
  isSimulatedReplay: boolean;
  fallbackUsed: boolean;
}

export interface CameraStateEvent {
  state: CameraLifecycleState;
  previousState: CameraLifecycleState;
  message: string;
  errorCode?: string;
  track?: NegotiatedTrackInfo | null;
  atUtc: string;
}

export type CameraStateListener = (event: CameraStateEvent) => void;
export type CameraDevicesListener = (devices: CameraDeviceInfo[]) => void;

export interface CameraAdapter {
  readonly adapterType: CameraAdapterType;
  readonly isSimulatedReplay: boolean;
  getState(): CameraLifecycleState;
  getNegotiatedTrack(): NegotiatedTrackInfo | null;
  getActiveStream(): MediaStreamLike | null;
  enumerateDevices(): Promise<CameraDeviceInfo[]>;
  start(options?: CameraStartOptions): Promise<NegotiatedTrackInfo>;
  switchDevice(deviceId: string, options?: Omit<CameraStartOptions, 'deviceId'>): Promise<NegotiatedTrackInfo>;
  reconnect(): Promise<NegotiatedTrackInfo>;
  stop(reason?: string): void;
  handleVisibilityChange(hidden: boolean): void;
  onStateChange(listener: CameraStateListener): () => void;
  onDevicesChange(listener: CameraDevicesListener): () => void;
  dispose(): void;
}

/** Minimal injectable MediaTrack surface for browser & unit tests without DOM globals. */
export interface MediaTrackSettingsLike {
  deviceId?: string;
  width?: number;
  height?: number;
  frameRate?: number;
  aspectRatio?: number;
}

export interface MediaTrackLike {
  readonly id: string;
  readonly kind: string;
  readonly label: string;
  readonly readyState: 'live' | 'ended';
  stop(): void;
  getSettings(): MediaTrackSettingsLike;
  addEventListener?(type: 'ended', listener: () => void): void;
  removeEventListener?(type: 'ended', listener: () => void): void;
}

export interface MediaStreamLike {
  getTracks(): MediaTrackLike[];
  getVideoTracks(): MediaTrackLike[];
}

export interface MediaDeviceInfoLike {
  deviceId: string;
  kind: string;
  label: string;
}

export interface MediaDevicesLike {
  getUserMedia?(constraints: Record<string, unknown>): Promise<MediaStreamLike>;
  enumerateDevices?(): Promise<MediaDeviceInfoLike[]>;
  addEventListener?(type: 'devicechange', listener: () => void): void;
  removeEventListener?(type: 'devicechange', listener: () => void): void;
}

export interface BrowserCameraEnv {
  isSecureContext: boolean;
  mediaDevices: MediaDevicesLike | null | undefined;
}
