import type {
  CameraAdapterType,
  CameraSessionState,
  MultiCameraSlotStatus,
  MultiCameraStatusSnapshot,
} from '@uvi/contracts';

export const DEFAULT_MAX_CONCURRENT_CAMERAS = 4;

export interface MultiCameraCoordinatorOptions {
  multiCameraEnabled?: boolean;
  rtspEnabled?: boolean;
  maxConcurrentCameras?: number;
}

/**
 * Coordinates camera sessions with strict per-source isolation (CAM-006).
 * Cross-camera identity re-identification is permanently forbidden.
 */
export class MultiCameraCoordinator {
  public readonly multiCameraEnabled: boolean;
  public readonly rtspEnabled: boolean;
  public readonly maxConcurrentCameras: number;
  private readonly slotsBySession = new Map<string, MultiCameraSlotStatus>();

  constructor(opts: MultiCameraCoordinatorOptions = {}) {
    this.multiCameraEnabled = opts.multiCameraEnabled === true;
    this.rtspEnabled = opts.rtspEnabled === true;
    const rawMax = opts.maxConcurrentCameras ?? DEFAULT_MAX_CONCURRENT_CAMERAS;
    this.maxConcurrentCameras = Math.max(1, Math.min(8, Math.floor(rawMax)));
  }

  private getActiveSlots(): MultiCameraSlotStatus[] {
    return [...this.slotsBySession.values()].filter(
      (s) => s.state === 'LIVE' || s.state === 'REQUESTING_PERMISSION' || s.state === 'OVERLOADED'
    );
  }

  canActivate(sourceId: string): { ok: true } | { ok: false; code: 'MULTI_CAM_GATED' | 'LIMIT_REACHED'; error: string } {
    const active = this.getActiveSlots();
    const otherActiveSources = new Set(active.filter((s) => s.sourceId !== sourceId).map((s) => s.sourceId));

    if (!this.multiCameraEnabled && otherActiveSources.size >= 1) {
      return {
        ok: false,
        code: 'MULTI_CAM_GATED',
        error:
          'Multi-camera concurrent capture is phase-gated (default single active camera). Set UVI_ENABLE_MULTI_CAMERA=1 after hardware testing.',
      };
    }

    if (otherActiveSources.size >= this.maxConcurrentCameras) {
      return {
        ok: false,
        code: 'LIMIT_REACHED',
        error: `Maximum concurrent camera limit (${this.maxConcurrentCameras}) reached.`,
      };
    }

    return { ok: true };
  }

  registerSession(input: {
    sessionId: string;
    sourceId: string;
    adapterType: CameraAdapterType;
    state: CameraSessionState;
    isSimulatedReplay?: boolean;
    startedAtUtc?: string;
  }): MultiCameraSlotStatus {
    if (input.state === 'LIVE' || input.state === 'REQUESTING_PERMISSION' || input.state === 'OVERLOADED') {
      const check = this.canActivate(input.sourceId);
      if (!check.ok) {
        throw new Error(`${check.code}: ${check.error}`);
      }
    }
    const slot: MultiCameraSlotStatus = {
      sourceId: input.sourceId,
      sessionId: input.sessionId,
      adapterType: input.adapterType,
      state: input.state,
      isSimulatedReplay: input.isSimulatedReplay ?? input.adapterType === 'replay',
      crossCameraLinkingAllowed: false,
      startedAtUtc: input.startedAtUtc ?? new Date().toISOString(),
    };
    this.slotsBySession.set(input.sessionId, slot);
    return { ...slot };
  }

  updateSessionState(sessionId: string, state: CameraSessionState): MultiCameraSlotStatus | null {
    const slot = this.slotsBySession.get(sessionId);
    if (!slot) return null;
    if (state === 'STOPPED' || state === 'ERROR' || state === 'PERMISSION_DENIED') {
      this.slotsBySession.delete(sessionId);
      return { ...slot, state };
    }
    if (state === 'LIVE' || state === 'REQUESTING_PERMISSION' || state === 'OVERLOADED') {
      const check = this.canActivate(slot.sourceId);
      if (!check.ok) {
        throw new Error(`${check.code}: ${check.error}`);
      }
    }
    slot.state = state;
    return { ...slot };
  }

  syncSessionState(input: {
    sessionId: string;
    sourceId: string;
    adapterType: CameraAdapterType;
    state: CameraSessionState;
    isSimulatedReplay?: boolean;
    startedAtUtc?: string;
  }): MultiCameraSlotStatus | null {
    if (input.state === 'STOPPED' || input.state === 'ERROR' || input.state === 'PERMISSION_DENIED') {
      const existing = this.slotsBySession.get(input.sessionId);
      this.slotsBySession.delete(input.sessionId);
      return existing ? { ...existing, state: input.state } : null;
    }
    if (this.slotsBySession.has(input.sessionId)) {
      return this.updateSessionState(input.sessionId, input.state);
    }
    return this.registerSession(input);
  }

  stopSource(sourceId: string): number {
    let removed = 0;
    for (const [sessId, slot] of [...this.slotsBySession.entries()]) {
      if (slot.sourceId === sourceId) {
        this.slotsBySession.delete(sessId);
        removed += 1;
      }
    }
    return removed;
  }

  stopAll(): number {
    const count = this.getActiveSlots().length;
    this.slotsBySession.clear();
    return count;
  }

  getSnapshot(): MultiCameraStatusSnapshot {
    const slots = [...this.slotsBySession.values()].map((s) => ({ ...s }));
    const activeCount = this.getActiveSlots().length;
    return {
      multiCameraEnabled: this.multiCameraEnabled,
      rtspEnabled: this.rtspEnabled,
      maxConcurrentCameras: this.maxConcurrentCameras,
      crossCameraReIdEnabled: false,
      activeCount,
      slots,
      note: this.multiCameraEnabled
        ? 'Multi-camera sessions are strictly isolated per source; cross-camera identity re-identification is permanently disabled.'
        : 'Multi-camera concurrent mode is phase-gated (single active source by default); cross-camera identity re-identification is permanently disabled.',
    };
  }
}
