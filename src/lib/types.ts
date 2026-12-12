export type LogClass = '' | 'log-sys' | 'log-err' | 'log-ok' | 'log-in';

export interface LogEntry {
  id: number;
  text: string;
  cls: LogClass;
}

export type TemplateKey = 'custom' | 'hello' | 'poo' | 'vectors' | 'pointers';

export type MobileViewTab = 'editor' | 'terminal' | 'guide';

export type DesktopRightTab = 'terminal' | 'guide';

export interface ActiveErrorInfo {
  kind: 'compile' | 'runtime';
  line: number;
  message: string;
}

export type ErrorCategory = 'sintaxis' | 'variables' | 'arreglos' | 'poo' | 'ejecucion';

export interface ErrorGuideEntry {
  id: string;
  category: ErrorCategory;
  title: string;
  pattern: RegExp;
  typicalError: string;
  cause: string;
  solutionSteps: string[];
  badCode: string;
  fixedCode: string;
}

export type CompletionKind = 'keyword' | 'type' | 'std' | 'snippet' | 'local';

export interface AutocompleteItem {
  label: string;
  insertText: string;
  cursorOffset?: number;
  kind: CompletionKind;
  detail: string;
}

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
