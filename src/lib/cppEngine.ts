import type { EngineIO } from './types';

export class CppCompileError extends Error {
  readonly line: number;

  constructor(message: string, line = 1) {
    super(message);
    this.name = 'CppCompileError';
    this.line = line;
  }
}

export class CppRuntimeError extends Error {
  readonly line: number;

  constructor(message: string, line = 1) {
    super(message);
    this.name = 'CppRuntimeError';
    this.line = line;
  }
}

type TokenType = 'STRING' | 'CHAR' | 'NUMBER' | 'KEYWORD' | 'IDENT' | 'OP' | 'SYM' | 'EOF';

interface Token {
  type: TokenType;
  value: string | number;
  line: number;
  isFloat?: boolean;
}

interface CppType {
  baseName: string;
  templateType: CppType | null;
  isConst: boolean;
  isPointer: boolean;
  isRef: boolean;
}

type AccessLevel = 'public' | 'private' | 'protected';

interface ParamDecl {
  name: string;
  paramType: CppType;
  isArray: boolean;
  defaultVal: ExprNode | null;
}

interface FieldDecl {
  name: string;
  varType: CppType;
  init: ExprNode | null;
  access: AccessLevel;
  line: number;
}

interface MethodDecl {
  name: string;
  returnType: CppType;
  params: ParamDecl[];
  body: BlockNode;
  access: AccessLevel;
  line: number;
}

interface ConstructorDecl {
  params: ParamDecl[];
  body: BlockNode;
  access: AccessLevel;
  line: number;
}

interface SingleVarDecl {
  name: string;
  dimensions: Array<ExprNode | null>;
  init: ExprNode | InitListNode | null;
  ctorArgs: ExprNode[] | null;
}

interface InitListNode {
  type: 'InitList';
  items: Array<ExprNode | InitListNode>;
  line: number;
}

interface ProgramNode {
  type: 'Program';
  body: TopLevelNode[];
}

type TopLevelNode = ClassDeclNode | FuncProtoNode | FuncDeclNode | VarDeclNode;

interface ClassDeclNode {
  type: 'ClassDecl';
  name: string;
  fields: FieldDecl[];
  methods: MethodDecl[];
  constructors: ConstructorDecl[];
  line: number;
}

interface FuncProtoNode {
  type: 'FuncProto';
  name: string;
  returnType: CppType;
  params: ParamDecl[];
  line: number;
}

interface FuncDeclNode {
  type: 'FuncDecl';
  name: string;
  returnType: CppType;
  params: ParamDecl[];
  body: BlockNode;
  line: number;
}

interface VarDeclNode {
  type: 'VarDecl';
  varType: CppType;
  decls: SingleVarDecl[];
  line: number;
}

interface BlockNode {
  type: 'Block';
  stmts: StmtNode[];
  line: number;
}

type StmtNode =
  | { type: 'Empty'; line: number }
  | BlockNode
  | VarDeclNode
  | { type: 'ExprStmt'; expr: ExprNode; line: number }
  | { type: 'IfStmt'; test: ExprNode; consequent: StmtNode; alternate: StmtNode | null; line: number }
  | { type: 'WhileStmt'; test: ExprNode; body: StmtNode; line: number }
  | { type: 'DoWhileStmt'; test: ExprNode; body: StmtNode; line: number }
  | { type: 'ForStmt'; init: VarDeclNode | ExprNode | null; test: ExprNode | null; update: ExprNode | null; body: StmtNode; line: number }
  | { type: 'RangeForStmt'; itemType: CppType; itemName: string; iterable: ExprNode; body: StmtNode; line: number }
  | { type: 'SwitchStmt'; discriminant: ExprNode; cases: Array<{ test: ExprNode | null; stmts: StmtNode[] }>; line: number }
  | { type: 'ReturnStmt'; argument: ExprNode | null; line: number }
  | { type: 'BreakStmt'; line: number }
  | { type: 'ContinueStmt'; line: number };

type ExprNode =
  | { type: 'Literal'; value: string | number | boolean | null; line: number }
  | { type: 'ThisExpr'; line: number }
  | { type: 'Ident'; name: string; line: number }
  | { type: 'CastExpr'; targetType: CppType; argument: ExprNode; line: number }
  | { type: 'UnaryExpr'; op: string; argument: ExprNode; prefix: boolean; line: number }
  | { type: 'AssignExpr'; op: string; left: ExprNode; right: ExprNode; line: number }
  | { type: 'TernaryExpr'; cond: ExprNode; consequent: ExprNode; alternate: ExprNode; line: number }
  | { type: 'BinaryExpr'; op: string; left: ExprNode; right: ExprNode; line: number }
  | { type: 'IndexExpr'; object: ExprNode; index: ExprNode; line: number }
  | { type: 'MemberExpr'; object: ExprNode; property: string; arrow: boolean; line: number }
  | { type: 'CallExpr'; callee: ExprNode; args: ExprNode[]; line: number };

interface MemoryCell {
  value: RuntimeValue;
  isConst: boolean;
  varType?: CppType | null;
}

interface PointerValue {
  __ptr: true;
  cell: MemoryCell;
}

interface ClassInstance {
  __class: string;
  decl: ClassDeclNode;
  fields: Map<string, { cell: MemoryCell; access: AccessLevel }>;
}

interface VectorIterator {
  __iter: RuntimeValue[];
  pos: number;
}

interface StreamMarker {
  kind: 'cout' | 'cin' | 'manip';
  name?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RuntimeValue = any;

interface Environment {
  parent: Environment | null;
  vars: Map<string, MemoryCell>;
}

type ControlSignal =
  | { type: 'return'; value: RuntimeValue }
  | { type: 'break' }
  | { type: 'continue' }
  | null;

export class CppEngine {
  private readonly io: EngineIO;
  private readonly maxSteps = 1000000;
  private readonly maxCallDepth = 512;
  private aborted = false;
  private steps = 0;
  private cinBuffer: string[] = [];

  constructor(io: EngineIO) {
    this.io = io;
  }

  abort(): void {
    this.aborted = true;
  }

  preprocess(source: string): string {
    const lines = source.split('\n');
    const macros = new Map<string, string>();
    const cleaned: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (trimmed.startsWith('#include')) {
        cleaned.push('');
      } else if (trimmed.startsWith('#define')) {
        const match = trimmed.match(/^#define\s+([A-Za-z_]\w*)\s+(.+)$/);
        if (match) macros.set(match[1], match[2]);
        cleaned.push('');
      } else if (trimmed.startsWith('#')) {
        cleaned.push('');
      } else {
        let line = lines[i];
        for (const [k, v] of macros.entries()) {
          const rx = new RegExp(`\\b${k}\\b`, 'g');
          line = line.replace(rx, v);
        }
        cleaned.push(line);
      }
    }
    return cleaned.join('\n');
  }

  tokenize(source: string): Token[] {
    const tokens: Token[] = [];
    let i = 0;
    let line = 1;
    const len = source.length;

    const keywords = new Set([
      'int', 'long', 'short', 'float', 'double', 'char', 'bool', 'void',
      'auto', 'string', 'const', 'unsigned', 'signed', 'struct', 'class',
      'public', 'private', 'protected', 'if', 'else', 'switch', 'case',
      'default', 'for', 'while', 'do', 'break', 'continue', 'return',
      'true', 'false', 'nullptr', 'NULL', 'this', 'using', 'namespace',
      'std', 'vector'
    ]);

    const multiOps = [
      '<<=', '>>=', '<<', '>>', '<=', '>=', '==', '!=',
      '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=',
      '->', '::'
    ];

    while (i < len) {
      const ch = source[i];

      if (ch === '\n') {
        line++;
        i++;
        continue;
      }

      if (/\s/.test(ch)) {
        i++;
        continue;
      }

      if (ch === '/' && source[i + 1] === '/') {
        while (i < len && source[i] !== '\n') i++;
        continue;
      }

      if (ch === '/' && source[i + 1] === '*') {
        i += 2;
        while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
          if (source[i] === '\n') line++;
          i++;
        }
        i += 2;
        continue;
      }

      if (ch === '"') {
        let val = '';
        const startLine = line;
        i++;
        while (i < len && source[i] !== '"') {
          if (source[i] === '\n') throw new CppCompileError('Cadena sin cerrar', startLine);
          if (source[i] === '\\') {
            i++;
            const esc = source[i];
            if (esc === 'n') val += '\n';
            else if (esc === 't') val += '\t';
            else if (esc === 'r') val += '\r';
            else if (esc === '\\') val += '\\';
            else if (esc === '"') val += '"';
            else val += esc;
          } else {
            val += source[i];
          }
          i++;
        }
        if (i >= len) throw new CppCompileError('Cadena sin cerrar', startLine);
        i++;
        tokens.push({ type: 'STRING', value: val, line: startLine });
        continue;
      }

      if (ch === "'") {
        const startLine = line;
        i++;
        let val = '';
        if (source[i] === '\\') {
          i++;
          const esc = source[i];
          val = esc === 'n' ? '\n' : esc === 't' ? '\t' : esc === '0' ? '\0' : esc;
        } else {
          val = source[i];
        }
        i++;
        if (source[i] !== "'") throw new CppCompileError('Literal char inválido', startLine);
        i++;
        tokens.push({ type: 'CHAR', value: val, line: startLine });
        continue;
      }

      if (/[0-9]/.test(ch)) {
        let numStr = '';
        let isFloat = false;
        while (i < len && /[0-9a-fA-FxX.]/.test(source[i])) {
          if (source[i] === '.') isFloat = true;
          numStr += source[i++];
        }
        if (i < len && ['f', 'F', 'L', 'u', 'U'].includes(source[i])) {
          i++;
        }
        tokens.push({
          type: 'NUMBER',
          value: isFloat ? parseFloat(numStr) : Number(numStr),
          isFloat,
          line
        });
        continue;
      }

      if (/[A-Za-z_]/.test(ch)) {
        let ident = '';
        while (i < len && /[A-Za-z0-9_]/.test(source[i])) {
          ident += source[i++];
        }
        tokens.push({
          type: keywords.has(ident) ? 'KEYWORD' : 'IDENT',
          value: ident,
          line
        });
        continue;
      }

      let matchedOp: string | null = null;
      for (const op of multiOps) {
        if (source.startsWith(op, i)) {
          matchedOp = op;
          break;
        }
      }
      if (matchedOp) {
        tokens.push({ type: 'OP', value: matchedOp, line });
        i += matchedOp.length;
        continue;
      }

      if ('+-*/%=<>!&|^~?:;,.(){}[]'.includes(ch)) {
        tokens.push({ type: 'SYM', value: ch, line });
        i++;
        continue;
      }

      throw new CppCompileError(`Carácter inesperado '${ch}'`, line);
    }

    tokens.push({ type: 'EOF', value: '', line });
    return tokens;
  }

  parse(tokens: Token[]): ProgramNode {
    let pos = 0;
    const structs = new Set<string>();

    const peek = (offset = 0): Token => tokens[Math.min(pos + offset, tokens.length - 1)];
    const next = (): Token => tokens[pos++];
    const match = (type: TokenType, value?: string | number): Token | null => {
      const t = peek();
      if (t.type === type && (value === undefined || t.value === value)) {
        pos++;
        return t;
      }
      return null;
    };
    const expect = (type: TokenType, value?: string | number): Token => {
      const t = match(type, value);
      if (!t) {
        const cur = peek();
        throw new CppCompileError(
          `Se esperaba '${value ?? type}' pero se encontró '${cur.value || cur.type}'`,
          cur.line
        );
      }
      return t;
    };

    const isTypeStart = (t: Token | undefined): boolean => {
      if (!t) return false;
      if (t.type === 'KEYWORD') {
        return [
          'int', 'long', 'short', 'float', 'double', 'char', 'bool', 'void',
          'auto', 'string', 'const', 'unsigned', 'signed', 'vector'
        ].includes(String(t.value));
      }
      if (t.type === 'IDENT' && structs.has(String(t.value))) return true;
      if (t.type === 'KEYWORD' && t.value === 'std' && peek(1)?.value === '::') return true;
      return false;
    };

    const parseType = (): CppType => {
      let isConst = false;
      if (match('KEYWORD', 'const')) isConst = true;
      if (match('KEYWORD', 'unsigned') || match('KEYWORD', 'signed')) {
        // modifier accepted
      }
      if (match('KEYWORD', 'std')) expect('OP', '::');

      const baseTok = next();
      let baseName = String(baseTok.value);
      if (baseName === 'long' && peek().value === 'long') {
        next();
        baseName = 'long long';
      }

      let templateType: CppType | null = null;
      if (baseName === 'vector' && match('SYM', '<')) {
        templateType = parseType();
        expect('SYM', '>');
      }

      let isPointer = false;
      let isRef = false;
      while (peek().value === '*' || peek().value === '&') {
        if (match('SYM', '*')) isPointer = true;
        if (match('SYM', '&')) isRef = true;
      }

      return { baseName, templateType, isConst, isPointer, isRef };
    };

    const parseProgram = (): ProgramNode => {
      const body: TopLevelNode[] = [];
      while (peek().type !== 'EOF') {
        if (match('KEYWORD', 'using')) {
          expect('KEYWORD', 'namespace');
          expect('KEYWORD', 'std');
          expect('SYM', ';');
          continue;
        }
        if (peek().value === 'struct' || peek().value === 'class') {
          body.push(parseClassDecl());
          continue;
        }
        if (isTypeStart(peek())) {
          body.push(parseDeclOrFunc());
          continue;
        }
        throw new CppCompileError(`Declaración no reconocida '${peek().value}'`, peek().line);
      }
      return { type: 'Program', body };
    };

    const parseClassDecl = (): ClassDeclNode => {
      const kindTok = next();
      const isClass = kindTok.value === 'class';
      const nameTok = expect('IDENT');
      const className = String(nameTok.value);
      structs.add(className);
      expect('SYM', '{');

      let access: AccessLevel = isClass ? 'private' : 'public';
      const fields: FieldDecl[] = [];
      const methods: MethodDecl[] = [];
      const constructors: ConstructorDecl[] = [];

      while (peek().value !== '}' && peek().type !== 'EOF') {
        if (peek().type === 'KEYWORD' && ['public', 'private', 'protected'].includes(String(peek().value))) {
          access = next().value as AccessLevel;
          expect('SYM', ':');
          continue;
        }
        if (peek().type === 'IDENT' && peek().value === className && peek(1).value === '(') {
          const ctorTok = next();
          const params = parseParamList();
          const body = parseBlock();
          constructors.push({ params, body, access, line: ctorTok.line });
          continue;
        }
        if (isTypeStart(peek())) {
          const varType = parseType();
          const memberName = expect('IDENT');
          if (peek().value === '(') {
            const params = parseParamList();
            const body = parseBlock();
            methods.push({
              name: String(memberName.value),
              returnType: varType,
              params,
              body,
              access,
              line: memberName.line
            });
          } else {
            let init: ExprNode | null = null;
            if (match('SYM', '=')) init = parseExpr();
            fields.push({
              name: String(memberName.value),
              varType,
              init,
              access,
              line: memberName.line
            });
            while (match('SYM', ',')) {
              const extra = expect('IDENT');
              let extraInit: ExprNode | null = null;
              if (match('SYM', '=')) extraInit = parseExpr();
              fields.push({
                name: String(extra.value),
                varType,
                init: extraInit,
                access,
                line: extra.line
              });
            }
            expect('SYM', ';');
          }
          continue;
        }
        throw new CppCompileError(`Elemento inválido dentro de ${className}`, peek().line);
      }
      expect('SYM', '}');
      match('SYM', ';');
      return { type: 'ClassDecl', name: className, fields, methods, constructors, line: kindTok.line };
    };

    const parseParamList = (): ParamDecl[] => {
      expect('SYM', '(');
      const params: ParamDecl[] = [];
      if (peek().value !== ')') {
        if (peek().value === 'void' && peek(1).value === ')') {
          next();
        } else {
          do {
            const paramType = parseType();
            const paramName = expect('IDENT');
            let isArray = false;
            if (match('SYM', '[')) {
              if (peek().value !== ']') parseExpr();
              expect('SYM', ']');
              isArray = true;
            }
            let defaultVal: ExprNode | null = null;
            if (match('SYM', '=')) defaultVal = parseExpr();
            params.push({
              name: String(paramName.value),
              paramType,
              isArray,
              defaultVal
            });
          } while (match('SYM', ','));
        }
      }
      expect('SYM', ')');
      return params;
    };

    const parseDeclOrFunc = (): FuncProtoNode | FuncDeclNode | VarDeclNode => {
      const startLine = peek().line;
      const varType = parseType();
      const nameTok = expect('IDENT');
      const declName = String(nameTok.value);

      if (peek().value === '(') {
        const params = parseParamList();
        if (match('SYM', ';')) {
          return { type: 'FuncProto', name: declName, returnType: varType, params, line: startLine };
        }
        const body = parseBlock();
        return { type: 'FuncDecl', name: declName, returnType: varType, params, body, line: startLine };
      }

      return parseVarDeclRest(varType, nameTok, startLine, true);
    };

    const parseVarDeclRest = (
      varType: CppType,
      firstIdent: Token,
      line: number,
      consumeSemi: boolean
    ): VarDeclNode => {
      const decls: SingleVarDecl[] = [];
      const parseSingle = (identTok: Token): void => {
        const dimensions: Array<ExprNode | null> = [];
        while (match('SYM', '[')) {
          if (peek().value === ']') {
            next();
            dimensions.push(null);
          } else {
            dimensions.push(parseExpr());
            expect('SYM', ']');
          }
        }
        let init: ExprNode | InitListNode | null = null;
        let ctorArgs: ExprNode[] | null = null;
        if (match('SYM', '=')) {
          if (peek().value === '{') init = parseInitList();
          else init = parseExpr();
        } else if (peek().value === '(') {
          ctorArgs = parseArgList();
        } else if (peek().value === '{') {
          ctorArgs = parseBraceArgList();
        }
        decls.push({ name: String(identTok.value), dimensions, init, ctorArgs });
      };

      parseSingle(firstIdent);
      while (match('SYM', ',')) {
        const nextIdent = expect('IDENT');
        parseSingle(nextIdent);
      }
      if (consumeSemi) expect('SYM', ';');
      return { type: 'VarDecl', varType, decls, line };
    };

    const parseInitList = (): InitListNode => {
      const line = peek().line;
      expect('SYM', '{');
      const items: Array<ExprNode | InitListNode> = [];
      if (peek().value !== '}') {
        do {
          if (peek().value === '}') break;
          items.push(peek().value === '{' ? parseInitList() : parseExpr());
        } while (match('SYM', ','));
      }
      expect('SYM', '}');
      return { type: 'InitList', items, line };
    };

    const parseBraceArgList = (): ExprNode[] => {
      expect('SYM', '{');
      const args: ExprNode[] = [];
      if (peek().value !== '}') {
        do {
          args.push(parseExpr());
        } while (match('SYM', ','));
      }
      expect('SYM', '}');
      return args;
    };

    const parseArgList = (): ExprNode[] => {
      expect('SYM', '(');
      const args: ExprNode[] = [];
      if (peek().value !== ')') {
        do {
          args.push(parseExpr());
        } while (match('SYM', ','));
      }
      expect('SYM', ')');
      return args;
    };

    const parseBlock = (): BlockNode => {
      const line = peek().line;
      expect('SYM', '{');
      const stmts: StmtNode[] = [];
      while (peek().value !== '}' && peek().type !== 'EOF') {
        stmts.push(parseStmt());
      }
      expect('SYM', '}');
      return { type: 'Block', stmts, line };
    };

    const parseStmt = (): StmtNode => {
      const t = peek();
      if (t.value === '{') return parseBlock();
      if (match('SYM', ';')) return { type: 'Empty', line: t.line };

      if (match('KEYWORD', 'if')) {
        expect('SYM', '(');
        const test = parseExpr();
        expect('SYM', ')');
        const consequent = parseStmt();
        let alternate: StmtNode | null = null;
        if (match('KEYWORD', 'else')) alternate = parseStmt();
        return { type: 'IfStmt', test, consequent, alternate, line: t.line };
      }

      if (match('KEYWORD', 'while')) {
        expect('SYM', '(');
        const test = parseExpr();
        expect('SYM', ')');
        const body = parseStmt();
        return { type: 'WhileStmt', test, body, line: t.line };
      }

      if (match('KEYWORD', 'do')) {
        const body = parseStmt();
        expect('KEYWORD', 'while');
        expect('SYM', '(');
        const test = parseExpr();
        expect('SYM', ')');
        expect('SYM', ';');
        return { type: 'DoWhileStmt', test, body, line: t.line };
      }

      if (match('KEYWORD', 'for')) {
        expect('SYM', '(');
        let isRange = false;
        let scan = pos;
        let depth = 0;
        while (tokens[scan] && tokens[scan].type !== 'EOF') {
          if (tokens[scan].value === '(') depth++;
          else if (tokens[scan].value === ')') {
            if (depth === 0) break;
            depth--;
          } else if (tokens[scan].value === ':' && depth === 0) {
            isRange = true;
            break;
          } else if (tokens[scan].value === ';' && depth === 0) {
            break;
          }
          scan++;
        }

        if (isRange) {
          const itemType = parseType();
          const itemName = expect('IDENT');
          expect('SYM', ':');
          const iterable = parseExpr();
          expect('SYM', ')');
          const body = parseStmt();
          return {
            type: 'RangeForStmt',
            itemType,
            itemName: String(itemName.value),
            iterable,
            body,
            line: t.line
          };
        }

        let init: VarDeclNode | ExprNode | null = null;
        if (!match('SYM', ';')) {
          if (isTypeStart(peek())) {
            const vType = parseType();
            const id = expect('IDENT');
            init = parseVarDeclRest(vType, id, peek().line, true);
          } else {
            init = parseExpr();
            expect('SYM', ';');
          }
        }
        let test: ExprNode | null = null;
        if (!match('SYM', ';')) {
          test = parseExpr();
          expect('SYM', ';');
        }
        let update: ExprNode | null = null;
        if (peek().value !== ')') update = parseExpr();
        expect('SYM', ')');
        const body = parseStmt();
        return { type: 'ForStmt', init, test, update, body, line: t.line };
      }

      if (match('KEYWORD', 'switch')) {
        expect('SYM', '(');
        const discriminant = parseExpr();
        expect('SYM', ')');
        expect('SYM', '{');
        const cases: Array<{ test: ExprNode | null; stmts: StmtNode[] }> = [];
        while (peek().value !== '}' && peek().type !== 'EOF') {
          if (match('KEYWORD', 'case')) {
            const val = parseExpr();
            expect('SYM', ':');
            const stmts: StmtNode[] = [];
            while (
              peek().value !== 'case' &&
              peek().value !== 'default' &&
              peek().value !== '}' &&
              peek().type !== 'EOF'
            ) {
              stmts.push(parseStmt());
            }
            cases.push({ test: val, stmts });
          } else if (match('KEYWORD', 'default')) {
            expect('SYM', ':');
            const stmts: StmtNode[] = [];
            while (peek().value !== 'case' && peek().value !== '}' && peek().type !== 'EOF') {
              stmts.push(parseStmt());
            }
            cases.push({ test: null, stmts });
          } else {
            throw new CppCompileError('Se esperaba case o default dentro de switch', peek().line);
          }
        }
        expect('SYM', '}');
        return { type: 'SwitchStmt', discriminant, cases, line: t.line };
      }

      if (match('KEYWORD', 'return')) {
        let arg: ExprNode | null = null;
        if (peek().value !== ';') arg = parseExpr();
        expect('SYM', ';');
        return { type: 'ReturnStmt', argument: arg, line: t.line };
      }

      if (match('KEYWORD', 'break')) {
        expect('SYM', ';');
        return { type: 'BreakStmt', line: t.line };
      }

      if (match('KEYWORD', 'continue')) {
        expect('SYM', ';');
        return { type: 'ContinueStmt', line: t.line };
      }

      if (isTypeStart(peek())) {
        const vType = parseType();
        const id = expect('IDENT');
        return parseVarDeclRest(vType, id, t.line, true);
      }

      const expr = parseExpr();
      expect('SYM', ';');
      return { type: 'ExprStmt', expr, line: t.line };
    };

    const parseExpr = (): ExprNode => parseAssignment();

    const parseAssignment = (): ExprNode => {
      const left = parseTernary();
      const opTok = peek();
      if (['=', '+=', '-=', '*=', '/=', '%='].includes(String(opTok.value))) {
        next();
        const right = parseAssignment();
        return { type: 'AssignExpr', op: String(opTok.value), left, right, line: opTok.line };
      }
      return left;
    };

    const parseTernary = (): ExprNode => {
      const cond = parseLogicalOr();
      if (match('SYM', '?')) {
        const consequent = parseExpr();
        expect('SYM', ':');
        const alternate = parseTernary();
        return { type: 'TernaryExpr', cond, consequent, alternate, line: cond.line };
      }
      return cond;
    };

    const parseBinary = (nextFn: () => ExprNode, ops: string[]): ExprNode => {
      let left = nextFn();
      while (ops.includes(String(peek().value))) {
        const op = next();
        const right = nextFn();
        left = { type: 'BinaryExpr', op: String(op.value), left, right, line: op.line };
      }
      return left;
    };

    const parseLogicalOr = (): ExprNode => parseBinary(parseLogicalAnd, ['||']);
    const parseLogicalAnd = (): ExprNode => parseBinary(parseBitwiseOr, ['&&']);
    const parseBitwiseOr = (): ExprNode => parseBinary(parseBitwiseXor, ['|']);
    const parseBitwiseXor = (): ExprNode => parseBinary(parseBitwiseAnd, ['^']);
    const parseBitwiseAnd = (): ExprNode => parseBinary(parseEquality, ['&']);
    const parseEquality = (): ExprNode => parseBinary(parseRelational, ['==', '!=']);
    const parseRelational = (): ExprNode => parseBinary(parseShift, ['<', '>', '<=', '>=']);
    const parseShift = (): ExprNode => parseBinary(parseAdditive, ['<<', '>>']);
    const parseAdditive = (): ExprNode => parseBinary(parseMultiplicative, ['+', '-']);
    const parseMultiplicative = (): ExprNode => parseBinary(parseUnary, ['*', '/', '%']);

    const parseUnary = (): ExprNode => {
      const t = peek();
      if (['+', '-', '!', '~', '++', '--', '*', '&'].includes(String(t.value))) {
        next();
        const argument = parseUnary();
        return { type: 'UnaryExpr', op: String(t.value), argument, prefix: true, line: t.line };
      }
      if (t.value === '(' && isTypeStart(peek(1))) {
        next();
        const targetType = parseType();
        expect('SYM', ')');
        const argument = parseUnary();
        return { type: 'CastExpr', targetType, argument, line: t.line };
      }
      return parsePostfix();
    };

    const parsePostfix = (): ExprNode => {
      let expr = parsePrimary();
      while (true) {
        const t = peek();
        if (match('SYM', '(')) {
          const args: ExprNode[] = [];
          if (peek().value !== ')') {
            do {
              args.push(parseExpr());
            } while (match('SYM', ','));
          }
          expect('SYM', ')');
          expr = { type: 'CallExpr', callee: expr, args, line: t.line };
        } else if (match('SYM', '[')) {
          const index = parseExpr();
          expect('SYM', ']');
          expr = { type: 'IndexExpr', object: expr, index, line: t.line };
        } else if (match('SYM', '.') || match('OP', '->')) {
          const prop = expect('IDENT');
          expr = {
            type: 'MemberExpr',
            object: expr,
            property: String(prop.value),
            arrow: t.value === '->',
            line: t.line
          };
        } else if (t.value === '++' || t.value === '--') {
          next();
          expr = { type: 'UnaryExpr', op: String(t.value), argument: expr, prefix: false, line: t.line };
        } else {
          break;
        }
      }
      return expr;
    };

    const parsePrimary = (): ExprNode => {
      const t = peek();
      if (t.type === 'NUMBER' || t.type === 'STRING' || t.type === 'CHAR') {
        next();
        return { type: 'Literal', value: t.value, line: t.line };
      }
      if (match('KEYWORD', 'true')) return { type: 'Literal', value: true, line: t.line };
      if (match('KEYWORD', 'false')) return { type: 'Literal', value: false, line: t.line };
      if (match('KEYWORD', 'nullptr') || match('KEYWORD', 'NULL')) {
        return { type: 'Literal', value: null, line: t.line };
      }
      if (match('KEYWORD', 'this')) return { type: 'ThisExpr', line: t.line };

      if (match('KEYWORD', 'std')) {
        expect('OP', '::');
        const member = expect('IDENT');
        return { type: 'Ident', name: `std::${member.value}`, line: t.line };
      }

      if (t.type === 'IDENT') {
        next();
        if (match('OP', '::')) {
          const sub = expect('IDENT');
          return { type: 'Ident', name: `${t.value}::${sub.value}`, line: t.line };
        }
        return { type: 'Ident', name: String(t.value), line: t.line };
      }

      if (match('SYM', '(')) {
        const expr = parseExpr();
        expect('SYM', ')');
        return expr;
      }

      throw new CppCompileError(`Expresión inesperada '${t.value || t.type}'`, t.line);
    };

    return parseProgram();
  }

  async run(source: string): Promise<number> {
    this.aborted = false;
    this.steps = 0;
    this.cinBuffer = [];

    const preprocessed = this.preprocess(source);
    const tokens = this.tokenize(preprocessed);
    const ast = this.parse(tokens);

    const globalEnv = this.createEnv(null);
    const functions = new Map<string, FuncDeclNode[]>();
    const classes = new Map<string, ClassDeclNode>();

    const coutMarker: StreamMarker = { kind: 'cout' };
    const cinMarker: StreamMarker = { kind: 'cin' };
    const fixedMarker: StreamMarker = { kind: 'manip', name: 'fixed' };

    this.defineCell(globalEnv, 'std::cout', coutMarker, false);
    this.defineCell(globalEnv, 'cout', coutMarker, false);
    this.defineCell(globalEnv, 'std::cin', cinMarker, false);
    this.defineCell(globalEnv, 'cin', cinMarker, false);
    this.defineCell(globalEnv, 'std::endl', '\n', true);
    this.defineCell(globalEnv, 'endl', '\n', true);
    this.defineCell(globalEnv, 'fixed', fixedMarker, true);
    this.defineCell(globalEnv, 'std::fixed', fixedMarker, true);

    for (const node of ast.body) {
      if (node.type === 'ClassDecl') {
        classes.set(node.name, node);
      } else if (node.type === 'FuncDecl') {
        const list = functions.get(node.name) ?? [];
        list.push(node);
        functions.set(node.name, list);
      } else if (node.type === 'VarDecl') {
        await this.execVarDecl(node, globalEnv, functions, classes, null);
      }
    }

    const mainList = functions.get('main');
    if (!mainList || mainList.length === 0) {
      throw new CppCompileError('No se encontró la función de entrada int main()', 1);
    }

    this.io.onCompiled();
    const result = await this.invokeFunction(mainList[0], [], globalEnv, functions, classes, null, 0);
    return typeof result === 'number' ? result : 0;
  }

  private createEnv(parent: Environment | null): Environment {
    return { parent, vars: new Map() };
  }

  private defineCell(
    env: Environment,
    name: string,
    value: RuntimeValue,
    isConst = false,
    varType: CppType | null = null
  ): MemoryCell {
    const cell: MemoryCell = { value, isConst, varType };
    env.vars.set(name, cell);
    return cell;
  }

  private lookupCell(env: Environment, name: string, line: number): MemoryCell {
    let cur: Environment | null = env;
    while (cur) {
      const found = cur.vars.get(name);
      if (found) return found;
      cur = cur.parent;
    }
    throw new CppRuntimeError(`Identificador no declarado: '${name}'`, line);
  }

  private async tick(line: number): Promise<void> {
    if (this.aborted) throw new CppRuntimeError('Ejecución detenida por el usuario', line);
    this.steps++;
    if (this.steps > this.maxSteps) {
      throw new CppRuntimeError(
        `Límite de seguridad alcanzado (${this.maxSteps} operaciones). Verifica tus bucles`,
        line
      );
    }
    if (this.steps % 5000 === 0) {
      await new Promise<void>((r) => setTimeout(r, 0));
    }
  }

  private defaultValueForType(varType: CppType | null, classes: Map<string, ClassDeclNode> | null): RuntimeValue {
    if (!varType) return 0;
    if (varType.isPointer) return null;
    const b = varType.baseName;
    if (b === 'vector') return [];
    if (b === 'string') return '';
    if (b === 'bool') return false;
    if (b === 'char') return '\0';
    if (['int', 'long', 'long long', 'short', 'float', 'double', 'auto'].includes(b)) return 0;
    if (classes && classes.has(b)) {
      const decl = classes.get(b);
      if (decl) return this.instantiateClass(decl);
    }
    return 0;
  }

  private instantiateClass(classDecl: ClassDeclNode): ClassInstance {
    const fields = new Map<string, { cell: MemoryCell; access: AccessLevel }>();
    for (const f of classDecl.fields) {
      fields.set(f.name, {
        cell: {
          value: this.defaultValueForType(f.varType, null),
          isConst: f.varType.isConst,
          varType: f.varType
        },
        access: f.access
      });
    }
    return {
      __class: classDecl.name,
      decl: classDecl,
      fields
    };
  }

  private coerceValue(val: RuntimeValue, varType: CppType | null | undefined): RuntimeValue {
    if (!varType || val === null || val === undefined) return val;
    const b = varType.baseName;
    if (['int', 'long', 'long long', 'short'].includes(b) && typeof val === 'number') {
      return Math.trunc(val);
    }
    if (b === 'bool') return Boolean(val);
    return val;
  }

  private async execVarDecl(
    node: VarDeclNode,
    env: Environment,
    functions: Map<string, FuncDeclNode[]>,
    classes: Map<string, ClassDeclNode>,
    currentClass: string | null
  ): Promise<void> {
    for (const d of node.decls) {
      if (d.dimensions.length > 0) {
        const size = d.dimensions[0]
          ? Number(await this.evalExpr(d.dimensions[0], env, functions, classes, currentClass))
          : 0;
        const arr: MemoryCell[] = new Array(Math.max(0, size)).fill(null).map(() => ({
          value: this.defaultValueForType(node.varType, classes),
          isConst: false,
          varType: node.varType
        }));
        if (d.init && d.init.type === 'InitList') {
          for (let i = 0; i < d.init.items.length; i++) {
            const item = d.init.items[i];
            if (item.type !== 'InitList') {
              const v = await this.evalExpr(item, env, functions, classes, currentClass);
              if (i < arr.length) arr[i].value = this.coerceValue(v, node.varType);
              else arr.push({ value: this.coerceValue(v, node.varType), isConst: false, varType: node.varType });
            }
          }
        }
        this.defineCell(env, d.name, arr, node.varType.isConst, node.varType);
        continue;
      }

      const classDecl = classes.get(node.varType.baseName);
      if (classDecl && !node.varType.isPointer && !node.varType.isRef) {
        const instance = this.instantiateClass(classDecl);
        for (const f of classDecl.fields) {
          if (f.init) {
            const v = await this.evalExpr(f.init, env, functions, classes, classDecl.name);
            const entry = instance.fields.get(f.name);
            if (entry) entry.cell.value = v;
          }
        }
        if (d.ctorArgs !== null) {
          const ctor = classDecl.constructors.find((c) => c.params.length === d.ctorArgs!.length);
          if (!ctor && d.ctorArgs.length > 0) {
            throw new CppRuntimeError(`Constructor no encontrado para ${classDecl.name}`, node.line);
          }
          if (ctor) {
            await this.invokeMethod(ctor, instance, d.ctorArgs, env, functions, classes, 1);
          }
        } else if (d.init && d.init.type !== 'InitList') {
          const initVal = await this.evalExpr(d.init, env, functions, classes, currentClass);
          if (initVal && initVal.__class === classDecl.name) {
            for (const [k, entry] of (initVal as ClassInstance).fields.entries()) {
              const target = instance.fields.get(k);
              if (target) target.cell.value = entry.cell.value;
            }
          }
        }
        this.defineCell(env, d.name, instance, node.varType.isConst, node.varType);
        continue;
      }

      if (node.varType.baseName === 'vector') {
        let vec: RuntimeValue[] = [];
        if (d.init && d.init.type === 'InitList') {
          for (const item of d.init.items) {
            if (item.type !== 'InitList') {
              vec.push(await this.evalExpr(item, env, functions, classes, currentClass));
            }
          }
        } else if (d.ctorArgs && d.ctorArgs.length > 0) {
          const count = Number(await this.evalExpr(d.ctorArgs[0], env, functions, classes, currentClass));
          const fillVal =
            d.ctorArgs.length > 1
              ? await this.evalExpr(d.ctorArgs[1], env, functions, classes, currentClass)
              : this.defaultValueForType(node.varType.templateType, classes);
          vec = new Array(Math.max(0, count)).fill(fillVal);
        }
        this.defineCell(env, d.name, vec, node.varType.isConst, node.varType);
        continue;
      }

      if (node.varType.isRef) {
        if (!d.init || d.init.type === 'InitList') {
          throw new CppCompileError(`La referencia '${d.name}' debe inicializarse`, node.line);
        }
        const targetCell = await this.resolveLValueCell(d.init, env, functions, classes, currentClass);
        env.vars.set(d.name, targetCell);
        continue;
      }

      let val = this.defaultValueForType(node.varType, classes);
      if (d.init && d.init.type !== 'InitList') {
        val = await this.evalExpr(d.init, env, functions, classes, currentClass);
        val = this.coerceValue(val, node.varType);
      } else if (d.ctorArgs && d.ctorArgs.length === 1) {
        val = await this.evalExpr(d.ctorArgs[0], env, functions, classes, currentClass);
        val = this.coerceValue(val, node.varType);
      }
      this.defineCell(env, d.name, val, node.varType.isConst, node.varType);
    }
  }

  private async resolveLValueCell(
    node: ExprNode,
    env: Environment,
    functions: Map<string, FuncDeclNode[]>,
    classes: Map<string, ClassDeclNode>,
    currentClass: string | null
  ): Promise<MemoryCell> {
    if (node.type === 'Ident') {
      let ptr: Environment | null = env;
      while (ptr) {
        const found = ptr.vars.get(node.name);
        if (found) return found;
        ptr = ptr.parent;
      }
      try {
        const thisCell = this.lookupCell(env, 'this', node.line);
        const inst = thisCell.value?.cell?.value as ClassInstance | undefined;
        if (inst && inst.fields.has(node.name)) {
          return inst.fields.get(node.name)!.cell;
        }
      } catch {
        // ignore if not inside method
      }
      throw new CppRuntimeError(`Variable no declarada: '${node.name}'`, node.line);
    }

    if (node.type === 'UnaryExpr' && node.op === '*') {
      const ptrVal = (await this.evalExpr(node.argument, env, functions, classes, currentClass)) as PointerValue | null;
      if (!ptrVal || !ptrVal.__ptr) {
        throw new CppRuntimeError('Desreferencia de puntero nulo o inválido', node.line);
      }
      return ptrVal.cell;
    }

    if (node.type === 'IndexExpr') {
      const container = await this.evalExpr(node.object, env, functions, classes, currentClass);
      const idx = Number(await this.evalExpr(node.index, env, functions, classes, currentClass));
      if (Array.isArray(container)) {
        if (idx < 0 || idx >= container.length) {
          throw new CppRuntimeError(`Índice fuera de rango: ${idx}`, node.line);
        }
        const elem = container[idx];
        if (elem && typeof elem === 'object' && 'value' in elem) {
          return elem as MemoryCell;
        }
        return {
          get value(): RuntimeValue {
            return container[idx];
          },
          set value(v: RuntimeValue) {
            container[idx] = v;
          },
          isConst: false
        };
      }
      if (typeof container === 'string') {
        return {
          get value(): RuntimeValue {
            return container[idx];
          },
          set value(_v: RuntimeValue) {
            throw new CppRuntimeError('Modificación directa de carácter en string no soportada', node.line);
          },
          isConst: true
        };
      }
    }

    if (node.type === 'MemberExpr') {
      let obj = await this.evalExpr(node.object, env, functions, classes, currentClass);
      if (node.arrow) {
        if (!obj || !obj.__ptr) throw new CppRuntimeError('Operador -> sobre puntero inválido', node.line);
        obj = (obj as PointerValue).cell.value;
      }
      if (obj && obj.__class) {
        const inst = obj as ClassInstance;
        const entry = inst.fields.get(node.property);
        if (!entry) throw new CppRuntimeError(`Miembro '${node.property}' inexistente en ${inst.__class}`, node.line);
        if (entry.access === 'private' && currentClass !== inst.__class) {
          throw new CppRuntimeError(`Acceso denegado: '${node.property}' es privado en ${inst.__class}`, node.line);
        }
        return entry.cell;
      }
    }

    throw new CppRuntimeError('Expresión no asignable (no es un lvalue válido)', node.line);
  }

  private async execBlock(
    block: BlockNode,
    env: Environment,
    functions: Map<string, FuncDeclNode[]>,
    classes: Map<string, ClassDeclNode>,
    currentClass: string | null,
    depth: number
  ): Promise<ControlSignal> {
    for (const stmt of block.stmts) {
      const res = await this.execStmt(stmt, env, functions, classes, currentClass, depth);
      if (res) return res;
    }
    return null;
  }

  private async execStmt(
    stmt: StmtNode,
    env: Environment,
    functions: Map<string, FuncDeclNode[]>,
    classes: Map<string, ClassDeclNode>,
    currentClass: string | null,
    depth: number
  ): Promise<ControlSignal> {
    await this.tick(stmt.line);

    switch (stmt.type) {
      case 'Empty':
        return null;

      case 'Block': {
        const childEnv = this.createEnv(env);
        return this.execBlock(stmt, childEnv, functions, classes, currentClass, depth);
      }

      case 'VarDecl':
        await this.execVarDecl(stmt, env, functions, classes, currentClass);
        return null;

      case 'ExprStmt':
        await this.evalExpr(stmt.expr, env, functions, classes, currentClass);
        return null;

      case 'IfStmt': {
        const cond = await this.evalExpr(stmt.test, env, functions, classes, currentClass);
        if (cond) {
          return this.execStmt(stmt.consequent, this.createEnv(env), functions, classes, currentClass, depth);
        }
        if (stmt.alternate) {
          return this.execStmt(stmt.alternate, this.createEnv(env), functions, classes, currentClass, depth);
        }
        return null;
      }

      case 'WhileStmt': {
        while (await this.evalExpr(stmt.test, env, functions, classes, currentClass)) {
          await this.tick(stmt.line);
          const res = await this.execStmt(stmt.body, this.createEnv(env), functions, classes, currentClass, depth);
          if (res) {
            if (res.type === 'break') break;
            if (res.type === 'continue') continue;
            if (res.type === 'return') return res;
          }
        }
        return null;
      }

      case 'DoWhileStmt': {
        do {
          await this.tick(stmt.line);
          const res = await this.execStmt(stmt.body, this.createEnv(env), functions, classes, currentClass, depth);
          if (res) {
            if (res.type === 'break') break;
            if (res.type === 'continue') continue;
            if (res.type === 'return') return res;
          }
        } while (await this.evalExpr(stmt.test, env, functions, classes, currentClass));
        return null;
      }

      case 'ForStmt': {
        const loopEnv = this.createEnv(env);
        if (stmt.init) {
          if (stmt.init.type === 'VarDecl') {
            await this.execVarDecl(stmt.init, loopEnv, functions, classes, currentClass);
          } else {
            await this.evalExpr(stmt.init, loopEnv, functions, classes, currentClass);
          }
        }
        while (true) {
          await this.tick(stmt.line);
          if (stmt.test) {
            const ok = await this.evalExpr(stmt.test, loopEnv, functions, classes, currentClass);
            if (!ok) break;
          }
          const res = await this.execStmt(stmt.body, this.createEnv(loopEnv), functions, classes, currentClass, depth);
          if (res) {
            if (res.type === 'break') break;
            if (res.type === 'return') return res;
          }
          if (stmt.update) await this.evalExpr(stmt.update, loopEnv, functions, classes, currentClass);
        }
        return null;
      }

      case 'RangeForStmt': {
        const iterVal = await this.evalExpr(stmt.iterable, env, functions, classes, currentClass);
        if (!Array.isArray(iterVal)) {
          throw new CppRuntimeError('El contenedor no es iterable en el bucle for por rango', stmt.line);
        }
        for (let i = 0; i < iterVal.length; i++) {
          await this.tick(stmt.line);
          const itemEnv = this.createEnv(env);
          if (stmt.itemType.isRef) {
            const refCell: MemoryCell =
              iterVal[i] && typeof iterVal[i] === 'object' && 'value' in iterVal[i]
                ? (iterVal[i] as MemoryCell)
                : {
                    get value(): RuntimeValue {
                      return iterVal[i];
                    },
                    set value(v: RuntimeValue) {
                      iterVal[i] = v;
                    },
                    isConst: false
                  };
            itemEnv.vars.set(stmt.itemName, refCell);
          } else {
            const raw =
              iterVal[i] && typeof iterVal[i] === 'object' && 'value' in iterVal[i]
                ? (iterVal[i] as MemoryCell).value
                : iterVal[i];
            this.defineCell(itemEnv, stmt.itemName, raw, stmt.itemType.isConst, stmt.itemType);
          }
          const res = await this.execStmt(stmt.body, itemEnv, functions, classes, currentClass, depth);
          if (res) {
            if (res.type === 'break') break;
            if (res.type === 'return') return res;
          }
        }
        return null;
      }

      case 'SwitchStmt': {
        const disc = await this.evalExpr(stmt.discriminant, env, functions, classes, currentClass);
        let matched = false;
        const switchEnv = this.createEnv(env);
        for (const c of stmt.cases) {
          if (!matched && c.test !== null) {
            const cVal = await this.evalExpr(c.test, switchEnv, functions, classes, currentClass);
            if (cVal === disc) matched = true;
          } else if (!matched && c.test === null) {
            matched = true;
          }
          if (matched) {
            for (const s of c.stmts) {
              const res = await this.execStmt(s, switchEnv, functions, classes, currentClass, depth);
              if (res) {
                if (res.type === 'break') return null;
                return res;
              }
            }
          }
        }
        return null;
      }

      case 'ReturnStmt': {
        const val = stmt.argument
          ? await this.evalExpr(stmt.argument, env, functions, classes, currentClass)
          : undefined;
        return { type: 'return', value: val };
      }

      case 'BreakStmt':
        return { type: 'break' };

      case 'ContinueStmt':
        return { type: 'continue' };
    }
  }

  private async invokeFunction(
    funcDecl: FuncDeclNode,
    argNodes: ExprNode[],
    callerEnv: Environment,
    functions: Map<string, FuncDeclNode[]>,
    classes: Map<string, ClassDeclNode>,
    currentClass: string | null,
    depth: number
  ): Promise<RuntimeValue> {
    if (depth > this.maxCallDepth) {
      throw new CppRuntimeError(`Desbordamiento de pila de llamadas (máximo ${this.maxCallDepth})`, funcDecl.line);
    }
    const fnEnv = this.createEnv(this.getRootEnv(callerEnv));

    for (let i = 0; i < funcDecl.params.length; i++) {
      const p = funcDecl.params[i];
      if (i < argNodes.length) {
        if (p.paramType.isRef) {
          const cell = await this.resolveLValueCell(argNodes[i], callerEnv, functions, classes, currentClass);
          fnEnv.vars.set(p.name, cell);
        } else {
          const val = await this.evalExpr(argNodes[i], callerEnv, functions, classes, currentClass);
          this.defineCell(fnEnv, p.name, this.coerceValue(val, p.paramType), p.paramType.isConst, p.paramType);
        }
      } else if (p.defaultVal) {
        const val = await this.evalExpr(p.defaultVal, fnEnv, functions, classes, currentClass);
        this.defineCell(fnEnv, p.name, this.coerceValue(val, p.paramType), p.paramType.isConst, p.paramType);
      } else {
        throw new CppRuntimeError(`Faltan argumentos al invocar '${funcDecl.name}'`, funcDecl.line);
      }
    }

    const res = await this.execBlock(funcDecl.body, fnEnv, functions, classes, currentClass, depth + 1);
    return res && res.type === 'return' ? res.value : undefined;
  }

  private async invokeMethod(
    methodDecl: MethodDecl | ConstructorDecl,
    instance: ClassInstance,
    argNodes: ExprNode[],
    callerEnv: Environment,
    functions: Map<string, FuncDeclNode[]>,
    classes: Map<string, ClassDeclNode>,
    depth: number
  ): Promise<RuntimeValue> {
    if (depth > this.maxCallDepth) {
      throw new CppRuntimeError('Desbordamiento de pila en método', methodDecl.line);
    }
    const mEnv = this.createEnv(this.getRootEnv(callerEnv));
    const thisPtr: PointerValue = { __ptr: true, cell: { value: instance, isConst: true } };
    this.defineCell(mEnv, 'this', thisPtr, true);

    for (let i = 0; i < methodDecl.params.length; i++) {
      const p = methodDecl.params[i];
      if (i < argNodes.length) {
        if (p.paramType.isRef) {
          const cell = await this.resolveLValueCell(argNodes[i], callerEnv, functions, classes, instance.__class);
          mEnv.vars.set(p.name, cell);
        } else {
          const val = await this.evalExpr(argNodes[i], callerEnv, functions, classes, instance.__class);
          this.defineCell(mEnv, p.name, this.coerceValue(val, p.paramType), p.paramType.isConst, p.paramType);
        }
      } else if (p.defaultVal) {
        const val = await this.evalExpr(p.defaultVal, mEnv, functions, classes, instance.__class);
        this.defineCell(mEnv, p.name, this.coerceValue(val, p.paramType), p.paramType.isConst, p.paramType);
      }
    }

    const res = await this.execBlock(methodDecl.body, mEnv, functions, classes, instance.__class, depth + 1);
    return res && res.type === 'return' ? res.value : undefined;
  }

  private getRootEnv(env: Environment): Environment {
    let cur = env;
    while (cur.parent) cur = cur.parent;
    return cur;
  }

  private async nextCinToken(): Promise<string> {
    while (this.cinBuffer.length === 0) {
      const line = await this.io.readLine();
      if (this.aborted) throw new CppRuntimeError('Ejecución detenida durante lectura de entrada', 1);
      const parts = line.trim().split(/\s+/).filter(Boolean);
      this.cinBuffer.push(...parts);
    }
    return this.cinBuffer.shift() ?? '';
  }

  private async evalExpr(
    node: ExprNode,
    env: Environment,
    functions: Map<string, FuncDeclNode[]>,
    classes: Map<string, ClassDeclNode>,
    currentClass: string | null
  ): Promise<RuntimeValue> {
    await this.tick(node.line);

    switch (node.type) {
      case 'Literal':
        return node.value;

      case 'ThisExpr':
        return this.lookupCell(env, 'this', node.line).value;

      case 'Ident': {
        try {
          return this.lookupCell(env, node.name, node.line).value;
        } catch (err) {
          try {
            const thisCell = this.lookupCell(env, 'this', node.line);
            const inst = thisCell.value?.cell?.value as ClassInstance | undefined;
            if (inst && inst.fields.has(node.name)) {
              return inst.fields.get(node.name)!.cell.value;
            }
          } catch {
            // fall through to original error
          }
          throw err;
        }
      }

      case 'CastExpr': {
        const v = await this.evalExpr(node.argument, env, functions, classes, currentClass);
        return this.coerceValue(v, node.targetType);
      }

      case 'UnaryExpr': {
        if (node.op === '&') {
          const cell = await this.resolveLValueCell(node.argument, env, functions, classes, currentClass);
          const ptr: PointerValue = { __ptr: true, cell };
          return ptr;
        }
        if (node.op === '*') {
          const ptr = (await this.evalExpr(node.argument, env, functions, classes, currentClass)) as PointerValue | null;
          if (!ptr || !ptr.__ptr) throw new CppRuntimeError('Desreferencia inválida', node.line);
          return ptr.cell.value;
        }
        if (node.op === '++' || node.op === '--') {
          const cell = await this.resolveLValueCell(node.argument, env, functions, classes, currentClass);
          if (cell.isConst) throw new CppRuntimeError('No se puede modificar una constante', node.line);
          const oldVal = Number(cell.value);
          const newVal = node.op === '++' ? oldVal + 1 : oldVal - 1;
          cell.value = newVal;
          return node.prefix ? newVal : oldVal;
        }
        const val = await this.evalExpr(node.argument, env, functions, classes, currentClass);
        if (node.op === '+') return +val;
        if (node.op === '-') return -val;
        if (node.op === '!') return !val;
        if (node.op === '~') return ~val;
        return val;
      }

      case 'AssignExpr': {
        const cell = await this.resolveLValueCell(node.left, env, functions, classes, currentClass);
        if (cell.isConst) throw new CppRuntimeError('Asignación a variable const', node.line);
        const rVal = await this.evalExpr(node.right, env, functions, classes, currentClass);
        if (node.op === '=') cell.value = this.coerceValue(rVal, cell.varType);
        else if (node.op === '+=') cell.value = this.coerceValue(cell.value + rVal, cell.varType);
        else if (node.op === '-=') cell.value = this.coerceValue(cell.value - rVal, cell.varType);
        else if (node.op === '*=') cell.value = this.coerceValue(cell.value * rVal, cell.varType);
        else if (node.op === '/=') {
          if (rVal === 0) throw new CppRuntimeError('División por cero', node.line);
          cell.value = this.coerceValue(cell.value / rVal, cell.varType);
        } else if (node.op === '%=') {
          if (rVal === 0) throw new CppRuntimeError('Módulo por cero', node.line);
          cell.value = cell.value % rVal;
        }
        return cell.value;
      }

      case 'TernaryExpr': {
        const c = await this.evalExpr(node.cond, env, functions, classes, currentClass);
        return c
          ? this.evalExpr(node.consequent, env, functions, classes, currentClass)
          : this.evalExpr(node.alternate, env, functions, classes, currentClass);
      }

      case 'BinaryExpr': {
        if (node.op === '<<') {
          const leftVal = await this.evalExpr(node.left, env, functions, classes, currentClass);
          if (leftVal && leftVal.kind === 'cout') {
            const rightVal = await this.evalExpr(node.right, env, functions, classes, currentClass);
            if (rightVal && rightVal.kind === 'manip') return leftVal;
            this.io.write(String(rightVal));
            return leftVal;
          }
          const rightVal = await this.evalExpr(node.right, env, functions, classes, currentClass);
          return leftVal << rightVal;
        }

        if (node.op === '>>') {
          const leftVal = await this.evalExpr(node.left, env, functions, classes, currentClass);
          if (leftVal && leftVal.kind === 'cin') {
            const targetCell = await this.resolveLValueCell(node.right, env, functions, classes, currentClass);
            const rawToken = await this.nextCinToken();
            const base = targetCell.varType?.baseName;
            if (base === 'string') targetCell.value = rawToken;
            else if (base === 'char') targetCell.value = rawToken[0] || '\0';
            else if (base === 'bool') targetCell.value = rawToken !== '0' && rawToken !== 'false';
            else {
              const num = Number(rawToken);
              targetCell.value = Number.isNaN(num) ? 0 : this.coerceValue(num, targetCell.varType);
            }
            return leftVal;
          }
          const rightVal = await this.evalExpr(node.right, env, functions, classes, currentClass);
          return leftVal >> rightVal;
        }

        if (node.op === '&&') {
          const l = await this.evalExpr(node.left, env, functions, classes, currentClass);
          if (!l) return false;
          return Boolean(await this.evalExpr(node.right, env, functions, classes, currentClass));
        }

        if (node.op === '||') {
          const l = await this.evalExpr(node.left, env, functions, classes, currentClass);
          if (l) return true;
          return Boolean(await this.evalExpr(node.right, env, functions, classes, currentClass));
        }

        const l = await this.evalExpr(node.left, env, functions, classes, currentClass);
        const r = await this.evalExpr(node.right, env, functions, classes, currentClass);

        switch (node.op) {
          case '+':
            return l + r;
          case '-':
            return l - r;
          case '*':
            return l * r;
          case '/':
            if (r === 0) throw new CppRuntimeError('División por cero', node.line);
            return Number.isInteger(l) && Number.isInteger(r) ? Math.trunc(l / r) : l / r;
          case '%':
            if (r === 0) throw new CppRuntimeError('Módulo por cero', node.line);
            return l % r;
          case '==':
            return l === r;
          case '!=':
            return l !== r;
          case '<':
            return l < r;
          case '>':
            return l > r;
          case '<=':
            return l <= r;
          case '>=':
            return l >= r;
          case '&':
            return l & r;
          case '|':
            return l | r;
          case '^':
            return l ^ r;
          default:
            throw new CppRuntimeError(`Operador no soportado: ${node.op}`, node.line);
        }
      }

      case 'IndexExpr': {
        const container = await this.evalExpr(node.object, env, functions, classes, currentClass);
        const idx = Number(await this.evalExpr(node.index, env, functions, classes, currentClass));
        if (Array.isArray(container)) {
          if (idx < 0 || idx >= container.length) {
            throw new CppRuntimeError(`Índice fuera de rango: ${idx}`, node.line);
          }
          const item = container[idx];
          return item && typeof item === 'object' && 'value' in item ? (item as MemoryCell).value : item;
        }
        if (typeof container === 'string') return container[idx];
        throw new CppRuntimeError('El objeto no soporta indexación []', node.line);
      }

      case 'MemberExpr': {
        let obj = await this.evalExpr(node.object, env, functions, classes, currentClass);
        if (node.arrow) {
          if (!obj || !obj.__ptr) throw new CppRuntimeError('Operador -> sobre puntero nulo', node.line);
          obj = (obj as PointerValue).cell.value;
        }
        if (obj && obj.__class) {
          const inst = obj as ClassInstance;
          const entry = inst.fields.get(node.property);
          if (!entry) throw new CppRuntimeError(`Atributo '${node.property}' no encontrado`, node.line);
          if (entry.access === 'private' && currentClass !== inst.__class) {
            throw new CppRuntimeError(`Acceso denegado: '${node.property}' es privado`, node.line);
          }
          return entry.cell.value;
        }
        throw new CppRuntimeError(`Acceso a propiedad '${node.property}' inválido`, node.line);
      }

      case 'CallExpr': {
        if (node.callee.type === 'MemberExpr') {
          let target = await this.evalExpr(node.callee.object, env, functions, classes, currentClass);
          if (node.callee.arrow) {
            if (!target || !target.__ptr) throw new CppRuntimeError('Puntero nulo en llamada a método', node.line);
            target = (target as PointerValue).cell.value;
          }
          const mName = node.callee.property;

          if (target && target.__class) {
            const inst = target as ClassInstance;
            const method = inst.decl.methods.find((m) => m.name === mName && m.params.length === node.args.length);
            if (!method) throw new CppRuntimeError(`Método '${mName}' no encontrado en ${inst.__class}`, node.line);
            if (method.access === 'private' && currentClass !== inst.__class) {
              throw new CppRuntimeError(`El método '${mName}' es privado en ${inst.__class}`, node.line);
            }
            return this.invokeMethod(method, inst, node.args, env, functions, classes, 1);
          }

          if (Array.isArray(target)) {
            if (mName === 'push_back') {
              const v = await this.evalExpr(node.args[0], env, functions, classes, currentClass);
              target.push(v);
              return undefined;
            }
            if (mName === 'pop_back') {
              target.pop();
              return undefined;
            }
            if (mName === 'size') return target.length;
            if (mName === 'empty') return target.length === 0;
            if (mName === 'clear') {
              target.length = 0;
              return undefined;
            }
            if (mName === 'front') return target[0];
            if (mName === 'back') return target[target.length - 1];
            if (mName === 'begin') {
              const iter: VectorIterator = { __iter: target, pos: 0 };
              return iter;
            }
            if (mName === 'end') {
              const iter: VectorIterator = { __iter: target, pos: target.length };
              return iter;
            }
          }

          if (typeof target === 'string') {
            if (mName === 'length' || mName === 'size') return target.length;
            if (mName === 'empty') return target.length === 0;
            if (mName === 'substr') {
              const start = Number(await this.evalExpr(node.args[0], env, functions, classes, currentClass));
              const len = node.args[1]
                ? Number(await this.evalExpr(node.args[1], env, functions, classes, currentClass))
                : undefined;
              return target.substr(start, len);
            }
          }
        }

        if (node.callee.type === 'Ident') {
          const fnName = node.callee.name.replace(/^std::/, '');

          if (fnName === 'getline') {
            const targetCell = await this.resolveLValueCell(node.args[1], env, functions, classes, currentClass);
            if (this.cinBuffer.length > 0) {
              targetCell.value = this.cinBuffer.join(' ');
              this.cinBuffer = [];
            } else {
              targetCell.value = await this.io.readLine();
            }
            return undefined;
          }

          if (fnName === 'sort') {
            const first = (await this.evalExpr(node.args[0], env, functions, classes, currentClass)) as VectorIterator | null;
            if (first && first.__iter) {
              first.__iter.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
            }
            return undefined;
          }

          if (fnName === 'reverse') {
            const first = (await this.evalExpr(node.args[0], env, functions, classes, currentClass)) as VectorIterator | null;
            if (first && first.__iter) first.__iter.reverse();
            return undefined;
          }

          const mathMap: Record<string, (...args: number[]) => number> = {
            sqrt: Math.sqrt,
            pow: Math.pow,
            abs: Math.abs,
            fabs: Math.abs,
            sin: Math.sin,
            cos: Math.cos,
            tan: Math.tan,
            log: Math.log,
            exp: Math.exp,
            floor: Math.floor,
            ceil: Math.ceil,
            round: Math.round,
            min: Math.min,
            max: Math.max
          };
          if (Object.prototype.hasOwnProperty.call(mathMap, fnName)) {
            const vals: number[] = [];
            for (const a of node.args) {
              vals.push(Number(await this.evalExpr(a, env, functions, classes, currentClass)));
            }
            return mathMap[fnName](...vals);
          }

          const candidates = functions.get(fnName) ?? functions.get(node.callee.name);
          if (candidates && candidates.length > 0) {
            const chosen = candidates.find((f) => f.params.length === node.args.length) ?? candidates[0];
            return this.invokeFunction(chosen, node.args, env, functions, classes, currentClass, 1);
          }

          try {
            const thisCell = this.lookupCell(env, 'this', node.line);
            const inst = thisCell.value?.cell?.value as ClassInstance | undefined;
            if (inst && inst.__class) {
              const m = inst.decl.methods.find((x) => x.name === fnName && x.params.length === node.args.length);
              if (m) return this.invokeMethod(m, inst, node.args, env, functions, classes, 1);
            }
          } catch {
            // fall through to runtime error
          }

          throw new CppRuntimeError(`Función no definida: '${fnName}'`, node.line);
        }

        throw new CppRuntimeError('Llamada a función inválida', node.line);
      }
    }
  }
}
