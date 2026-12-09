export type LogClass = '' | 'log-sys' | 'log-err' | 'log-ok' | 'log-in';

export interface LogEntry {
  id: number;
  text: string;
  cls: LogClass;
}

export type TemplateKey = 'hello' | 'poo' | 'vectors' | 'pointers';

export type MobileViewTab = 'editor' | 'terminal';

export type WorkerInboundMessage =
  | { type: 'RUN'; code: string }
  | { type: 'STDIN_RESPONSE'; value: string };

export type WorkerOutboundMessage =
  | { type: 'COMPILED' }
  | { type: 'STDOUT'; text: string }
  | { type: 'STDIN_REQUEST' }
  | { type: 'DONE'; exitCode: number; elapsed: string }
  | { type: 'ERROR'; kind: 'compile' | 'runtime'; line: number; message: string };

export interface EngineIO {
  onCompiled: () => void;
  write: (text: string) => void;
  readLine: () => Promise<string>;
}
