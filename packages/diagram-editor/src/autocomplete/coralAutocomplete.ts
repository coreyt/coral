import { editionAdmits0224, editionAdmitsUserSymbols029 } from '@coral-viz/language';
import { notationRegistry, type NotationVocabulary } from '@coral-viz/render';
import type {
  AutocompleteItem,
  AutocompleteRequest,
  AutocompleteResult,
} from '@coral-viz/viz';

export const SUPPORTED_CORAL_EDITIONS = [
  '0.2.24',
  '0.2.21',
  '0.2.17',
  '0.2.14',
  '0.2.9',
  '0.2.8',
] as const;

export interface CoralAutocompleteOptions {
  /** Fallback notation ID when `@diagram` is omitted from the source. */
  fallbackNotation?: string;
  /** Fallback edition when `@coralVersion` is omitted from the source (defaults to `'0.2.24'`). */
  fallbackEdition?: string;
}

const DEFAULT_EDITION = '0.2.24';

const NON_NODE_BLOCK_HEADS = new Set([
  'attributes',
  'operations',
  'columns',
  'literals',
  'behaviors',
  'style',
  'theme',
  'layout',
  'metadata',
]);

const RESERVED_LINE_STARTERS = new Set([
  ...NON_NODE_BLOCK_HEADS,
  'note',
  'activation',
  'alt',
  'opt',
  'loop',
  'par',
  'break',
  'critical',
  'participants',
  'ref',
  'else',
  'end',
  'entry',
  'do',
  'exit',
]);

const RESERVED_TYPE_KEYWORDS = new Set([
  'alt',
  'opt',
  'loop',
  'par',
  'break',
  'critical',
  'ref',
  'activation',
  'note',
  'as',
  'on',
]);

const CROWS_FOOT_CONNECTOR =
  '(?:\\|\\||\\|o|o\\||\\}\\||\\}o)(?:--|\\.\\.|\\-\\.\\-)(?:\\|\\||o\\||\\|o|\\|\\{|o\\{)';

// Unspaced-safe connectors (never collide with hyphenated identifiers like `foo-order` or `data-engineering`).
const UNSPACED_CONNECTOR_CORE =
  `(?:${CROWS_FOOT_CONNECTOR}`
  + '|<-{1,6}>?'
  + '|(?:-\\.-{1,4}|-{1,6})(?:#\\|>|\\|#>|\\|>#|#<>|<#>|<>#|\\|>|<>|#>|>#|>>|>)'
  + '|-{2,6})';

// Marker-ended connectors like `-o`, `-|`, `-{` require whitespace delimiters so `foo-order` never matches.
const SPACED_ONLY_CONNECTOR_CORE =
  '(?:(?:-\\.-{1,4}|-{1,6})(?:#o|o#|\\||o|\\{))';

const UNSPACED_ENDED_CONNECTOR_CORE =
  `(?:${CROWS_FOOT_CONNECTOR}`
  + '|<-{1,6}>?'
  + '|(?:-\\.-{1,4}|-{1,6})(?:#\\|>|\\|#>|\\|>#|#<>|<#>|<>#|\\|>|<>|#>|>#|>>|>))';

const CONNECTOR_ON_LINE_RE = new RegExp(
  `${UNSPACED_CONNECTOR_CORE}|(?:^|\\s)${SPACED_ONLY_CONNECTOR_CORE}(?=\\s|$)`,
);
const AFTER_CONNECTOR_WITH_SPACE_RE = new RegExp(
  `^(?:.*\\S\\s*)${UNSPACED_CONNECTOR_CORE}\\s+([A-Za-z0-9_.-]*)$|^(?:.*\\S\\s+)${SPACED_ONLY_CONNECTOR_CORE}\\s+([A-Za-z0-9_.-]*)$`,
);
const AFTER_ENDED_CONNECTOR_NO_SPACE_RE = new RegExp(
  `^(?:.*\\S\\s*)${UNSPACED_ENDED_CONNECTOR_CORE}$|^(?:.*\\S\\s+)${SPACED_ONLY_CONNECTOR_CORE}$`,
);

interface LineScan {
  inComment: boolean;
  inString: '"' | "'" | null;
  lastOpenBracket: number;
  unquoted: string;
}

interface BracketEntry {
  raw: string;
  hasColon: boolean;
  key?: string;
  valueRaw?: string;
  valueQuote?: '"' | "'";
  valuePrefix?: string;
  valueUnclosed?: boolean;
  valueClosedText?: string;
}

function isInsideBlockComment(source: string, offset: number): boolean {
  let inBlock = false;
  let inString: '"' | "'" | null = null;
  let inLineComment = false;
  for (let i = 0; i < offset; i++) {
    const ch = source[i];
    const next = source[i + 1];
    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlock) {
      if (ch === '*' && next === '/') {
        inBlock = false;
        i += 1;
      }
      continue;
    }
    if (inString) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === inString) {
        inString = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
    } else if (ch === '/' && next === '/') {
      inLineComment = true;
      i += 1;
    } else if (ch === '/' && next === '*') {
      inBlock = true;
      i += 1;
    }
  }
  return inBlock;
}

function scanLineBeforeCaret(lineBeforeCaret: string): LineScan {
  let inString: '"' | "'" | null = null;
  let lastOpenBracket = -1;
  let bracketDepth = 0;
  let unquoted = '';

  for (let i = 0; i < lineBeforeCaret.length; i++) {
    const ch = lineBeforeCaret[i];
    const next = lineBeforeCaret[i + 1];
    if (inString) {
      unquoted += ' ';
      if (ch === '\\' && i + 1 < lineBeforeCaret.length) {
        unquoted += ' ';
        i += 1;
      } else if (ch === inString) {
        inString = null;
      }
      continue;
    }
    if (ch === '/' && next === '/') {
      return { inComment: true, inString: null, lastOpenBracket, unquoted };
    }
    if (ch === '#') {
      const before = lineBeforeCaret.slice(0, i);
      const startsLine = /^\s*$/.test(before);
      const afterWhitespaceOutsideBracket = bracketDepth === 0 && /\s$/.test(before);
      if (startsLine || afterWhitespaceOutsideBracket) {
        return { inComment: true, inString: null, lastOpenBracket, unquoted };
      }
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
      unquoted += ' ';
      continue;
    }
    if (ch === '[') {
      bracketDepth += 1;
      lastOpenBracket = i;
    } else if (ch === ']' && bracketDepth > 0) {
      bracketDepth -= 1;
      if (bracketDepth === 0) lastOpenBracket = -1;
    }
    unquoted += ch;
  }

  return { inComment: false, inString, lastOpenBracket, unquoted };
}

function stripLineComment(line: string): string {
  let inString: '"' | "'" | null = null;
  let bracketDepth = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const next = line[i + 1];
    if (inString) {
      if (ch === '\\') i += 1;
      else if (ch === inString) inString = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
      continue;
    }
    if (ch === '/' && next === '/') return line.slice(0, i);
    if (ch === '#') {
      const before = line.slice(0, i);
      if (/^\s*$/.test(before) || (bracketDepth === 0 && /\s$/.test(before))) {
        return line.slice(0, i);
      }
    }
    if (ch === '[') bracketDepth += 1;
    else if (ch === ']' && bracketDepth > 0) bracketDepth -= 1;
  }
  return line;
}

function unquoteForSyntax(line: string): string {
  let inString: '"' | "'" | null = null;
  let out = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inString) {
      out += ' ';
      if (ch === '\\' && i + 1 < line.length) {
        out += ' ';
        i += 1;
      } else if (ch === inString) {
        inString = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
      out += ' ';
      continue;
    }
    out += ch;
  }
  return out;
}

function countBraces(unquotedLine: string): { open: number; close: number } {
  let open = 0;
  let close = 0;
  for (let i = 0; i < unquotedLine.length; i++) {
    if (unquotedLine[i] === '{') open += 1;
    else if (unquotedLine[i] === '}') close += 1;
  }
  return { open, close };
}

function stripBlockCommentsFromLine(line: string, inBlockComment: boolean): { text: string; inBlockComment: boolean } {
  let inBlock = inBlockComment;
  let inString: '"' | "'" | null = null;
  let out = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const next = line[i + 1];
    if (inBlock) {
      if (ch === '*' && next === '/') {
        inBlock = false;
        i += 1;
      }
      continue;
    }
    if (inString) {
      out += ch;
      if (ch === '\\' && i + 1 < line.length) {
        out += line[i + 1];
        i += 1;
      } else if (ch === inString) {
        inString = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
      out += ch;
    } else if (ch === '/' && next === '*') {
      inBlock = true;
      i += 1;
    } else if (ch === '/' && next === '/') {
      break;
    } else {
      out += ch;
    }
  }
  return { text: out, inBlockComment: inBlock };
}

function parseHeaderContext(
  source: string,
  options?: CoralAutocompleteOptions,
): { notation: string; edition: string; hasExplicitEdition: boolean } {
  let notation: string | undefined;
  let edition: string | undefined;
  let inBlockComment = false;
  let symbolBlockDepth = 0;
  let inTripleQuote = false;

  for (const rawLine of source.split('\n')) {
    if (inTripleQuote) {
      if (rawLine.trim() === '"""') inTripleQuote = false;
      continue;
    }

    const blockStripped = stripBlockCommentsFromLine(rawLine, inBlockComment);
    inBlockComment = blockStripped.inBlockComment;
    const stripped = stripLineComment(blockStripped.text);
    const trimmed = stripped.trim();

    if (symbolBlockDepth > 0) {
      if (/^artwork\b.*"""\s*$/.test(trimmed)) {
        inTripleQuote = true;
        continue;
      }
      const { open, close } = countBraces(unquoteForSyntax(stripped));
      symbolBlockDepth = Math.max(0, symbolBlockDepth + open - close);
      continue;
    }

    if (!trimmed) continue;

    if (!trimmed.startsWith('@')) {
      // First body statement reached: stop scanning header directives.
      break;
    }

    if (/^@symbol\b/.test(trimmed)) {
      const { open, close } = countBraces(unquoteForSyntax(stripped));
      if (open > close) symbolBlockDepth = open - close;
      continue;
    }

    if (!notation) {
      const diagMatch = /^@diagram\s+([a-z0-9-]+)\b/i.exec(trimmed);
      if (diagMatch && notationRegistry.has(diagMatch[1])) {
        notation = diagMatch[1];
      }
    }
    if (!edition) {
      const verMatch = /^@coralVersion\s+(?:["']([^"']+)["']|([0-9.]+))/.exec(trimmed);
      if (verMatch) {
        edition = verMatch[1] ?? verMatch[2];
      }
    }
  }

  const resolvedNotation = notation
    ?? (options?.fallbackNotation && notationRegistry.has(options.fallbackNotation)
      ? options.fallbackNotation
      : 'flowchart');
  const resolvedEdition = edition ?? options?.fallbackEdition ?? DEFAULT_EDITION;
  return { notation: resolvedNotation, edition: resolvedEdition, hasExplicitEdition: edition !== undefined };
}

function extractLocalSymbols(source: string): string[] {
  const symbols = new Set<string>();
  let inBlockComment = false;
  let inTripleQuote = false;

  for (const rawLine of source.split('\n')) {
    if (inTripleQuote) {
      if (rawLine.trim() === '"""') inTripleQuote = false;
      continue;
    }
    const blockStripped = stripBlockCommentsFromLine(rawLine, inBlockComment);
    inBlockComment = blockStripped.inBlockComment;
    const line = stripLineComment(blockStripped.text);
    const trimmed = line.trim();
    if (/^artwork\b.*"""\s*$/.test(trimmed)) {
      inTripleQuote = true;
      continue;
    }
    const match = /^\s*@symbol\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{/.exec(line);
    if (match) {
      symbols.add(`local.${match[1]}`);
    }
  }
  return [...symbols].sort();
}

function isNonNodeBlockStart(trimmedLine: string): boolean {
  if (/^@symbol\b/.test(trimmedLine)) return true;
  const head = /^([A-Za-z_][A-Za-z0-9_-]*)\b/.exec(trimmedLine)?.[1];
  return head !== undefined && NON_NODE_BLOCK_HEADS.has(head);
}

function isInsideNonNodeBlock(source: string, offset: number): boolean {
  const prefix = source.slice(0, offset);
  const lines = prefix.split('\n');
  let skippedDepth = 0;
  let inBlockComment = false;
  let inTripleQuote = false;
  for (let i = 0; i < lines.length - 1; i++) {
    if (inTripleQuote) {
      if (lines[i].trim() === '"""') inTripleQuote = false;
      continue;
    }
    const blockStripped = stripBlockCommentsFromLine(lines[i], inBlockComment);
    inBlockComment = blockStripped.inBlockComment;
    const stripped = stripLineComment(blockStripped.text);
    const trimmed = stripped.trim();
    if (skippedDepth > 0 && /^artwork\b.*"""\s*$/.test(trimmed)) {
      inTripleQuote = true;
      continue;
    }
    const unquoted = unquoteForSyntax(stripped);
    const { open, close } = countBraces(unquoted);
    if (skippedDepth > 0) {
      skippedDepth = Math.max(0, skippedDepth + open - close);
    } else if (open > close && isNonNodeBlockStart(trimmed)) {
      skippedDepth = open - close;
    }
  }
  return skippedDepth > 0 || inTripleQuote;
}

function extractDeclaredNodeIds(source: string, edition = DEFAULT_EDITION): string[] {
  const ids = new Set<string>();
  const admits0224 = editionAdmits0224(edition);
  let skippedDepth = 0;
  let inBlockComment = false;
  let inTripleQuote = false;

  for (const rawLine of source.split('\n')) {
    if (inTripleQuote) {
      if (rawLine.trim() === '"""') inTripleQuote = false;
      continue;
    }
    const blockStripped = stripBlockCommentsFromLine(rawLine, inBlockComment);
    inBlockComment = blockStripped.inBlockComment;
    const stripped = stripLineComment(blockStripped.text);
    const trimmed = stripped.trim();
    const unquoted = unquoteForSyntax(stripped);
    const { open, close } = countBraces(unquoted);

    if (skippedDepth > 0) {
      if (/^artwork\b.*"""\s*$/.test(trimmed)) {
        inTripleQuote = true;
        continue;
      }
      skippedDepth = Math.max(0, skippedDepth + open - close);
      continue;
    }
    if (!trimmed) continue;
    if (open > close && isNonNodeBlockStart(trimmed)) {
      skippedDepth = open - close;
      continue;
    }
    if (trimmed.startsWith('@') || trimmed.startsWith('}')) continue;
    if (CONNECTOR_ON_LINE_RE.test(unquoted)) continue;

    // Legacy type-first syntax: `service "API" as api`
    const legacyMatch = /^([A-Za-z_][A-Za-z0-9_-]*)\s+["'][^"']*["']\s+as\s+([A-Za-z_][A-Za-z0-9_-]*)\b/.exec(trimmed);
    if (legacyMatch && !RESERVED_LINE_STARTERS.has(legacyMatch[1])) {
      ids.add(legacyMatch[2]);
      continue;
    }

    // Coral 0.2.8+ identifier-first syntax: `api service ...` or `api = service ...`
    // Requires explicit `=` or whitespace between ID and type word so standalone words never split.
    const declMatch = /^([A-Za-z_][A-Za-z0-9_-]*)(?:\s*=\s*|\s+)([A-Za-z_][A-Za-z0-9_-]*)\b/.exec(trimmed);
    if (
      declMatch
      && !RESERVED_LINE_STARTERS.has(declMatch[1])
      && !RESERVED_TYPE_KEYWORDS.has(declMatch[2])
    ) {
      ids.add(declMatch[1]);
      continue;
    }

    // Coral 0.2.24+ concise shorthand node declarations: `vpc`, `vpc [provider: "aws"]`,
    // `service as "API"`, `vpc label above`, `vpc @ (10, 20)`, `vpc pinned`, `vpc {`.
    if (admits0224) {
      const shorthandMatch = /^([A-Za-z_][A-Za-z0-9_]*)(?:\s*(?:$|\[|\{|@)|(?:\s+as\s+["']|\s+label\s+(?:above|below|left|right|center)\b|\s+pinned\b))/.exec(trimmed);
      if (
        shorthandMatch
        && !RESERVED_LINE_STARTERS.has(shorthandMatch[1])
        && !NON_NODE_BLOCK_HEADS.has(shorthandMatch[1])
      ) {
        ids.add(shorthandMatch[1]);
      }
    }
  }

  return [...ids].sort();
}

function parseBracketEntry(raw: string): BracketEntry {
  let i = 0;
  while (i < raw.length && (raw[i] === ' ' || raw[i] === '\t')) i += 1;
  const keyStart = i;
  while (i < raw.length && /[A-Za-z0-9_-]/.test(raw[i])) i += 1;
  const keyEnd = i;
  while (i < raw.length && (raw[i] === ' ' || raw[i] === '\t')) i += 1;

  if (keyEnd > keyStart && raw[i] === ':') {
    const key = raw.slice(keyStart, keyEnd);
    const valueRaw = raw.slice(i + 1);
    let j = 0;
    while (j < valueRaw.length && (valueRaw[j] === ' ' || valueRaw[j] === '\t')) j += 1;

    if (j < valueRaw.length && (valueRaw[j] === '"' || valueRaw[j] === "'")) {
      const quote = valueRaw[j] as '"' | "'";
      let closedAt = -1;
      for (let k = j + 1; k < valueRaw.length; k++) {
        if (valueRaw[k] === '\\') {
          k += 1;
        } else if (valueRaw[k] === quote) {
          closedAt = k;
          break;
        }
      }
      if (closedAt === -1) {
        return {
          raw,
          hasColon: true,
          key,
          valueRaw,
          valueQuote: quote,
          valuePrefix: valueRaw.slice(j + 1),
          valueUnclosed: true,
        };
      }
      return {
        raw,
        hasColon: true,
        key,
        valueRaw,
        valueQuote: quote,
        valueUnclosed: false,
        valueClosedText: valueRaw.slice(j + 1, closedAt),
      };
    }

    const rest = valueRaw.slice(j);
    const unquotedOnly = /^[A-Za-z0-9_.-]*$/.test(rest);
    return {
      raw,
      hasColon: true,
      key,
      valueRaw,
      ...(unquotedOnly ? { valuePrefix: rest } : {}),
    };
  }

  return { raw, hasColon: false };
}

function parseBracketEntries(insideBracket: string): BracketEntry[] {
  const parts: string[] = [];
  let inString: '"' | "'" | null = null;
  let start = 0;
  for (let i = 0; i < insideBracket.length; i++) {
    const ch = insideBracket[i];
    if (inString) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === inString) {
        inString = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
    } else if (ch === ',') {
      parts.push(insideBracket.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(insideBracket.slice(start));
  return parts.map(parseBracketEntry);
}

function resolveNodeSymbolOnLine(
  lineBeforeBracket: string,
  entries: readonly BracketEntry[],
  vocabulary: NotationVocabulary,
): string | undefined {
  for (const entry of entries) {
    if (entry.key === 'symbol' && entry.valueClosedText !== undefined) {
      return entry.valueClosedText;
    }
  }

  const trimmed = lineBeforeBracket.trim();
  const typeFirst = /^([A-Za-z_][A-Za-z0-9_-]*)\s+["']/.exec(trimmed);
  if (typeFirst && Object.prototype.hasOwnProperty.call(vocabulary.typeWordMap, typeFirst[1])) {
    return vocabulary.typeWordMap[typeFirst[1]];
  }
  const idFirst = /^[A-Za-z_][A-Za-z0-9_-]*(?:\s*=\s*|\s+)([A-Za-z_][A-Za-z0-9_-]*)\b/.exec(trimmed);
  if (idFirst && Object.prototype.hasOwnProperty.call(vocabulary.typeWordMap, idFirst[1])) {
    return vocabulary.typeWordMap[idFirst[1]];
  }
  return undefined;
}

function extendTrailing(value: string, offset: number, charRe: RegExp): number {
  let end = offset;
  while (end < value.length && charRe.test(value[end])) {
    end += 1;
  }
  return end;
}

function scanTrailingQuotedValue(
  value: string,
  offset: number,
  quote: '"' | "'",
): { replaceEnd: number; hasClosingQuote: boolean } {
  let end = offset;
  while (end < value.length) {
    const ch = value[end];
    if (ch === quote) {
      return { replaceEnd: end, hasClosingQuote: true };
    }
    if (ch === '\n' || ch === '\r' || ch === ']') {
      return { replaceEnd: end, hasClosingQuote: false };
    }
    if (ch === '\\' && end + 1 < value.length) {
      end += 2;
      continue;
    }
    end += 1;
  }
  return { replaceEnd: end, hasClosingQuote: false };
}

function scanTrailingExistingQuotedLiteral(value: string, offset: number): number {
  let i = offset;
  while (i < value.length && (value[i] === ' ' || value[i] === '\t')) i += 1;
  const quote = value[i];
  if (quote !== '"' && quote !== "'") return offset;
  for (let j = i + 1; j < value.length; j++) {
    const ch = value[j];
    if (ch === '\\') {
      j += 1;
    } else if (ch === quote) {
      return j + 1;
    } else if (ch === '\n' || ch === '\r' || ch === ']') {
      return offset;
    }
  }
  return offset;
}

function filterByPrefix(candidates: readonly string[], prefix: string): string[] {
  if (!prefix) return [...candidates];
  const lower = prefix.toLowerCase();
  return candidates.filter((candidate) => candidate.toLowerCase().startsWith(lower));
}

function buildQuotedValueResult(
  value: string,
  offset: number,
  quote: '"' | "'" | undefined,
  prefix: string,
  needsLeadingSpace: boolean,
  candidates: readonly string[],
  kind: string,
  detail?: string,
): AutocompleteResult | null {
  const matched = filterByPrefix(candidates, prefix);
  if (matched.length === 0) return null;
  const replaceStart = offset - prefix.length;

  if (quote !== undefined) {
    const { replaceEnd, hasClosingQuote } = scanTrailingQuotedValue(value, offset, quote);
    const items: AutocompleteItem[] = matched.map((label) => ({
      label,
      kind,
      ...(detail ? { detail } : {}),
      insertText: hasClosingQuote ? label : `${label}${quote}`,
    }));
    return { replaceStart, replaceEnd, items };
  }

  const existingLiteralEnd = prefix === '' ? scanTrailingExistingQuotedLiteral(value, offset) : offset;
  const replaceEnd = existingLiteralEnd > offset
    ? existingLiteralEnd
    : extendTrailing(value, offset, /[A-Za-z0-9_.-]/);
  const items: AutocompleteItem[] = matched.map((label) => ({
    label,
    kind,
    ...(detail ? { detail } : {}),
    insertText: `${needsLeadingSpace ? ' ' : ''}"${label}"`,
  }));
  return { replaceStart, replaceEnd, items };
}

function isSimpleIdentifierToken(token: string): boolean {
  for (let i = 0; i < token.length; i++) {
    const code = token.charCodeAt(i);
    const ok = (code >= 65 && code <= 90)
      || (code >= 97 && code <= 122)
      || (code >= 48 && code <= 57)
      || code === 95
      || code === 45;
    if (!ok) return false;
  }
  return true;
}

/**
 * Pure notation- and edition-aware Coral completion provider.
 */
export function getCoralCompletions(
  request: AutocompleteRequest,
  options?: CoralAutocompleteOptions,
): AutocompleteResult | null {
  if (request.language !== 'coral') return null;

  const { value, offset, trigger } = request;
  if (offset < 0 || offset > value.length) return null;
  if (isInsideBlockComment(value, offset)) return null;

  const lineStart = value.lastIndexOf('\n', Math.max(0, offset - 1)) + 1;
  const lineBeforeCaret = value.slice(lineStart, offset);
  const scan = scanLineBeforeCaret(lineBeforeCaret);
  if (scan.inComment) return null;

  // 1. Header: `@diagram <notationId>`
  const diagramHeader = /^\s*@diagram\s+([a-zA-Z0-9-]*)$/.exec(lineBeforeCaret);
  if (diagramHeader && !scan.inString) {
    const prefix = diagramHeader[1];
    const allNotations = notationRegistry.getAll();
    const lower = prefix.toLowerCase();
    const matched = allNotations.filter((n) => n.id.toLowerCase().startsWith(lower));
    if (matched.length === 0) return null;
    return {
      replaceStart: offset - prefix.length,
      replaceEnd: extendTrailing(value, offset, /[A-Za-z0-9-]/),
      items: matched.map((n) => ({ label: n.id, kind: 'notation', detail: n.name })),
    };
  }

  // 2. Header: `@coralVersion "<edition>`
  const versionQuoted = /^\s*@coralVersion\s+(["'])([0-9.]*)$/.exec(lineBeforeCaret);
  if (versionQuoted) {
    const quote = versionQuoted[1] as '"' | "'";
    const prefix = versionQuoted[2];
    return buildQuotedValueResult(
      value,
      offset,
      quote,
      prefix,
      false,
      SUPPORTED_CORAL_EDITIONS,
      'edition',
      'Coral edition',
    );
  }
  if (trigger === 'explicit') {
    const versionUnquoted = /^\s*@coralVersion\s+([0-9.]*)$/.exec(lineBeforeCaret);
    if (versionUnquoted) {
      return buildQuotedValueResult(
        value,
        offset,
        undefined,
        versionUnquoted[1],
        false,
        SUPPORTED_CORAL_EDITIONS,
        'edition',
        'Coral edition',
      );
    }
  }

  const { notation, edition, hasExplicitEdition } = parseHeaderContext(value, options);
  const shorthandEdition = hasExplicitEdition ? edition : (options?.fallbackEdition ?? '0.2.8');
  const vocabulary = notationRegistry.getVocabulary(notation, edition);
  if (!vocabulary) return null;

  // 3. Inside an unclosed `[` bracket on the current line: `symbol:`, `variant:`, or edge `[relation`
  if (scan.lastOpenBracket >= 0) {
    const lineBeforeBracket = lineBeforeCaret.slice(0, scan.lastOpenBracket);
    const unquotedBeforeBracket = scan.unquoted.slice(0, scan.lastOpenBracket);
    const insideBracket = lineBeforeCaret.slice(scan.lastOpenBracket + 1);
    const entries = parseBracketEntries(insideBracket);
    const currentEntry = entries[entries.length - 1];

    // 3a. Quote-aware `symbol:` / `symbol: "` / `symbol: "prefix`
    if (
      currentEntry.hasColon
      && currentEntry.key === 'symbol'
      && currentEntry.valuePrefix !== undefined
      && currentEntry.valueUnclosed !== false
    ) {
      const quote = currentEntry.valueQuote;
      const prefix = currentEntry.valuePrefix;
      const valueRaw = currentEntry.valueRaw ?? '';
      const needsLeadingSpace = quote === undefined && prefix === '' && valueRaw.length === 0;
      const localSymbols = editionAdmitsUserSymbols029(vocabulary.edition)
        ? extractLocalSymbols(value)
        : [];
      const combined = [...new Set([...vocabulary.symbols, ...localSymbols])];
      return buildQuotedValueResult(
        value,
        offset,
        quote,
        prefix,
        needsLeadingSpace,
        combined,
        'symbol',
      );
    }

    // 3b. Quote-aware `variant:` / `variant: "` / `variant: "prefix`
    if (
      currentEntry.hasColon
      && currentEntry.key === 'variant'
      && currentEntry.valuePrefix !== undefined
      && currentEntry.valueUnclosed !== false
    ) {
      const resolvedSymbol = resolveNodeSymbolOnLine(lineBeforeBracket, entries, vocabulary);
      if (!resolvedSymbol) return null;
      const variants = Object.prototype.hasOwnProperty.call(vocabulary.symbolVariants, resolvedSymbol)
        ? vocabulary.symbolVariants[resolvedSymbol]
        : undefined;
      if (!variants || variants.length === 0) return null;
      const quote = currentEntry.valueQuote;
      const prefix = currentEntry.valuePrefix;
      const valueRaw = currentEntry.valueRaw ?? '';
      const needsLeadingSpace = quote === undefined && prefix === '' && valueRaw.length === 0;
      return buildQuotedValueResult(
        value,
        offset,
        quote,
        prefix,
        needsLeadingSpace,
        variants,
        'variant',
        resolvedSymbol,
      );
    }

    // Inside any other string literal inside `[...]` (e.g., `label: "my symbol: "`): suppress.
    if (scan.inString) return null;

    // 3c. Linear bracket relation scan on an edge/connector line: `A -> B [` or `A -> B [prefix`
    if (!currentEntry.hasColon && CONNECTOR_ON_LINE_RE.test(unquotedBeforeBracket)) {
      const hasPriorEntry = entries.slice(0, -1).some((entry) => entry.raw.trim().length > 0);
      if (hasPriorEntry) return null;

      let p = 0;
      while (p < currentEntry.raw.length && (currentEntry.raw[p] === ' ' || currentEntry.raw[p] === '\t')) {
        p += 1;
      }
      const prefix = currentEntry.raw.slice(p);
      if (!isSimpleIdentifierToken(prefix)) return null;

      const matched = filterByPrefix(vocabulary.relations, prefix);
      if (matched.length === 0) return null;
      return {
        replaceStart: offset - prefix.length,
        replaceEnd: extendTrailing(value, offset, /[A-Za-z0-9_-]/),
        items: matched.map((label) => ({
          label,
          kind: 'relation',
          detail: vocabulary.notationId,
        })),
      };
    }

    return null;
  }

  // Outside `@coralVersion`, `symbol:`, and `variant:`, suppress all completions inside string literals.
  if (scan.inString) return null;

  // 4. After connector arrows -> existing node IDs in the document
  const afterArrowSpaced = AFTER_CONNECTOR_WITH_SPACE_RE.exec(scan.unquoted);
  if (afterArrowSpaced) {
    const prefix = afterArrowSpaced[1] ?? afterArrowSpaced[2] ?? '';
    const nodeIds = extractDeclaredNodeIds(value, shorthandEdition);
    const matched = filterByPrefix(nodeIds, prefix);
    if (matched.length === 0) return null;
    return {
      replaceStart: offset - prefix.length,
      replaceEnd: extendTrailing(value, offset, /[A-Za-z0-9_.-]/),
      items: matched.map((label) => ({ label, kind: 'node' })),
    };
  }
  if (AFTER_ENDED_CONNECTOR_NO_SPACE_RE.test(scan.unquoted)) {
    const nodeIds = extractDeclaredNodeIds(value, shorthandEdition);
    if (nodeIds.length === 0) return null;
    return {
      replaceStart: offset,
      replaceEnd: offset,
      items: nodeIds.map((label) => ({ label, insertText: ` ${label}`, kind: 'node' })),
    };
  }

  // 5. Body-line node & container types (excluding `group` in `uml-sequence`)
  if (isInsideNonNodeBlock(value, offset)) return null;

  const containerSet = new Set(vocabulary.containerTypes);
  const bodyTypes = [...new Set([...vocabulary.nodeTypes, ...vocabulary.containerTypes])]
    .filter((typeWord) => !(vocabulary.notationId === 'uml-sequence' && typeWord === 'group'))
    .sort();
  if (bodyTypes.length === 0) return null;

  // Start of body line (`ser`, or empty line on explicit Ctrl+Space)
  const startOfLine = /^\s*([A-Za-z_][A-Za-z0-9_-]*)?$/.exec(lineBeforeCaret);
  if (startOfLine) {
    const prefix = startOfLine[1] ?? '';
    if (trigger === 'auto' && prefix.length < 2) return null;
    const matched = filterByPrefix(bodyTypes, prefix);
    if (matched.length === 0) return null;
    return {
      replaceStart: offset - prefix.length,
      replaceEnd: extendTrailing(value, offset, /[A-Za-z0-9_-]/),
      items: matched.map((label) => ({
        label,
        kind: containerSet.has(label) ? 'container' : 'type',
        detail: vocabulary.typeWordMap[label],
      })),
    };
  }

  // Coral 0.2.8+ `<id> <typePrefix>` or `<id> = <typePrefix>`
  const afterNodeId = /^\s*([A-Za-z_][A-Za-z0-9_-]*)(?:\s*=\s*|\s+)([A-Za-z_][A-Za-z0-9_-]*)?$/.exec(lineBeforeCaret);
  if (afterNodeId && !RESERVED_LINE_STARTERS.has(afterNodeId[1])) {
    const prefix = afterNodeId[2] ?? '';
    if (trigger === 'auto' && prefix.length < 2) return null;
    const matched = filterByPrefix(bodyTypes, prefix);
    if (matched.length === 0) return null;
    return {
      replaceStart: offset - prefix.length,
      replaceEnd: extendTrailing(value, offset, /[A-Za-z0-9_-]/),
      items: matched.map((label) => ({
        label,
        kind: containerSet.has(label) ? 'container' : 'type',
        detail: vocabulary.typeWordMap[label],
      })),
    };
  }

  return null;
}
