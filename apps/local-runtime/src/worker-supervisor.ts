import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const REPO_ROOT = resolve(import.meta.dir, '../../..');
const VISION_DIR = resolve(REPO_ROOT, 'engines/vision');

export interface WorkerStatus {
  running: boolean;
  healthy: boolean;
  pid: number | null;
  restarts: number;
  maxRestarts: number;
  pythonBinary: string;
  lastError: string | null;
  lastCapabilities: Record<string, unknown> | null;
}

interface PendingReq {
  resolve: (val: Record<string, unknown>) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

function resolveDefaultPython(): string {
  const venvPy = resolve(REPO_ROOT, '.venv/bin/python');
  if (existsSync(venvPy)) return venvPy;
  return 'python3';
}

export class VisionWorkerSupervisor {
  private proc: ReturnType<typeof Bun.spawn> | null = null;
  private buffer = '';
  private seq = 0;
  private pending = new Map<string, PendingReq>();
  private healthy = false;
  private restarts = 0;
  private lastError: string | null = null;
  private lastCapabilities: Record<string, unknown> | null = null;
  private readonly pythonBinary: string;
  private readonly maxRestarts: number;
  private readonly startupTimeoutMs: number;
  private stopping = false;

  constructor(opts: { pythonBinary?: string; maxRestarts?: number; startupTimeoutMs?: number } = {}) {
    this.pythonBinary = opts.pythonBinary ?? resolveDefaultPython();
    this.maxRestarts = opts.maxRestarts ?? 3;
    this.startupTimeoutMs = opts.startupTimeoutMs ?? 5000;
  }

  getStatus(): WorkerStatus {
    return {
      running: this.proc !== null && this.proc.exitCode === null,
      healthy: this.healthy,
      pid: this.proc?.pid ?? null,
      restarts: this.restarts,
      maxRestarts: this.maxRestarts,
      pythonBinary: this.pythonBinary,
      lastError: this.lastError,
      lastCapabilities: this.lastCapabilities,
    };
  }

  async start(): Promise<WorkerStatus> {
    if (this.proc && this.proc.exitCode === null) return this.getStatus();
    if (this.restarts > this.maxRestarts) {
      this.lastError = `Worker restart limit reached (${this.maxRestarts}).`;
      this.healthy = false;
      return this.getStatus();
    }

    this.stopping = false;
    this.buffer = '';
    const proc = Bun.spawn([this.pythonBinary, '-u', '-m', 'uvi_vision.worker'], {
      cwd: VISION_DIR,
      stdin: 'pipe',
      stdout: 'pipe',
      stderr: 'pipe',
    });
    this.proc = proc;
    void this.readLoop(proc);
    void proc.exited.then((code) => {
      if (!this.stopping) {
        this.healthy = false;
        this.lastError = `Worker exited unexpectedly with code ${code}`;
      }
      this.rejectAllPending(new Error(`Worker exited (${code})`));
    });

    try {
      await this.sendCommand('ping', this.startupTimeoutMs);
      const caps = await this.sendCommand('capabilities', this.startupTimeoutMs);
      this.lastCapabilities = caps;
      this.healthy = true;
      this.lastError = null;
    } catch (err) {
      this.healthy = false;
      this.lastError = err instanceof Error ? err.message : String(err);
      await this.stop();
    }
    return this.getStatus();
  }

  async restart(): Promise<WorkerStatus> {
    await this.stop();
    this.restarts++;
    return this.start();
  }

  private async readLoop(proc: ReturnType<typeof Bun.spawn>): Promise<void> {
    const stdout = proc.stdout;
    if (!stdout || typeof stdout === 'number') return;
    const reader = stdout.getReader();
    const decoder = new TextDecoder();
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        this.buffer += decoder.decode(value, { stream: true });
        if (this.buffer.length > 262_144) {
          this.buffer = '';
          this.lastError = 'Worker stdout exceeded bounded buffer (256 KB).';
          continue;
        }
        let nl = this.buffer.indexOf('\n');
        while (nl !== -1) {
          const line = this.buffer.slice(0, nl).trim();
          this.buffer = this.buffer.slice(nl + 1);
          if (line) this.handleLine(line);
          nl = this.buffer.indexOf('\n');
        }
      }
    } catch {
      // stream closed on shutdown
    } finally {
      reader.releaseLock();
    }
  }

  private handleLine(line: string): void {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(line) as Record<string, unknown>;
    } catch {
      this.lastError = 'Malformed JSON from vision worker';
      return;
    }
    const id = typeof parsed.id === 'string' ? parsed.id : null;
    if (!id) return;
    const p = this.pending.get(id);
    if (!p) return;
    this.pending.delete(id);
    clearTimeout(p.timer);
    if (parsed.ok === true) {
      p.resolve((parsed.result as Record<string, unknown>) ?? {});
    } else {
      p.reject(new Error(String(parsed.error ?? 'Worker command failed')));
    }
  }

  private rejectAllPending(err: Error): void {
    for (const [id, p] of this.pending.entries()) {
      clearTimeout(p.timer);
      p.reject(err);
      this.pending.delete(id);
    }
  }

  async sendCommand(
    cmd: 'ping' | 'capabilities' | 'shutdown' | 'analyze_meta' | 'detect_status' | 'track_step' | 'track_end_session' | 'hand_analyze' | 'hand_reset' | 'pose_analyze' | 'pose_reset' | 'motion_evaluate' | 'interactions_evaluate',
    timeoutMs = 3000,
    payload?: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    if (!this.proc || !this.proc.stdin || typeof this.proc.stdin === 'number') {
      throw new Error('Vision worker is not running');
    }
    const id = `req_${++this.seq}`;
    const body: Record<string, unknown> = payload !== undefined ? { id, cmd, payload } : { id, cmd };
    const line = JSON.stringify(body) + '\n';
    const promise = new Promise<Record<string, unknown>>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Vision worker command "${cmd}" timed out after ${timeoutMs}ms`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
    });
    this.proc.stdin.write(line);
    await this.proc.stdin.flush();
    return promise;
  }

  async stop(): Promise<void> {
    this.stopping = true;
    const proc = this.proc;
    this.proc = null;
    this.healthy = false;
    if (!proc) return;
    try {
      if (proc.stdin && typeof proc.stdin !== 'number') {
        proc.stdin.write(JSON.stringify({ id: `stop_${++this.seq}`, cmd: 'shutdown' }) + '\n');
        await proc.stdin.flush();
        proc.stdin.end();
      }
    } catch {
      // ignore closed pipe
    }
    try {
      proc.kill();
      await proc.exited;
    } catch {
      // already exited
    }
    this.rejectAllPending(new Error('Vision worker stopped'));
  }
}
