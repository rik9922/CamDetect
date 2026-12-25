import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { validateModelManifest, type ModelLifecycleState, type ModelManifest } from '@uvi/contracts';

const DEFAULT_MANIFEST_DIR = resolve(import.meta.dir, '../../../models/manifests');

export interface ManagedModel extends ModelManifest {
  localPath: string | null;
  verifiedAtUtc: string | null;
  lastError: string | null;
}

export class ModelRegistry {
  private models = new Map<string, ManagedModel>();

  constructor(private readonly manifestDir = DEFAULT_MANIFEST_DIR) {
    this.loadManifests();
  }

  loadManifests(): { loaded: number; rejected: string[] } {
    const rejected: string[] = [];
    if (!existsSync(this.manifestDir)) {
      return { loaded: 0, rejected };
    }
    let loaded = 0;
    for (const file of readdirSync(this.manifestDir)) {
      if (!file.endsWith('.manifest.json')) continue;
      const full = join(this.manifestDir, file);
      try {
        const parsed = JSON.parse(readFileSync(full, 'utf8')) as ModelManifest;
        const v = validateModelManifest(parsed);
        if (!v.ok) {
          rejected.push(`${file}: ${v.errors.join('; ')}`);
          continue;
        }
        this.models.set(parsed.id, {
          ...parsed,
          localPath: null,
          verifiedAtUtc: null,
          lastError: null,
        });
        loaded++;
      } catch (err) {
        rejected.push(`${file}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    return { loaded, rejected };
  }

  list(): ManagedModel[] {
    return Array.from(this.models.values());
  }

  get(id: string): ManagedModel | undefined {
    return this.models.get(id);
  }

  register(manifest: ModelManifest): void {
    const v = validateModelManifest(manifest);
    if (!v.ok) {
      throw new Error(`Invalid model manifest: ${v.errors.join('; ')}`);
    }
    this.models.set(manifest.id, {
      ...manifest,
      localPath: null,
      verifiedAtUtc: null,
      lastError: null,
    });
  }

  requestDownload(modelId: string, opts: { userConfirmedLicenseAndSize: boolean }): ManagedModel {
    const m = this.models.get(modelId);
    if (!m) throw new Error(`Unknown model "${modelId}"`);
    if (!opts.userConfirmedLicenseAndSize) {
      throw new Error('Explicit user confirmation of model licence, source, and size is required before download.');
    }
    if (m.approvalStatus !== 'APPROVED') {
      throw new Error(`Model "${modelId}" is ${m.approvalStatus} and cannot be downloaded until APPROVED.`);
    }
    m.lifecycleState = 'DOWNLOADING';
    m.lastError = null;
    return m;
  }

  verifyLocalAsset(modelId: string, filePath: string): ManagedModel {
    const m = this.models.get(modelId);
    if (!m) throw new Error(`Unknown model "${modelId}"`);
    if (!existsSync(filePath)) {
      m.lifecycleState = 'FAILED';
      m.lastError = `Asset file not found: ${filePath}`;
      return m;
    }
    m.lifecycleState = 'VERIFYING';
    const digest = createHash('sha256').update(readFileSync(filePath)).digest('hex');
    if (digest.toLowerCase() !== m.expectedSha256.toLowerCase()) {
      m.lifecycleState = 'FAILED';
      m.localPath = null;
      m.lastError = `SHA-256 mismatch: expected ${m.expectedSha256}, got ${digest}`;
      return m;
    }
    m.localPath = filePath;
    m.verifiedAtUtc = new Date().toISOString();
    m.lifecycleState = 'INSTALLED';
    m.lastError = null;
    return m;
  }

  markReady(modelId: string): ManagedModel {
    const m = this.models.get(modelId);
    if (!m) throw new Error(`Unknown model "${modelId}"`);
    if (m.approvalStatus !== 'APPROVED') {
      throw new Error(`Refusing to load unapproved model "${modelId}" (${m.approvalStatus}).`);
    }
    if (m.lifecycleState !== 'INSTALLED' && m.lifecycleState !== 'LOADING') {
      throw new Error(`Model "${modelId}" must be INSTALLED and SHA-256 verified before loading (current: ${m.lifecycleState}).`);
    }
    m.lifecycleState = 'READY';
    return m;
  }

  setEnabled(modelId: string, enabled: boolean): ManagedModel {
    const m = this.models.get(modelId);
    if (!m) throw new Error(`Unknown model "${modelId}"`);
    if (!enabled) {
      m.lifecycleState = 'DISABLED';
    } else if (m.lifecycleState === 'DISABLED') {
      m.lifecycleState = (m.verifiedAtUtc ? 'INSTALLED' : 'AVAILABLE') as ModelLifecycleState;
    }
    return m;
  }
}
