import React, {
  Component,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import type { ParseError } from './hooks/useBidirectionalSync.js';

export type SyntaxLanguage = 'coral' | 'mermaid' | 'dot' | 'plain';
export type EditorTheme = 'light' | 'dark';
export type AutocompleteTriggerKind = 'explicit' | 'auto';

export interface AutocompleteItem {
  /** Display label shown in the suggestion list. */
  label: string;
  /** Text inserted when the item is accepted (defaults to `label`). */
  insertText?: string;
  /** Optional short category badge (e.g., relation, symbol, variant, type, node). */
  kind?: string;
  /** Optional secondary detail text shown beside the label. */
  detail?: string;
}

export interface AutocompleteRequest {
  /** Full source text currently in the editor. */
  value: string;
  /** Caret character offset (`selectionStart`) in `value`. */
  offset: number;
  /** Whether triggered explicitly (`Ctrl+Space`) or passively while typing. */
  trigger: AutocompleteTriggerKind;
  /** Current editor syntax language. */
  language: SyntaxLanguage;
}

export interface AutocompleteResult {
  /** Start character offset in `value` replaced when accepting an item. */
  replaceStart: number;
  /** End character offset in `value` replaced when accepting an item. */
  replaceEnd: number;
  /** Ordered list of completion candidates. */
  items: readonly AutocompleteItem[];
}

export type AutocompleteProvider = (request: AutocompleteRequest) => AutocompleteResult | null;

export interface EditorSourcePosition { line: number; column: number; offset: number }
export interface EditorSourceRange { start: EditorSourcePosition; end: EditorSourcePosition }
export interface EditorDiagnostic {
  message: string;
  code?: string;
  severity?: 'error' | 'warning' | 'info';
  /** One-based logical line when no exact position is available. */
  line?: number;
  position?: EditorSourcePosition;
  range?: EditorSourceRange;
  related?: readonly { message: string; position: EditorSourcePosition; range?: EditorSourceRange }[];
  source?: string;
  subject?: { kind: 'node' | 'edge' | 'graph'; id: string };
  hint?: string;
}
export interface EditorDecoration { start: number; end: number; entityId: string }
export interface EditorAnalysisOwner {
  source: string;
  language: SyntaxLanguage;
  entityHighlighting?: boolean;
}
export interface TextEditorNavigationRequest {
  token: number;
  start: number;
  end: number;
  focus?: boolean;
}

export interface TextEditorProps {
  value: string;
  onChange: (value: string) => void;
  onSelectionChange?: (start: number, end: number) => void;
  navigationRequest?: TextEditorNavigationRequest | null;
  onEditorContextMenu?: (event: React.MouseEvent<HTMLTextAreaElement>, offset: number) => void;
  language?: SyntaxLanguage;
  /** Legacy locations use one-based columns. */
  errors?: ParseError[];
  diagnostics?: EditorDiagnostic[];
  decorations?: EditorDecoration[];
  analysisOwner?: EditorAnalysisOwner;
  /** Current preference; explicit decorations remain enabled by default for public callers. */
  entityHighlightingEnabled?: boolean;
  /** Optional completion provider for notation-aware or language-aware autocomplete. */
  onRequestAutocomplete?: AutocompleteProvider;
  /** Whether contextual typing automatically opens autocomplete (default: true). Ctrl+Space always works. */
  autocompleteAutoOpen?: boolean;
  editorTheme?: EditorTheme;
  wrap?: 'soft' | 'off';
  placeholder?: string;
  readOnly?: boolean;
  className?: string;
  style?: React.CSSProperties;
  showLineNumbers?: boolean;
  autoFocus?: boolean;
  tabSize?: number;
  minHeight?: string;
  'aria-label'?: string;
}

const font = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, monospace';
const LIGHT_FILLS = ['#38bdf8', '#a78bfa', '#fb7185', '#eab308', '#4ade80'] as const;
const LIGHT_EDGES = ['#0369a1', '#6d28d9', '#be123c', '#a16207', '#15803d'] as const;
const DARK_FILLS = ['#164e63', '#4c1d95', '#881337', '#713f12', '#14532d'] as const;
const DARK_EDGES = ['#38bdf8', '#a78bfa', '#fb7185', '#facc15', '#4ade80'] as const;

export function getEntityColor(entityId: string, theme: EditorTheme) {
  let hash = 2166136261;
  for (let i = 0; i < entityId.length; i++) {
    hash ^= entityId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const slot = (hash >>> 0) % LIGHT_FILLS.length;
  return {
    slot,
    background: theme === 'dark' ? DARK_FILLS[slot] : LIGHT_FILLS[slot],
    edge: theme === 'dark' ? DARK_EDGES[slot] : LIGHT_EDGES[slot],
  };
}

export function getDiagnosticColor(theme: EditorTheme) {
  return theme === 'dark' ? '#ff8a80' : '#7f1d1d';
}

function offsetFromLegacy(text: string, line: number, column: number): number {
  const lines = text.split('\n');
  const safeLine = Math.min(Math.max(1, line || 1), lines.length);
  let offset = 0;
  for (let i = 0; i < safeLine - 1; i++) offset += lines[i].length + 1;
  return offset + Math.min(Math.max(0, (column || 1) - 1), lines[safeLine - 1].length);
}

interface NormalizedDiagnostic extends EditorDiagnostic { offset?: number; line?: number; start?: number; end?: number }

function validRange(start: number, end: number, length: number): boolean {
  return Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end > start && end <= length;
}

function normalizeDiagnostics(value: string, errors: ParseError[], diagnostics: EditorDiagnostic[]): NormalizedDiagnostic[] {
  const compatible: EditorDiagnostic[] = errors.map((error) => {
    if (error.position || error.range) return { ...error, severity: error.severity ?? 'error' };
    const start = offsetFromLegacy(value, error.line, error.column);
    const position = { line: error.line, column: Math.max(0, (error.column || 1) - 1), offset: start };
    const end = Math.min(value.length, start + 1);
    return {
      ...error,
      severity: error.severity ?? 'error',
      position,
      range: { start: position, end: { ...position, column: position.column + end - start, offset: end } },
    };
  });
  return [...compatible, ...diagnostics].map((item) => {
    const start = item.range?.start.offset;
    const end = item.range?.end.offset;
    const position = item.position ?? item.range?.start;
    return {
      ...item,
      ...(position ? { position } : {}),
      line: position?.line ?? item.line,
      offset: position?.offset,
      ...(start !== undefined && end !== undefined && validRange(start, end, value.length)
        ? { start, end } : {}),
    };
  });
}

class DecorationBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(_error: Error, _info: ErrorInfo) { /* isolated visual failure */ }
  render() { return this.state.failed ? null : this.props.children; }
}

function DecorationLayer({
  value,
  diagnostics,
  decorations,
  navigationHighlight,
  theme,
  textStyle,
  overlayRef,
}: {
  value: string;
  diagnostics: NormalizedDiagnostic[];
  decorations: EditorDecoration[];
  navigationHighlight?: { start: number; end: number } | null;
  theme: EditorTheme;
  textStyle: React.CSSProperties;
  overlayRef: React.RefObject<HTMLPreElement | null>;
}) {
  const safeDecorations = decorations.filter((item) => validRange(item.start, item.end, value.length));
  const safeNav = navigationHighlight && validRange(navigationHighlight.start, navigationHighlight.end, value.length)
    ? navigationHighlight
    : null;
  const boundaries = new Set([0, value.length]);
  for (const item of safeDecorations) { boundaries.add(item.start); boundaries.add(item.end); }
  if (safeNav) { boundaries.add(safeNav.start); boundaries.add(safeNav.end); }
  for (const item of diagnostics) {
    if (item.start !== undefined && item.end !== undefined) { boundaries.add(item.start); boundaries.add(item.end); }
  }
  const points = [...boundaries].sort((a, b) => a - b);
  const pointIndex = new Map(points.map((point, index) => [point, index]));
  const diagnosticDepth = Array(points.length).fill(0) as number[];
  for (const item of diagnostics) {
    if (item.start === undefined || item.end === undefined) continue;
    diagnosticDepth[pointIndex.get(item.start)!] += 1;
    diagnosticDepth[pointIndex.get(item.end)!] -= 1;
  }
  for (let index = 1; index < diagnosticDepth.length; index++) {
    diagnosticDepth[index] += diagnosticDepth[index - 1];
  }
  const sortedDecorations = [...safeDecorations].sort((a, b) => a.start - b.start || a.end - b.end);
  let decorationIndex = 0;
  const segmentEntities = points.slice(0, -1).map((start, index) => {
    const end = points[index + 1];
    while (sortedDecorations[decorationIndex]?.end <= start) decorationIndex++;
    const candidate = sortedDecorations[decorationIndex];
    return candidate?.start <= start && candidate.end >= end ? candidate : undefined;
  });
  return (
    <pre
      ref={overlayRef}
      data-testid="text-editor-overlay"
      aria-hidden="true"
      style={{
        background: theme === 'dark' ? '#1e1e1e' : '#fafafa',
        ...textStyle,
        position: 'absolute', inset: 0, margin: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 1,
        color: 'transparent', border: 'none', resize: 'none',
      }}
    >
      {points.slice(0, -1).map((start, index) => {
        const end = points[index + 1];
        const entity = segmentEntities[index];
        const diagnostic = diagnosticDepth[index] > 0;
        const isNavTarget = safeNav !== null && safeNav.start <= start && safeNav.end >= end;
        const color = entity ? getEntityColor(entity.entityId, theme) : undefined;
        return <span
          key={`${start}:${end}`}
          {...(entity ? { 'data-entity-id': entity.entityId } : {})}
          {...(diagnostic ? { 'data-diagnostic': 'true' } : {})}
          {...(isNavTarget ? { 'data-navigation-target': 'true' } : {})}
          style={{
            ...(color ? { backgroundColor: color.background, boxShadow: `inset 0 -2px ${color.edge}` } : {}),
            ...(isNavTarget ? {
              backgroundColor: theme === 'dark' ? 'rgba(56, 189, 248, 0.28)' : 'rgba(250, 204, 21, 0.35)',
              boxShadow: theme === 'dark' ? 'inset 0 0 0 1px #38bdf8' : 'inset 0 0 0 1px #ca8a04',
              borderRadius: 2,
            } : {}),
            ...(diagnostic ? { textDecoration: `underline wavy ${getDiagnosticColor(theme)} 2px`, textUnderlineOffset: '2px' } : {}),
          }}
        >{value.slice(start, end)}</span>;
      })}
    </pre>
  );
}

interface AutocompleteSession {
  items: readonly AutocompleteItem[];
  replaceStart: number;
  replaceEnd: number;
  activeIndex: number;
  trigger: AutocompleteTriggerKind;
  top: number;
  left: number;
  value: string;
}

const AUTOCOMPLETE_POPOVER_MAX_WIDTH = 320;
const AUTOCOMPLETE_POPOVER_MAX_HEIGHT = 210;
const AUTOCOMPLETE_OPTION_ESTIMATED_HEIGHT = 26;
const AUTOCOMPLETE_POPOVER_VERTICAL_PADDING = 10;

function computeAutocompletePosition(
  text: string,
  offset: number,
  itemCount: number,
  fontSizePx: number,
  lineHeightPx: number,
  paddingLeftPx: number,
  tabSize: number,
  textarea: HTMLTextAreaElement | null,
): { top: number; left: number } {
  const safeOffset = Math.max(0, Math.min(offset, text.length));
  let line = 0;
  let lineStart = 0;
  for (let i = 0; i < safeOffset; i++) {
    if (text.charCodeAt(i) === 10) {
      line += 1;
      lineStart = i + 1;
    }
  }
  let col = 0;
  for (let i = lineStart; i < safeOffset; i++) {
    col += text.charCodeAt(i) === 9 ? tabSize : 1;
  }
  const scrollTop = textarea?.scrollTop ?? 0;
  const scrollLeft = textarea?.scrollLeft ?? 0;
  const charWidth = fontSizePx * 0.6;
  const popupHeight = Math.min(
    AUTOCOMPLETE_POPOVER_MAX_HEIGHT,
    AUTOCOMPLETE_POPOVER_VERTICAL_PADDING + Math.max(1, itemCount) * AUTOCOMPLETE_OPTION_ESTIMATED_HEIGHT,
  );
  let top = 12 + (line + 1) * lineHeightPx - scrollTop + 2;
  let left = paddingLeftPx + col * charWidth - scrollLeft;
  const clientWidth = textarea?.clientWidth ?? 0;
  const clientHeight = textarea?.clientHeight ?? 0;
  if (clientWidth > 0) {
    left = Math.min(Math.max(8, left), Math.max(8, clientWidth - AUTOCOMPLETE_POPOVER_MAX_WIDTH));
  }
  if (clientHeight > 0 && top + popupHeight > clientHeight) {
    const above = 12 + line * lineHeightPx - scrollTop - popupHeight - 2;
    top = above >= 4
      ? above
      : Math.max(4, Math.min(top, clientHeight - popupHeight - 4));
  }
  return { top: Math.max(0, top), left: Math.max(0, left) };
}

export const TextEditor: React.FC<TextEditorProps> = ({
  value,
  onChange,
  onSelectionChange,
  navigationRequest = null,
  onEditorContextMenu,
  language = 'coral',
  errors = [],
  diagnostics = [],
  decorations = [],
  analysisOwner,
  entityHighlightingEnabled = true,
  onRequestAutocomplete,
  autocompleteAutoOpen = true,
  editorTheme = 'light',
  wrap = 'soft',
  placeholder = 'Enter diagram code...',
  readOnly = false,
  className,
  style,
  showLineNumbers = true,
  autoFocus = false,
  tabSize = 2,
  minHeight = '200px',
  'aria-label': ariaLabel,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const overlayRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);
  const isComposingRef = useRef(false);
  const pendingSelectionRef = useRef<{ value: string; caret: number } | null>(null);
  const lastNavigationTokenRef = useRef<number | null>(null);
  const navigationPendingRetryRef = useRef<number | null>(null);
  const listboxId = useId();
  const [activeMarker, setActiveMarker] = useState<number | null>(null);
  const [autocomplete, setAutocomplete] = useState<AutocompleteSession | null>(null);
  const [navHighlight, setNavHighlight] = useState<{ start: number; end: number; token: number } | null>(null);
  const owned = analysisOwner === undefined
    || (analysisOwner.source === value && analysisOwner.language === language);
  const primaryDiagnostics = useMemo(
    () => normalizeDiagnostics(value, errors, owned ? diagnostics : []),
    [value, errors, diagnostics, owned],
  );
  const currentDiagnostics = useMemo(() => primaryDiagnostics.flatMap((item, parent) => [
    { ...item, parent },
    ...normalizeDiagnostics(value, [], (item.related ?? []).map((related) => ({
      ...related, severity: item.severity,
    }))).map((related) => ({ ...related, parent })),
  ]), [value, primaryDiagnostics]);
  const errorCount = primaryDiagnostics.filter((item) => !item.severity || item.severity === 'error').length;
  const warningCount = primaryDiagnostics.filter((item) => item.severity === 'warning').length;
  const infoCount = primaryDiagnostics.filter((item) => item.severity === 'info').length;
  const navigate = (location: { position?: EditorSourcePosition; range?: EditorSourceRange; line?: number }) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = location.range?.start.offset ?? location.position?.offset
      ?? (location.line ? offsetFromLegacy(value, location.line, 1) : undefined);
    if (start === undefined || !Number.isInteger(start) || start < 0 || start > value.length) return;
    const end = location.range?.end.offset;
    textarea.focus();
    textarea.setSelectionRange(start, end !== undefined && validRange(start, end, value.length) ? end : start);
  };
  const entityOwned = owned && entityHighlightingEnabled
    && (analysisOwner?.entityHighlighting === undefined || analysisOwner.entityHighlighting === true);
  const currentDecorations = entityOwned ? decorations : [];
  const lineCount = value.split('\n').length;
  const markerLanes: number[] = [];
  const markersPerLine = new Map<number, number>();
  let maxMarkerLanes = 1;
  for (const item of currentDiagnostics) {
    const line = item.line !== undefined && Number.isFinite(item.line)
      ? Math.min(Math.max(1, item.line), lineCount)
      : undefined;
    const lane = wrap === 'off' && line !== undefined ? (markersPerLine.get(line) ?? 0) : 0;
    markerLanes.push(lane);
    if (line !== undefined) markersPerLine.set(line, lane + 1);
    maxMarkerLanes = Math.max(maxMarkerLanes, lane + 1);
  }
  const gutterWidth = showLineNumbers ? Math.max(40, 28 + maxMarkerLanes * 12) : Math.max(16, 4 + maxMarkerLanes * 12);
  const paddingLeftPx = showLineNumbers ? gutterWidth + 12 : 12;
  const paddingLeft = `${paddingLeftPx}px`;
  const textStyle: React.CSSProperties = {
    width: '100%', minHeight, padding: `12px 12px 12px ${paddingLeft}`,
    boxSizing: 'border-box', fontFamily: font, fontSize: 14, lineHeight: 1.5,
    whiteSpace: wrap === 'off' ? 'pre' : 'pre-wrap',
    overflowWrap: wrap === 'off' ? 'normal' : 'break-word', tabSize, ...style,
  };
  const fontSizePx = typeof textStyle.fontSize === 'number' ? textStyle.fontSize : Number.parseFloat(String(textStyle.fontSize)) || 14;
  const lineHeightPx = typeof textStyle.lineHeight === 'number'
    ? textStyle.lineHeight * fontSizePx : Number.parseFloat(String(textStyle.lineHeight)) || fontSizePx * 1.5;

  const activeAutocomplete = !readOnly && autocomplete !== null && autocomplete.value === value && autocomplete.items.length > 0
    ? autocomplete
    : null;

  useLayoutEffect(() => {
    const pending = pendingSelectionRef.current;
    if (!pending) return;
    if (value !== pending.value) return;
    pendingSelectionRef.current = null;
    const textarea = textareaRef.current;
    if (!textarea || textarea.value !== pending.value) return;
    const clamped = Math.max(0, Math.min(pending.caret, textarea.value.length));
    textarea.setSelectionRange(clamped, clamped);
  }, [value]);

  useEffect(() => {
    if (readOnly) setAutocomplete(null);
  }, [readOnly]);

  useEffect(() => {
    if (!activeAutocomplete || activeAutocomplete.activeIndex < 0) return;
    const activeOption = listboxRef.current?.children[activeAutocomplete.activeIndex] as HTMLElement | undefined;
    activeOption?.scrollIntoView?.({ block: 'nearest' });
  }, [activeAutocomplete]);

  const openAutocomplete = useCallback((
    sourceText: string,
    offset: number,
    trigger: AutocompleteTriggerKind,
    selectionEnd?: number,
  ) => {
    if (readOnly || !onRequestAutocomplete) {
      setAutocomplete(null);
      return;
    }
    const result = onRequestAutocomplete({ value: sourceText, offset, trigger, language });
    if (!result || result.items.length === 0) {
      setAutocomplete(null);
      return;
    }
    const safeStart = Math.max(0, Math.min(result.replaceStart, sourceText.length));
    const rawEnd = selectionEnd !== undefined && selectionEnd > offset
      ? Math.max(result.replaceEnd, selectionEnd)
      : result.replaceEnd;
    const safeEnd = Math.max(safeStart, Math.min(rawEnd, sourceText.length));
    const coords = computeAutocompletePosition(
      sourceText,
      offset,
      result.items.length,
      fontSizePx,
      lineHeightPx,
      paddingLeftPx,
      tabSize,
      textareaRef.current,
    );
    setAutocomplete({
      items: result.items,
      replaceStart: safeStart,
      replaceEnd: safeEnd,
      activeIndex: trigger === 'explicit' ? 0 : -1,
      trigger,
      top: coords.top,
      left: coords.left,
      value: sourceText,
    });
  }, [fontSizePx, language, lineHeightPx, onRequestAutocomplete, paddingLeftPx, readOnly, tabSize]);

  const acceptAutocompleteItem = useCallback((item: AutocompleteItem, session: AutocompleteSession) => {
    const safeStart = Math.max(0, Math.min(session.replaceStart, value.length));
    const safeEnd = Math.max(safeStart, Math.min(session.replaceEnd, value.length));
    const insert = item.insertText ?? item.label;
    const nextValue = `${value.slice(0, safeStart)}${insert}${value.slice(safeEnd)}`;
    const nextCaret = safeStart + insert.length;
    pendingSelectionRef.current = { value: nextValue, caret: nextCaret };
    setAutocomplete(null);
    onChange(nextValue);
    requestAnimationFrame(() => {
      const textarea = textareaRef.current;
      if (!textarea || textarea.value !== nextValue) return;
      textarea.focus();
      const clamped = Math.max(0, Math.min(nextCaret, textarea.value.length));
      textarea.setSelectionRange(clamped, clamped);
    });
  }, [onChange, value]);

  // Separate timer lifecycle so React 19 StrictMode mount -> cleanup -> remount
  // always re-arms the auto-clear timeout instead of leaving highlights stuck.
  useEffect(() => {
    if (!navHighlight) return;
    const token = navHighlight.token;
    const timer = window.setTimeout(() => {
      setNavHighlight((current) => (current?.token === token ? null : current));
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [navHighlight]);

  useEffect(() => {
    if (!navigationRequest) {
      lastNavigationTokenRef.current = null;
      navigationPendingRetryRef.current = null;
      return;
    }
    const isFresh = lastNavigationTokenRef.current !== navigationRequest.token;
    const needsRetry = navigationPendingRetryRef.current === navigationRequest.token;
    if (!isFresh && !needsRetry) return;
    const textarea = textareaRef.current;
    if (!textarea) return;
    lastNavigationTokenRef.current = navigationRequest.token;
    const text = textarea.value;
    const start = Math.max(0, Math.min(Math.trunc(navigationRequest.start), text.length));
    const end = Math.max(start, Math.min(Math.trunc(navigationRequest.end), text.length));

    const applyNavigation = (): boolean => {
      if (navigationRequest.focus !== false) textarea.focus();
      textarea.setSelectionRange(start, end);
      let line = 0;
      let lineStart = 0;
      for (let i = 0; i < start; i++) {
        if (text.charCodeAt(i) === 10) {
          line += 1;
          lineStart = i + 1;
        }
      }
      let col = 0;
      for (let i = lineStart; i < start; i++) {
        col += text.charCodeAt(i) === 9 ? tabSize : 1;
      }
      const targetLineTop = 12 + line * lineHeightPx;
      const clientHeight = textarea.clientHeight;
      const nextScrollTop = Math.max(
        0,
        targetLineTop - (clientHeight > 0 ? Math.max(0, (clientHeight - lineHeightPx) / 2) : lineHeightPx * 2),
      );
      textarea.scrollTop = nextScrollTop;
      let nextScrollLeft = textarea.scrollLeft;
      if (wrap === 'off') {
        const charWidth = fontSizePx * 0.6;
        const targetLeft = paddingLeftPx + col * charWidth;
        const clientWidth = textarea.clientWidth;
        if (clientWidth > 0) {
          if (targetLeft < textarea.scrollLeft + paddingLeftPx || targetLeft > textarea.scrollLeft + clientWidth - 40) {
            nextScrollLeft = Math.max(0, targetLeft - clientWidth / 2);
          }
        } else if (targetLeft > 240) {
          nextScrollLeft = Math.max(0, targetLeft - 120);
        }
        textarea.scrollLeft = nextScrollLeft;
      }
      if (overlayRef.current) {
        overlayRef.current.scrollTop = textarea.scrollTop;
        overlayRef.current.scrollLeft = textarea.scrollLeft;
      }
      if (gutterRef.current) gutterRef.current.scrollTop = textarea.scrollTop;
      return clientHeight > 0 && (wrap !== 'off' || textarea.clientWidth > 0);
    };

    const settled = applyNavigation();
    let raf: number | undefined;
    let cancelled = false;
    if (settled) {
      navigationPendingRetryRef.current = null;
    } else if (typeof window.requestAnimationFrame === 'function') {
      navigationPendingRetryRef.current = navigationRequest.token;
      let attempts = 0;
      const MAX_RETRY_FRAMES = 5;
      const tick = () => {
        if (cancelled) return;
        attempts += 1;
        if (applyNavigation() || attempts >= MAX_RETRY_FRAMES) {
          navigationPendingRetryRef.current = null;
          return;
        }
        raf = window.requestAnimationFrame(tick);
      };
      raf = window.requestAnimationFrame(tick);
    } else {
      navigationPendingRetryRef.current = null;
    }

    if (isFresh) {
      setNavHighlight(end > start ? { start, end, token: navigationRequest.token } : null);
    }
    return () => {
      cancelled = true;
      if (raf !== undefined && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(raf);
      }
    };
  }, [fontSizePx, lineHeightPx, navigationRequest, paddingLeftPx, tabSize, wrap]);

  const handleChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextValue = event.target.value;
    const nextOffset = event.target.selectionStart ?? nextValue.length;
    pendingSelectionRef.current = null;
    navigationPendingRetryRef.current = null;
    setNavHighlight(null);
    onChange(nextValue);
    if (readOnly || !onRequestAutocomplete || isComposingRef.current) {
      setAutocomplete(null);
      return;
    }
    let nextTrigger: AutocompleteTriggerKind = 'auto';
    if (activeAutocomplete?.trigger === 'explicit') {
      const delta = nextValue.length - value.length;
      const singleCharInsert = delta === 1 && nextOffset > 0;
      const singleCharDelete = delta === -1;
      const insertedChar = singleCharInsert ? nextValue[nextOffset - 1] : '';
      const crossedBoundary = (singleCharInsert && /\s/.test(insertedChar))
        || (!singleCharInsert && !singleCharDelete)
        || (singleCharDelete && nextOffset < activeAutocomplete.replaceStart);
      if (!crossedBoundary) {
        nextTrigger = 'explicit';
      }
    }
    if (!autocompleteAutoOpen && nextTrigger !== 'explicit') {
      setAutocomplete(null);
      return;
    }
    openAutocomplete(nextValue, nextOffset, nextTrigger);
  }, [activeAutocomplete, autocompleteAutoOpen, onChange, onRequestAutocomplete, openAutocomplete, readOnly, value.length]);

  const handleKeyDown = useCallback((event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (isComposingRef.current || event.nativeEvent.isComposing) return;
    if (!readOnly && onRequestAutocomplete && event.ctrlKey && !event.altKey && !event.metaKey
      && (event.code === 'Space' || event.key === ' ')) {
      event.preventDefault();
      event.stopPropagation();
      const start = event.currentTarget.selectionStart ?? value.length;
      const end = event.currentTarget.selectionEnd ?? start;
      openAutocomplete(value, start, 'explicit', end);
      return;
    }
    if (activeAutocomplete) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setAutocomplete((current) => current
          ? { ...current, activeIndex: current.activeIndex < 0 ? 0 : (current.activeIndex + 1) % current.items.length }
          : null);
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setAutocomplete((current) => current
          ? {
            ...current,
            activeIndex: current.activeIndex < 0
              ? current.items.length - 1
              : (current.activeIndex - 1 + current.items.length) % current.items.length,
          }
          : null);
        return;
      }
      if (event.key === 'Escape' && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        event.preventDefault();
        event.stopPropagation();
        setAutocomplete(null);
        return;
      }
      if (event.key === 'Enter' && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        if (activeAutocomplete.activeIndex >= 0 && activeAutocomplete.activeIndex < activeAutocomplete.items.length) {
          event.preventDefault();
          event.stopPropagation();
          acceptAutocompleteItem(activeAutocomplete.items[activeAutocomplete.activeIndex], activeAutocomplete);
          return;
        }
        // Passive auto-open with activeIndex === -1: never hijack Enter; allow normal newline and dismiss.
        setAutocomplete(null);
        return;
      }
      if (event.key === 'Tab' && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) {
        if (activeAutocomplete.activeIndex >= 0 && activeAutocomplete.activeIndex < activeAutocomplete.items.length) {
          event.preventDefault();
          event.stopPropagation();
          acceptAutocompleteItem(activeAutocomplete.items[activeAutocomplete.activeIndex], activeAutocomplete);
          return;
        }
        setAutocomplete(null);
      }
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
        setAutocomplete(null);
      }
    }
    if (event.key !== 'Tab') return;
    event.preventDefault();
    const target = event.currentTarget;
    const start = target.selectionStart;
    const next = `${value.slice(0, start)}${' '.repeat(tabSize)}${value.slice(target.selectionEnd)}`;
    onChange(next);
    requestAnimationFrame(() => { target.selectionStart = target.selectionEnd = start + tabSize; });
  }, [acceptAutocompleteItem, activeAutocomplete, onChange, onRequestAutocomplete, openAutocomplete, readOnly, tabSize, value]);

  const handleScroll = useCallback((event: React.UIEvent<HTMLTextAreaElement>) => {
    if (overlayRef.current) {
      overlayRef.current.scrollTop = event.currentTarget.scrollTop;
      overlayRef.current.scrollLeft = event.currentTarget.scrollLeft;
    }
    if (gutterRef.current) gutterRef.current.scrollTop = event.currentTarget.scrollTop;
    setAutocomplete((current) => (current ? null : current));
  }, []);

  useEffect(() => { if (autoFocus) textareaRef.current?.focus(); }, [autoFocus]);

  const textColor = editorTheme === 'dark' ? '#f5f5f5' : '#111827';
  return (
    <div className={`coral-text-editor ${className || ''}`} style={{
      position: 'relative', width: '100%', minHeight,
      ...(style?.height !== undefined ? { height: style.height } : {}),
      background: (style?.backgroundColor ?? style?.background ?? (editorTheme === 'dark' ? '#1e1e1e' : '#fafafa')) as string,
    }}>
      <DecorationBoundary>
        <DecorationLayer value={value} diagnostics={currentDiagnostics} decorations={currentDecorations}
          navigationHighlight={navHighlight}
          theme={editorTheme} textStyle={textStyle} overlayRef={overlayRef} />
        <div ref={gutterRef} data-testid="text-editor-marker-gutter" style={{ position: 'absolute', inset: '0 auto 0 0', width: gutterWidth, overflow: 'hidden', zIndex: 3 }}>
          <span aria-hidden="true" style={{ display: 'block', height: 12 + lineCount * lineHeightPx }} />
          {showLineNumbers && Array.from({ length: lineCount }, (_, index) => <span key={index} aria-hidden="true" style={{ position: 'absolute', right: 10, top: 12 + index * lineHeightPx, color: '#777', font: `12px/${lineHeightPx}px ${font}` }}>{index + 1}</span>)}
          {currentDiagnostics.map((item, index) => {
            const knownLine = item.line !== undefined && Number.isFinite(item.line);
            const line = knownLine ? Math.min(Math.max(1, item.line!), lineCount) : undefined;
            const detail = item.code ? `[${item.code}] ${item.message}` : item.message;
            const tooltipText = item.hint ? `${detail} — ${item.hint}` : detail;
            const label = `${item.severity === 'warning' ? 'Warning' : item.severity === 'info' ? 'Info' : 'Error'}: ${tooltipText}`;
            return <button key={index} type="button" aria-label={label} title={tooltipText}
              data-offset={item.offset} onFocus={() => setActiveMarker(index)} onBlur={() => setActiveMarker(null)}
              onMouseEnter={() => setActiveMarker(index)} onMouseLeave={() => setActiveMarker(null)}
              style={{ position: 'absolute', left: 2 + markerLanes[index] * 12, top: line === undefined || wrap === 'soft' ? 2 + index * 16 : 14 + (line - 1) * lineHeightPx, width: 10, height: 10, padding: 0, border: 0, borderRadius: '50%', background: '#dc2626', cursor: 'help' }} />;
          })}
        </div>
        {activeMarker !== null && currentDiagnostics[activeMarker] && <div role="tooltip" style={{ position: 'absolute', left: 16, top: 2, zIndex: 4, maxWidth: 320, padding: '4px 8px', background: editorTheme === 'dark' ? '#5c2626' : '#ffebee', color: editorTheme === 'dark' ? '#fff' : '#7f1d1d' }}>{currentDiagnostics[activeMarker].code ? `[${currentDiagnostics[activeMarker].code}] ` : ''}{currentDiagnostics[activeMarker].message}{currentDiagnostics[activeMarker].hint && <div style={{ marginTop: 2 }}>{currentDiagnostics[activeMarker].hint}</div>}</div>}
      </DecorationBoundary>
      <textarea ref={textareaRef} value={value} onChange={handleChange}
        onSelect={(event) => onSelectionChange?.(event.currentTarget.selectionStart, event.currentTarget.selectionEnd)}
        onContextMenu={(event) => {
          if (!onEditorContextMenu) return;
          onEditorContextMenu(event, event.currentTarget.selectionStart ?? 0);
        }}
        onKeyDown={handleKeyDown} onScroll={handleScroll}
        onBlur={() => setAutocomplete(null)}
        onMouseDown={() => setAutocomplete(null)}
        onCompositionStart={() => { isComposingRef.current = true; setAutocomplete(null); }}
        onCompositionEnd={() => { isComposingRef.current = false; }}
        placeholder={placeholder} readOnly={readOnly}
        spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="off" data-language={language}
        aria-label={ariaLabel} wrap={wrap}
        aria-autocomplete={onRequestAutocomplete ? 'list' : undefined}
        aria-expanded={onRequestAutocomplete ? activeAutocomplete !== null : undefined}
        aria-controls={activeAutocomplete ? listboxId : undefined}
        aria-activedescendant={activeAutocomplete && activeAutocomplete.activeIndex >= 0
          ? `${listboxId}-option-${activeAutocomplete.activeIndex}` : undefined}
        style={{
          border: '1px solid #e0e0e0', borderRadius: 4, outline: 'none', resize: 'vertical', boxSizing: 'border-box',
          ...textStyle,
          position: 'relative', zIndex: 2,
          background: 'transparent', color: textStyle.color ?? textColor, caretColor: textStyle.color ?? textColor,
        }} />
      {activeAutocomplete && (
        <div
          ref={listboxRef}
          id={listboxId}
          role="listbox"
          aria-label="Autocomplete suggestions"
          data-testid="text-editor-autocomplete"
          onMouseDown={(event) => event.preventDefault()}
          style={{
            position: 'absolute',
            top: activeAutocomplete.top,
            left: activeAutocomplete.left,
            zIndex: 20,
            minWidth: 180,
            maxWidth: AUTOCOMPLETE_POPOVER_MAX_WIDTH,
            maxHeight: AUTOCOMPLETE_POPOVER_MAX_HEIGHT,
            overflowY: 'auto',
            borderRadius: 6,
            padding: '4px 0',
            fontFamily: font,
            fontSize: 12,
            border: `1px solid ${editorTheme === 'dark' ? '#3f3f46' : '#d1d5db'}`,
            background: editorTheme === 'dark' ? '#252526' : '#ffffff',
            color: editorTheme === 'dark' ? '#f3f4f6' : '#111827',
            boxShadow: editorTheme === 'dark'
              ? '0 8px 24px rgba(0, 0, 0, 0.45)'
              : '0 8px 24px rgba(15, 23, 42, 0.14)',
          }}
        >
          {activeAutocomplete.items.map((item, index) => {
            const isSelected = index === activeAutocomplete.activeIndex;
            return (
              <div
                key={`${item.label}:${item.kind ?? ''}:${index}`}
                id={`${listboxId}-option-${index}`}
                role="option"
                aria-selected={isSelected}
                data-autocomplete-label={item.label}
                onMouseDown={(event) => {
                  event.preventDefault();
                  if (event.button !== 0) return;
                  acceptAutocompleteItem(item, activeAutocomplete);
                }}
                onMouseEnter={() => setAutocomplete((current) => (current ? { ...current, activeIndex: index } : null))}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '4px 10px',
                  cursor: 'pointer',
                  background: isSelected
                    ? (editorTheme === 'dark' ? '#094771' : '#e0f2fe')
                    : 'transparent',
                  color: isSelected
                    ? (editorTheme === 'dark' ? '#ffffff' : '#0c4a6e')
                    : 'inherit',
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.label}
                </span>
                {(item.kind || item.detail) && (
                  <span style={{
                    fontSize: 10,
                    opacity: 0.72,
                    flexShrink: 0,
                    maxWidth: 130,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {item.detail ?? item.kind}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
      {primaryDiagnostics.length > 0 && <div className="coral-text-editor-errors" role="region" aria-label="Source diagnostics" tabIndex={0} style={{ maxHeight: 240, overflow: 'auto', marginTop: 8, padding: '8px 12px', background: editorTheme === 'dark' ? '#5c2626' : '#ffebee', color: editorTheme === 'dark' ? '#fff' : '#7f1d1d', fontSize: 13 }}>
        <div>{errorCount} error{errorCount === 1 ? '' : 's'}, {warningCount} warning{warningCount === 1 ? '' : 's'}, {infoCount} info</div>
        {primaryDiagnostics.map((item, index) => <div key={index} style={{ marginTop: 4, fontFamily: font, fontSize: 12 }}>
          {item.line ? `Line ${item.line}${item.position ? `, Col ${item.position.column + 1}` : ''}: ` : ''}{item.code ? `[${item.code}] ` : ''}{item.message}
          {item.hint && <div>{item.hint}</div>}
          {(item.related ?? []).map((related, relatedIndex) => <div key={relatedIndex} style={{ marginLeft: 12 }}>
            <button type="button" aria-label={`Go to related location: ${related.message}`} onClick={() => navigate(related)}>
              Line {related.position.line}, Col {related.position.column + 1}: {related.message}
            </button>
          </div>)}
        </div>)}
      </div>}
    </div>
  );
};

export default TextEditor;
