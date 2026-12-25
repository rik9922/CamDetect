import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ModelRegistry } from './model-registry';

describe('ModelRegistry (SHA-256 & licence gate)', () => {
  test('loads sample candidate manifest and blocks unapproved download/load', () => {
    const reg = new ModelRegistry();
    const list = reg.list();
    expect(list.length).toBeGreaterThanOrEqual(1);
    const cand = reg.get('mediapipe-hand-landmarker-candidate');
    expect(cand?.approvalStatus).toBe('UNDER_EVALUATION');
    expect(() => reg.requestDownload('mediapipe-hand-landmarker-candidate', { userConfirmedLicenseAndSize: false })).toThrow(/confirmation/);
    expect(() => reg.requestDownload('mediapipe-hand-landmarker-candidate', { userConfirmedLicenseAndSize: true })).toThrow(/UNDER_EVALUATION/);
    expect(() => reg.markReady('mediapipe-hand-landmarker-candidate')).toThrow(/unapproved/);
  });

  test('verifies SHA-256 strictly: matching hash -> INSTALLED -> READY, mismatch -> FAILED', () => {
    const dir = mkdtempSync(join(tmpdir(), 'uvi-model-'));
    try {
      const payload = Buffer.from('synthetic-verified-model-bytes');
      const goodHash = createHash('sha256').update(payload).digest('hex');
      const filePath = join(dir, 'model.bin');
      writeFileSync(filePath, payload);

      const reg = new ModelRegistry(dir);
      reg.register({
        id: 'test-approved-model',
        name: 'Test Approved Model',
        version: '1.0.0',
        task: 'test',
        publisher: 'local-test',
        sourceUrl: 'https://example.invalid/model.bin',
        expectedSha256: goodHash,
        sizeBytes: payload.length,
        runtime: 'onnxruntime',
        codeLicense: 'MIT',
        weightLicense: 'Apache-2.0',
        approvalStatus: 'APPROVED',
        lifecycleState: 'AVAILABLE',
      });

      // Match passes -> INSTALLED -> READY
      expect(reg.verifyLocalAsset('test-approved-model', filePath).lifecycleState).toBe('INSTALLED');
      expect(reg.markReady('test-approved-model').lifecycleState).toBe('READY');

      // Enable / Disable toggle
      expect(reg.setEnabled('test-approved-model', false).lifecycleState).toBe('DISABLED');
      expect(reg.setEnabled('test-approved-model', true).lifecycleState).toBe('INSTALLED');

      // Mismatch fails
      writeFileSync(filePath, Buffer.from('tampered-bytes'));
      const failed = reg.verifyLocalAsset('test-approved-model', filePath);
      expect(failed.lifecycleState).toBe('FAILED');
      expect(failed.lastError).toContain('SHA-256 mismatch');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
