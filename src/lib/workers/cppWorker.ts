import { CppEngine, CppCompileError } from '../cppEngine';
import type { EngineIO, WorkerInboundMessage, WorkerOutboundMessage } from '../types';

let activeEngine: CppEngine | null = null;
let pendingStdinResolve: ((value: string) => void) | null = null;
let stdoutBuffer = '';
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function post(message: WorkerOutboundMessage): void {
  self.postMessage(message);
}

function flushStdout(): void {
  if (flushTimer !== null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (stdoutBuffer.length > 0) {
    post({ type: 'STDOUT', text: stdoutBuffer });
    stdoutBuffer = '';
  }
}

function enqueueStdout(text: string): void {
  stdoutBuffer += text;
  if (stdoutBuffer.length >= 4096) {
    flushStdout();
  } else if (flushTimer === null) {
    flushTimer = setTimeout(flushStdout, 16);
  }
}

self.onmessage = async (event: MessageEvent<WorkerInboundMessage>): Promise<void> => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'STDIN_RESPONSE') {
    if (pendingStdinResolve) {
      const resolve = pendingStdinResolve;
      pendingStdinResolve = null;
      resolve(msg.value);
    }
    return;
  }

  if (msg.type === 'RUN') {
    if (activeEngine) {
      activeEngine.abort();
    }
    const startTime = performance.now();
    stdoutBuffer = '';

    const io: EngineIO = {
      onCompiled: () => {
        flushStdout();
        post({ type: 'COMPILED' });
      },
      write: (text: string) => {
        enqueueStdout(text);
      },
      readLine: () => {
        flushStdout();
        post({ type: 'STDIN_REQUEST' });
        return new Promise<string>((resolve) => {
          pendingStdinResolve = resolve;
        });
      }
    };

    const currentEngine = new CppEngine(io);
    activeEngine = currentEngine;

    try {
      const exitCode = await currentEngine.run(msg.code);
      flushStdout();
      const elapsed = (performance.now() - startTime).toFixed(1);
      post({ type: 'DONE', exitCode, elapsed });
    } catch (err: unknown) {
      flushStdout();
      const isCompile = err instanceof CppCompileError;
      const line =
        typeof err === 'object' && err !== null && 'line' in err && typeof err.line === 'number'
          ? err.line
          : 1;
      const message = err instanceof Error ? err.message : String(err);
      post({
        type: 'ERROR',
        kind: isCompile ? 'compile' : 'runtime',
        line,
        message
      });
    } finally {
      if (activeEngine === currentEngine) {
        activeEngine = null;
      }
      pendingStdinResolve = null;
    }
  }
};
