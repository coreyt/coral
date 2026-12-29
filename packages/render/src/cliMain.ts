/**
 * Coral CLI runtime (`coral validate`, `coral render`, `coral convert`).
 * Pure runtime with injected IO — kept separate from `src/index.ts` so
 * importing `@coral-viz/render` never reads stdin, runs CLI side effects, or
 * pulls Node builtins into browser builds.
 */
import {
  classifyTranspileLossCategory,
  detectFormat,
  isSequenceGraph,
  parseDot,
  parseMermaid,
  parsePlantUml,
  recomputeTranspileLossSummary,
  validateSequenceInteraction,
  type CandidateFragmentSyntax,
  type CandidateNodeSyntax,
  type CandidatePortSyntax,
  type Diagnostic,
  type EdgeStyleMode,
  type FlowchartTargetNotation,
  type GraphIR,
  type StateTargetEdition,
  type TranspileLossCategory,
} from '@coral-viz/language';
import {
  validateGraphIRSuccessor,
  validateGraphIRSuccessorWithCatalog,
  validateIR,
} from '@graph-ir/core';
import {
  assessInstalledSuccessorSourceIntegrity028,
  assessSuccessorSourcePortReferences028,
  TextRenderError,
  graphIrExportRefusal029,
  installedWrittenPortReferenceRanges028,
  PARROTFISH_MODEL_0215,
  parseInstalledDocument028,
  projectInstalledSourceToSuccessor028,
  RenderCapabilityError,
  renderHtml,
  renderText,
  renderSvg,
  resolveSuccessorGraphNodes028,
  sequenceFragmentDisplayDiagnostics028,
  sequenceSourcePortCapabilityDiagnostics028,
  sourceLayoutCapabilityNotices028,
  sourceNodeCatalogChoiceDiagnostics028,
  sourceNodeVocabularyWarnings028,
  sourcePortDeclarationDiagnostics028,
  sourceSemanticCapabilityNotices028,
  sourceSpatialFailureDiagnostics028,
  spatialValidationGraph028,
  successorCoreValidationInput029,
  successorDisplayFailureDiagnostic028,
  successorSourceDisplay028,
  successorSourceDisplayWithSemanticPorts028,
  transpileAndVerifyMermaidToCoral,
  verifyPortableSuccessorSource028,
  type RenderTextOptions,
  type SuccessorSourceGraph028,
  type SvgOptions,
} from './index.js';
import { settings as textSettings } from './textRenderer/format.js';
import { SpatialLayoutError } from './layout/index.js';
import { layoutGraphForSvg } from './svg/layout.js';
import {
  executeDiffCommand,
  executePublishCommand,
  writeFileCreatingParents,
  type PublishArtifactRenderer,
  type PublishDirection,
  type PublishFormat,
  type PublishStyle,
  type PublishTheme,
} from './cliPublish.js';
import {
  buildNotationGuide,
  buildNotationList,
  formatNotationGuideText,
  formatNotationListText,
  formatUnknownNotationMessage,
  GUIDE_DEFAULT_EDITION,
  GUIDE_VALID_EDITIONS,
  isValidGuideEdition,
} from './cliGuide.js';
import {
  DEFAULT_CORAL_EDITOR_URL,
  encodeCoralDeepLink,
  formatPrCommentMarkdown,
  validateEditorBaseUrl,
  type DeflateRawFn,
} from './cliDeepLink.js';

export const CLI_VERSION = '0.2.24';

export interface CoralCliDirEntry {
  name: string;
  isDirectory: boolean;
  isFile: boolean;
}

export interface CoralCliStat {
  isDirectory: boolean;
  isFile: boolean;
}

export interface CoralCliIo {
  readStdin: () => Promise<string>;
  readFileText: (path: string) => Promise<string>;
  writeStdout: (text: string) => void;
  writeStderr: (text: string) => void;
  writeFileText?: (path: string, content: string) => Promise<void>;
  mkdir?: (path: string, options?: { recursive?: boolean }) => Promise<void>;
  readdir?: (path: string) => Promise<CoralCliDirEntry[]>;
  stat?: (path: string) => Promise<CoralCliStat>;
  exists?: (path: string) => Promise<boolean>;
  cwd?: () => string;
  deflateRaw?: DeflateRawFn;
}

const USAGE = [
  'Usage:',
  '  coral validate [--strict] [file]',
  '  coral render [-f|--format svg|html|txt|ascii] [-s|--style lowfi|hifi|anemone|ane|parrotfish|pf] [-t|--theme light|dark] [-d|--direction RIGHT|DOWN|LEFT|UP] [-o|--out FILE] [--profile document|comment] [--page letter|a4] [--columns N] [--page-width N] [--page-height N] [--charset ascii|utf8-box|monotrue-v1] [--monotrue-capability FILE] [--density compact|standard] [--comment none|slash|hash|dash|block-c|html] [--comment-prefix STRING] [--legend auto|always|none] [--eol lf|crlf] [--strict] [file]',
  '  coral guide [notation] [--list] [--edition 0.2.8|0.2.9|0.2.14|0.2.17|0.2.21|0.2.24] [--json]',
  '  coral from-mermaid [-f|--format coral|svg|html|txt|ascii|pr-comment] [-o|--out FILE] [-s|--style anemone|lowfi|hifi|parrotfish|ane|pf] [-t|--theme light|dark] [-d|--direction RIGHT|DOWN|LEFT|UP] [--charset ascii|utf8-box|monotrue-v1] [--editor-url URL] [--no-open-url] [--print-url] [--strict] [--flowchart-target flowchart|block|architecture] [--edge-style-mode visual-safe|portable] [--state-target-edition 0.2.24|0.2.21|0.2.17|0.2.8] [--target-edition 0.2.14|0.2.17|0.2.21|0.2.24] [file]',
  '  coral convert [--from auto|coral|mermaid|dot|plantuml] [--to coral|json] [--strict] [--flowchart-target flowchart|block|architecture] [--edge-style-mode visual-safe|portable] [--state-target-edition 0.2.24|0.2.21|0.2.17|0.2.8] [--target-edition 0.2.14|0.2.17|0.2.21|0.2.24] [file]',
  '  coral diff <before.svg> <after.svg> [--overlay-out FILE] [--markdown-out FILE] [--json] [--tolerance PX]',
  '  coral publish [paths...] [--out-dir DIR] [-f|--format svg|txt|ascii] [-s|--style lowfi|hifi|anemone|ane|parrotfish|pf] [-t|--theme light|dark|both] [-d|--direction RIGHT|DOWN|LEFT|UP] [--strict] [--check] [--prune-check] [--manifest FILE] [--diff-base DIR] [--diff-out-dir DIR] [--summary-out FILE] [--tolerance PX] [--json]',
  '  coral serve [file|dir] [--host 127.0.0.1|::1|localhost] [-p|--port N] [-s|--style lowfi|hifi|anemone|ane|parrotfish|pf] [-t|--theme light|dark] [--open|--no-open]',
  '',
  'Quick examples:',
  '  coral render --style anemone -o diagram.svg diagram.coral',
  '  coral render --format txt --comment slash diagram.coral',
  '  coral guide architecture',
  '  coral from-mermaid -o diagram.svg flow.mmd',
  '  coral serve diagram.coral',
  '',
  'Short flags: -f (--format), -s (--style), -t (--theme), -d (--direction), -o (--out), -h (--help), -v (--version).',
  'In publish --check mode, --out-dir, --manifest, and source/target trees are strictly read-only;',
  'optional --diff-out-dir and --summary-out must resolve outside --out-dir and scanned source directories.',
  'Reads stdin when [file] is omitted or "-".',
  'Exit codes: 0 success, 1 invalid input / refused operation / I/O error, 2 invalid usage.',
  '',
].join('\n');

interface CliDiagnostic {
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  hint?: string;
  lossCategory?: TranspileLossCategory;
  line?: number;
  column?: number;
}

const WORKSPACE_JSON_UNSUPPORTED_DIAGNOSTIC: CliDiagnostic = {
  severity: 'error',
  code: 'coral.cli.workspace-json.unsupported',
  message:
    'Workspace JSON (.coral.json) files contain editor state, not raw .coral source. Save or copy raw .coral source from the editor (Ctrl/Cmd+S) before running coral validate, coral render, or coral convert.',
  line: 1,
  column: 1,
};

function formatDiagnosticLine(diag: CliDiagnostic): string {
  const loc = diag.line !== undefined
    ? ` (${diag.line}${diag.column !== undefined ? `:${diag.column}` : ''})`
    : '';
  const category = diag.lossCategory ? ` [${diag.lossCategory}]` : '';
  const base = `${diag.severity} [${diag.code}]${category}${loc}: ${diag.message}`;
  return diag.hint ? `${base}\n  hint: ${diag.hint}` : base;
}

function writeDiagnostics(io: CoralCliIo, diagnostics: readonly CliDiagnostic[]): void {
  if (diagnostics.length === 0) return;
  io.writeStderr(diagnostics.map(formatDiagnosticLine).join('\n') + '\n');
}

function toCliDiagnostic(item: {
  severity?: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  hint?: string;
  remediation?: string;
  lossCategory?: TranspileLossCategory;
  range?: { start: { line: number; column: number } };
  position?: { line: number; column: number };
}): CliDiagnostic {
  const start = item.range?.start ?? item.position;
  const hint = item.hint ?? item.remediation;
  return {
    severity: item.severity ?? 'error',
    code: item.code,
    message: item.message,
    ...(hint ? { hint } : {}),
    ...(item.lossCategory ? { lossCategory: item.lossCategory } : {}),
    ...(start ? { line: start.line, column: start.column } : {}),
  };
}

function usageError(io: CoralCliIo, message: string): number {
  io.writeStderr(`Usage error: ${message}\n${USAGE}`);
  return 2;
}

async function readInput(fileArg: string | undefined, io: CoralCliIo): Promise<{ ok: true; text: string } | { ok: false; code: number }> {
  try {
    const text = !fileArg || fileArg === '-'
      ? await io.readStdin()
      : await io.readFileText(fileArg);
    return { ok: true, text };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    writeDiagnostics(io, [{
      severity: 'error',
      code: 'coral.cli.io.error',
      message: fileArg && fileArg !== '-'
        ? `Could not read "${fileArg}": ${detail}`
        : `Could not read stdin: ${detail}`,
    }]);
    return { ok: false, code: 1 };
  }
}

interface ParsedFlags {
  flags: Map<string, string | boolean>;
  multiFlags: Map<string, string[]>;
  positionals: string[];
}

const SHORT_FLAG_ALIASES: Readonly<Record<string, string>> = Object.freeze({
  '-f': '--format',
  '-s': '--style',
  '-t': '--theme',
  '-d': '--direction',
  '-o': '--out',
  '-h': '--help',
  '-v': '--version',
});

function parseCommandArgs(
  args: readonly string[],
  valueFlags: ReadonlySet<string>,
  booleanFlags: ReadonlySet<string>,
  multiValueFlags: ReadonlySet<string> = new Set(),
): { ok: true; parsed: ParsedFlags } | { ok: false; message: string } {
  const flags = new Map<string, string | boolean>();
  const multiFlags = new Map<string, string[]>();
  const positionals: string[] = [];
  let stopFlags = false;

  for (let i = 0; i < args.length; i += 1) {
    const token = args[i]!;
    if (!stopFlags && token === '--') {
      stopFlags = true;
      continue;
    }
    if (!stopFlags && token.startsWith('-') && token.length > 1) {
      const isLong = token.startsWith('--');
      const eq = token.indexOf('=');
      const rawName = eq >= 0 ? token.slice(0, eq) : token;
      const inlineValue = eq >= 0 ? token.slice(eq + 1) : undefined;
      const name = isLong ? rawName : SHORT_FLAG_ALIASES[rawName];
      if (!name) {
        return { ok: false, message: `Unknown option "${rawName}".` };
      }
      if (booleanFlags.has(name)) {
        if (inlineValue !== undefined) {
          return { ok: false, message: `Flag ${rawName} does not accept a value.` };
        }
        flags.set(name, true);
        continue;
      }
      if (valueFlags.has(name) || multiValueFlags.has(name)) {
        let value: string;
        if (inlineValue !== undefined) {
          value = inlineValue;
        } else {
          const next = args[i + 1];
          const nextShortKey =
            next !== undefined && next.startsWith('-') && !next.startsWith('--') && next.length > 1
              ? (next.includes('=') ? next.slice(0, next.indexOf('=')) : next)
              : undefined;
          if (
            next === undefined ||
            (next.startsWith('--') && next !== '-') ||
            (nextShortKey !== undefined && Object.hasOwn(SHORT_FLAG_ALIASES, nextShortKey))
          ) {
            return { ok: false, message: `Missing value for ${rawName}.` };
          }
          value = next;
          i += 1;
        }
        flags.set(name, value);
        if (multiValueFlags.has(name)) {
          const list = multiFlags.get(name) ?? [];
          list.push(value);
          multiFlags.set(name, list);
        }
        continue;
      }
      return { ok: false, message: `Unknown option "${rawName}".` };
    }
    positionals.push(token);
  }

  return { ok: true, parsed: { flags, multiFlags, positionals } };
}

export function validateSavedCoralSource(source: string): {
  valid: boolean;
  complete: boolean;
  graph?: SuccessorSourceGraph028;
  coreGraph?: unknown;
  diagnostics: CliDiagnostic[];
} {
  if (detectFormat(source).format === 'coral-document') {
    return { valid: false, complete: false, diagnostics: [WORKSPACE_JSON_UNSUPPORTED_DIAGNOSTIC] };
  }
  const document = parseInstalledDocument028(source);
  const syntaxDiagnostics: CliDiagnostic[] = [
    ...document.header.diagnostics.map((d) => toCliDiagnostic({ ...d, severity: 'error' })),
    ...document.syntax.diagnostics.map((d) => toCliDiagnostic(d)),
  ];
  if (syntaxDiagnostics.some((d) => d.severity === 'error')) {
    return { valid: false, complete: false, diagnostics: syntaxDiagnostics };
  }

  const verified = verifyPortableSuccessorSource028(source);
  if (verified.diagnostics.length > 0 || !verified.graph) {
    return {
      valid: false,
      complete: false,
      diagnostics: [
        ...syntaxDiagnostics,
        ...verified.diagnostics.map((d) => toCliDiagnostic({ ...d, severity: d.severity ?? 'error' })),
      ],
    };
  }

  const graph = verified.graph;
  const nodeDeclarations = document.syntax.statements.filter(
    (item): item is CandidateNodeSyntax => item.kind === 'node',
  );
  const vocabularyWarnings = sourceNodeVocabularyWarnings028(
    nodeDeclarations,
    resolveSuccessorGraphNodes028(graph),
  ).map((d) => toCliDiagnostic(d));
  const core = successorCoreValidationInput029(graph);
  const structural = validateGraphIRSuccessor(core.graph, core.options);
  const model = structural.errors.length === 0
    ? validateGraphIRSuccessorWithCatalog(core.graph, core.snapshot, core.options)
    : structural;
  const diagnostics: CliDiagnostic[] = [
    ...syntaxDiagnostics,
    ...vocabularyWarnings,
    ...model.errors.map((issue) => ({
      severity: 'error' as const,
      code: issue.code,
      message: `${issue.message} (GraphIR path ${issue.path})`,
    })),
    ...model.warnings.map((issue) => ({
      severity: 'warning' as const,
      code: issue.code,
      message: `${issue.message} (GraphIR path ${issue.path})`,
    })),
  ];
  if (!model.valid && model.errors.length === 0) {
    diagnostics.push({
      severity: 'error',
      code: 'coral.validate.successor.invalid',
      message: 'The installed GraphIR successor validator rejected the portable model.',
    });
  }
  const complete = Boolean(model.valid && model.verification.complete && model.verification.scope === 'full');
  if (!model.errors.length && !complete) {
    diagnostics.push({
      severity: 'warning',
      code: 'coral.validate.successor-portability.unverified',
      message: 'The installed GraphIR successor validator did not establish complete portable verification.',
    });
  }

  return {
    valid: !diagnostics.some((d) => d.severity === 'error'),
    complete,
    graph,
    coreGraph: core.graph,
    diagnostics,
  };
}

async function handleValidateCommand(args: readonly string[], io: CoralCliIo): Promise<number> {
  const parsed = parseCommandArgs(args, new Set(), new Set(['--strict', '--help']));
  if (!parsed.ok) return usageError(io, parsed.message);
  if (parsed.parsed.flags.has('--help')) {
    io.writeStdout(USAGE);
    return 0;
  }
  if (parsed.parsed.positionals.length > 1) {
    return usageError(io, 'validate accepts at most one [file] argument.');
  }
  const input = await readInput(parsed.parsed.positionals[0], io);
  if (!input.ok) return input.code;

  const strict = parsed.parsed.flags.has('--strict');
  const checked = validateSavedCoralSource(input.text);
  const warnings = checked.diagnostics.filter((d) => d.severity !== 'error');
  const errors = checked.diagnostics.filter((d) => d.severity === 'error');
  if (errors.length > 0 || (strict && warnings.length > 0)) {
    writeDiagnostics(io, checked.diagnostics);
    return 1;
  }
  if (warnings.length > 0) {
    writeDiagnostics(io, warnings);
  }
  return 0;
}

export async function renderSavedCoralSvgOrHtml(
  source: string,
  options: {
    format: 'svg' | 'html';
    normalizedStyle: PublishStyle;
    theme: 'light' | 'dark';
    direction?: PublishDirection;
    strict: boolean;
  },
): Promise<
  | { ok: true; artifact: string; notices: CliDiagnostic[] }
  | { ok: false; diagnostics: CliDiagnostic[] }
> {
  if (detectFormat(source).format === 'coral-document') {
    return { ok: false, diagnostics: [WORKSPACE_JSON_UNSUPPORTED_DIAGNOSTIC] };
  }

  const installedDocument = parseInstalledDocument028(source);
  const syntaxErrors = [
    ...installedDocument.header.diagnostics.map((d) => toCliDiagnostic({ ...d, severity: 'error' })),
    ...installedDocument.syntax.diagnostics
      .filter((d) => d.severity === 'error')
      .map((d) => toCliDiagnostic(d)),
  ];
  if (syntaxErrors.length > 0 || !installedDocument.header.header) {
    return {
      ok: false,
      diagnostics:
        syntaxErrors.length > 0
          ? syntaxErrors
          : [{ severity: 'error', code: 'header.diagram.required', message: 'Coral @diagram header is required.' }],
    };
  }

  const sourceProjection = projectInstalledSourceToSuccessor028(source);
  if (!sourceProjection.graph) {
    return {
      ok: false,
      diagnostics:
        sourceProjection.diagnostics.length > 0
          ? sourceProjection.diagnostics.map((d) => toCliDiagnostic({ ...d, severity: d.severity ?? 'error' }))
          : [{ severity: 'error', code: 'coral.successor.projection.unsupported', message: 'The saved Coral source cannot be projected without loss.' }],
    };
  }

  const successorGraph = sourceProjection.graph;
  const fragmentDeclarations = installedDocument.syntax.statements.filter(
    (item): item is CandidateFragmentSyntax => item.kind === 'fragment',
  );
  if (successorGraph.interaction) {
    const fragmentIssues = sequenceFragmentDisplayDiagnostics028(fragmentDeclarations, successorGraph);
    if (fragmentIssues.length > 0) {
      return { ok: false, diagnostics: fragmentIssues.map((d) => toCliDiagnostic(d)) };
    }
  }
  const portDeclarations = installedDocument.syntax.statements.filter(
    (item): item is CandidatePortSyntax => item.kind === 'port',
  );
  if (successorGraph.interaction && portDeclarations.length > 0) {
    return {
      ok: false,
      diagnostics: sequenceSourcePortCapabilityDiagnostics028(portDeclarations).map((d) =>
        toCliDiagnostic({ ...d, severity: 'error' }),
      ),
    };
  }
  if (successorGraph.interaction) {
    const integrity = assessInstalledSuccessorSourceIntegrity028(installedDocument, successorGraph);
    if (integrity.length > 0) {
      return {
        ok: false,
        diagnostics: integrity.map((d) => toCliDiagnostic({ ...d, severity: 'error' })),
      };
    }
  }

  let displayGraph: GraphIR;
  let semanticInterpretations: ReturnType<typeof successorSourceDisplayWithSemanticPorts028>['semanticInterpretations'] | undefined;
  try {
    if (successorGraph.interaction) {
      displayGraph = successorSourceDisplay028(successorGraph);
    } else {
      const paired = successorSourceDisplayWithSemanticPorts028(successorGraph);
      displayGraph = paired.display;
      semanticInterpretations = paired.semanticInterpretations;
    }
  } catch (cause) {
    const diag = successorDisplayFailureDiagnostic028(
      cause,
      successorGraph,
      installedDocument,
      'coral.successor.display.unsupported',
    );
    return { ok: false, diagnostics: [toCliDiagnostic({ ...diag, severity: 'error' })] };
  }

  const catalogInterpretations = semanticInterpretations ?? resolveSuccessorGraphNodes028(successorGraph);
  const sourceIssues = [
    ...sourceNodeCatalogChoiceDiagnostics028(
      installedDocument.syntax.statements.filter((item): item is CandidateNodeSyntax => item.kind === 'node'),
      catalogInterpretations,
    ),
    ...sourcePortDeclarationDiagnostics028(portDeclarations, catalogInterpretations),
  ];
  if (sourceIssues.length > 0) {
    return { ok: false, diagnostics: sourceIssues.map((d) => toCliDiagnostic({ ...d, severity: 'error' })) };
  }

  const validation = validateIR(spatialValidationGraph028(displayGraph));
  const portReferences = semanticInterpretations
    ? assessSuccessorSourcePortReferences028(
      successorGraph,
      installedWrittenPortReferenceRanges028(installedDocument),
      semanticInterpretations,
    )
    : undefined;
  const portableErrors = validation.errors.filter(
    (err) => err.code !== 'INVALID_PORT_REFERENCE' || !portReferences?.supersededGraphIrPaths.has(err.path),
  );
  if (portableErrors.length > 0) {
    return {
      ok: false,
      diagnostics: portableErrors.map((err) => ({
        severity: 'error',
        code: err.code,
        message: `${err.path || '/'}: ${err.message}`,
      })),
    };
  }
  const semanticPortErrors = portReferences?.assessments.flatMap(({ assessment }) => assessment.diagnostics) ?? [];
  if (semanticPortErrors.length > 0) {
    return {
      ok: false,
      diagnostics: semanticPortErrors.map((d) => toCliDiagnostic({ ...d, severity: 'error' })),
    };
  }
  if (isSequenceGraph(displayGraph)) {
    const seqIssues = validateSequenceInteraction(displayGraph);
    if (seqIssues.length > 0) {
      return {
        ok: false,
        diagnostics: seqIssues.map((d) => ({ severity: 'error', code: d.code, message: d.message })),
      };
    }
  }

  const edgeStatements = installedDocument.syntax.statements.filter((item) => item.kind === 'edge');
  const notices: CliDiagnostic[] = [
    ...sourceLayoutCapabilityNotices028(successorGraph, edgeStatements).map((d) => toCliDiagnostic(d)),
    ...sourceSemanticCapabilityNotices028(
      successorGraph,
      installedDocument.syntax.statements.filter((item): item is CandidateNodeSyntax => item.kind === 'node'),
      edgeStatements,
    ).map((d) => toCliDiagnostic(d)),
  ];

  if (options.strict) {
    const checked = validateSavedCoralSource(source);
    const strictDiags = [...checked.diagnostics, ...notices];
    if (strictDiags.some((d) => d.severity === 'error' || d.severity === 'warning')) {
      return { ok: false, diagnostics: strictDiags };
    }
  }

  const direction = options.direction ?? installedDocument.syntax.layoutOptions028?.direction ?? 'RIGHT';
  const isParrotfish = options.normalizedStyle === 'parrotfish';
  const svgOptions: SvgOptions = {
    theme: options.theme,
    style: options.normalizedStyle === 'lowfi' ? 'lowfi' : 'hifi',
    renderStyle: options.normalizedStyle === 'parrotfish' ? 'hifi' : options.normalizedStyle,
    ...(isParrotfish ? { parrotfish: PARROTFISH_MODEL_0215 } : {}),
    layoutDirection: direction,
    notation: installedDocument.header.header.diagramType,
  };

  try {
    const laidOut = await layoutGraphForSvg(displayGraph, {
      direction,
      svgOptions,
      ...(semanticInterpretations ? { semanticInterpretations } : {}),
    });
    const renderOptions = {
      ...svgOptions,
      edgeRoutes: laidOut.edgeRoutes,
      semanticGraph: displayGraph,
      successorSource: successorGraph,
    };
    const artifact = options.format === 'html'
      ? renderHtml(laidOut, renderOptions)
      : renderSvg(laidOut, renderOptions);

    return {
      ok: true,
      artifact: artifact.endsWith('\n') ? artifact : `${artifact}\n`,
      notices,
    };
  } catch (error) {
    if (error instanceof RenderCapabilityError || error instanceof SpatialLayoutError) {
      const located = sourceSpatialFailureDiagnostics028(error, installedDocument);
      return {
        ok: false,
        diagnostics:
          located.length > 0
            ? located.map((d) => toCliDiagnostic({ ...d, severity: 'error' }))
            : [{ severity: 'error', code: 'coral.cli.render.capability', message: error.message }],
      };
    }
    return {
      ok: false,
      diagnostics: [{
        severity: 'error',
        code: 'coral.cli.render.failed',
        message: error instanceof Error ? error.message : String(error),
      }],
    };
  }
}

async function emitRenderedOutput(
  io: CoralCliIo,
  outPath: string | undefined,
  content: string,
): Promise<boolean> {
  if (!outPath || outPath === '-') {
    io.writeStdout(content);
    return true;
  }
  try {
    await writeFileCreatingParents(io, outPath, content);
    return true;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    writeDiagnostics(io, [{
      severity: 'error',
      code: 'coral.cli.io.error',
      message: `Could not write "${outPath}": ${detail}`,
    }]);
    return false;
  }
}

function inferRenderFormatFromOutPath(
  outPath: string | undefined,
): 'svg' | 'html' | 'txt' | 'ascii' | undefined {
  if (!outPath) return undefined;
  const lower = outPath.toLowerCase();
  if (lower.endsWith('.svg')) return 'svg';
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'html';
  if (lower.endsWith('.txt')) return 'txt';
  if (lower.endsWith('.ascii')) return 'ascii';
  return undefined;
}

function inferFromMermaidFormatFromOutPath(
  outPath: string | undefined,
): 'coral' | 'svg' | 'html' | 'txt' | 'ascii' | 'pr-comment' | undefined {
  if (!outPath) return undefined;
  const lower = outPath.toLowerCase();
  if (lower.endsWith('.coral')) return 'coral';
  if (lower.endsWith('.svg')) return 'svg';
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'html';
  if (lower.endsWith('.txt')) return 'txt';
  if (lower.endsWith('.ascii')) return 'ascii';
  if (lower.endsWith('.md')) return 'pr-comment';
  return undefined;
}

async function handleRenderCommand(args: readonly string[], io: CoralCliIo): Promise<number> {
  const parsed = parseCommandArgs(
    args,
    new Set(['--format', '--style', '--theme', '--direction', '--out', '--columns', '--profile', '--page', '--page-height',
      '--charset', '--density', '--comment', '--comment-prefix', '--legend', '--eol', '--page-width', '--monotrue-capability']),
    new Set(['--help', '--strict']),
  );
  if (!parsed.ok) return usageError(io, parsed.message);
  if (parsed.parsed.flags.has('--help')) {
    io.writeStdout(USAGE);
    return 0;
  }
  if (parsed.parsed.positionals.length > 1) {
    return usageError(io, 'render accepts at most one [file] argument.');
  }

  const outPath = parsed.parsed.flags.get('--out') as string | undefined;
  const format =
    (parsed.parsed.flags.get('--format') as string | undefined) ??
    inferRenderFormatFromOutPath(outPath);
  if (format !== 'svg' && format !== 'html' && format !== 'ascii' && format !== 'txt') {
    return usageError(io, 'render requires --format svg|html|txt|ascii (or --out with .svg, .html, .txt, or .ascii extension).');
  }

  const rawStyle = (parsed.parsed.flags.get('--style') as string | undefined) ?? 'lowfi';
  if (
    rawStyle !== 'lowfi' &&
    rawStyle !== 'hifi' &&
    rawStyle !== 'anemone' &&
    rawStyle !== 'ane' &&
    rawStyle !== 'parrotfish' &&
    rawStyle !== 'pf'
  ) {
    return usageError(io, `Unsupported --style "${rawStyle}". Expected lowfi, hifi, anemone, ane, parrotfish, or pf.`);
  }
  const normalizedStyle: PublishStyle = rawStyle === 'ane'
    ? 'anemone'
    : rawStyle === 'pf'
      ? 'parrotfish'
      : rawStyle;

  const rawTheme = (parsed.parsed.flags.get('--theme') as string | undefined) ?? 'light';
  if (rawTheme !== 'light' && rawTheme !== 'dark') {
    return usageError(io, `Unsupported --theme "${rawTheme}". Expected light or dark.`);
  }

  const rawDirection = parsed.parsed.flags.get('--direction') as string | undefined;
  if (
    rawDirection !== undefined &&
    rawDirection !== 'RIGHT' &&
    rawDirection !== 'DOWN' &&
    rawDirection !== 'LEFT' &&
    rawDirection !== 'UP'
  ) {
    return usageError(io, `Unsupported --direction "${rawDirection}". Expected RIGHT, DOWN, LEFT, or UP.`);
  }

  const strict = parsed.parsed.flags.has('--strict');

  const textOptions: RenderTextOptions = {
    ...(rawDirection ? { direction: rawDirection } : {}),
  };
  const textFlags = { '--profile': 'profile', '--page': 'page', '--columns': 'columns', '--page-height': 'pageHeight', '--page-width': 'pageWidth',
    '--charset': 'charset', '--density': 'density', '--comment': 'commentStyle', '--comment-prefix': 'commentPrefix',
    '--eol': 'eol', '--legend': 'legend' } as const;
  for (const [flag, key] of Object.entries(textFlags)) {
    const value = parsed.parsed.flags.get(flag);
    if (value === undefined) continue;
    if (format !== 'ascii' && format !== 'txt') {
      if (flag === '--columns' && [40, 80, 120].includes(Number(value))) continue;
      return usageError(io, `${flag} requires txt or ascii.`);
    }
    Object.assign(textOptions, { [key]: key === 'columns' || key === 'pageHeight' || key === 'pageWidth' ? Number(value) : value });
  }
  if (
    (format === 'ascii' || format === 'txt') &&
    textOptions.profile === undefined &&
    ((textOptions.commentStyle !== undefined && textOptions.commentStyle !== 'none') ||
      textOptions.commentPrefix !== undefined)
  ) {
    textOptions.profile = 'comment';
  }
  if (strict && (format === 'ascii' || format === 'txt')) {
    textOptions.strict = true;
  }
  const capabilityFile = parsed.parsed.flags.get('--monotrue-capability');
  if (typeof capabilityFile === 'string') {
    if (format !== 'ascii' && format !== 'txt') return usageError(io, '--monotrue-capability requires txt or ascii.');
    try {
      textOptions.monoTrue = JSON.parse(await io.readFileText(capabilityFile));
    } catch (error) {
      writeDiagnostics(io, [{ severity: 'error', code: 'coral.cli.capability.invalid', message: String(error) }]);
      return 1;
    }
  }
  if (format === 'ascii') textOptions.charset ??= 'ascii';
  try { textSettings(textOptions, []); }
  catch (error) { return usageError(io, error instanceof Error ? error.message : String(error)); }
  const input = await readInput(parsed.parsed.positionals[0], io);
  if (!input.ok) return input.code;
  const source = input.text;
  if (detectFormat(source).format === 'coral-document') {
    writeDiagnostics(io, [WORKSPACE_JSON_UNSUPPORTED_DIAGNOSTIC]);
    return 1;
  }
  if (format === 'ascii' || format === 'txt') {
    if (strict) {
      const checked = validateSavedCoralSource(source);
      if (checked.diagnostics.some((d) => d.severity === 'error' || d.severity === 'warning')) {
        writeDiagnostics(io, checked.diagnostics);
        return 1;
      }
    }
    try {
      const result = await renderText(source, textOptions);
      if (strict && result.diagnostics.some((d) => d.severity === 'error' || d.severity === 'warning')) {
        writeDiagnostics(io, result.diagnostics);
        return 1;
      }
      writeDiagnostics(io, result.diagnostics);
      return (await emitRenderedOutput(io, outPath, result.text)) ? 0 : 1;
    } catch (error) {
      writeDiagnostics(io, error instanceof TextRenderError ? error.diagnostics :
        [{ severity: 'error', code: 'coral.cli.render.failed', message: String(error) }]);
      return 1;
    }
  }

  const rendered = await renderSavedCoralSvgOrHtml(source, {
    format,
    normalizedStyle,
    theme: rawTheme,
    direction: rawDirection,
    strict,
  });
  if (!rendered.ok) {
    writeDiagnostics(io, rendered.diagnostics);
    return 1;
  }
  if (rendered.notices.length > 0) {
    writeDiagnostics(io, rendered.notices);
  }
  return (await emitRenderedOutput(io, outPath, rendered.artifact)) ? 0 : 1;
}

const MERMAID_TOP5_KINDS = new Set(['flowchart', 'sequence', 'class', 'er', 'state']);
function isMermaidTop5Kind(kind: string | null | undefined): boolean {
  return typeof kind === 'string' && MERMAID_TOP5_KINDS.has(kind);
}

async function handleConvertCommand(args: readonly string[], io: CoralCliIo): Promise<number> {
  const parsed = parseCommandArgs(
    args,
    new Set(['--from', '--to', '--flowchart-target', '--edge-style-mode', '--state-target-edition', '--target-edition']),
    new Set(['--strict', '--help']),
  );
  if (!parsed.ok) return usageError(io, parsed.message);
  if (parsed.parsed.flags.has('--help')) {
    io.writeStdout(USAGE);
    return 0;
  }
  if (parsed.parsed.positionals.length > 1) {
    return usageError(io, 'convert accepts at most one [file] argument.');
  }

  const rawFrom = (parsed.parsed.flags.get('--from') as string | undefined) ?? 'auto';
  if (rawFrom !== 'auto' && rawFrom !== 'coral' && rawFrom !== 'mermaid' && rawFrom !== 'dot' && rawFrom !== 'plantuml') {
    return usageError(io, `Unsupported --from "${rawFrom}". Expected auto, coral, mermaid, dot, or plantuml.`);
  }

  const rawTo = (parsed.parsed.flags.get('--to') as string | undefined) ?? 'coral';
  if (rawTo !== 'coral' && rawTo !== 'json') {
    return usageError(io, `Unsupported --to "${rawTo}". Expected coral or json.`);
  }

  const rawFlowchartTarget = (parsed.parsed.flags.get('--flowchart-target') as string | undefined) ?? 'flowchart';
  if (rawFlowchartTarget !== 'flowchart' && rawFlowchartTarget !== 'block' && rawFlowchartTarget !== 'architecture') {
    return usageError(io, `Unsupported --flowchart-target "${rawFlowchartTarget}". Expected flowchart, block, or architecture.`);
  }
  const flowchartTarget: FlowchartTargetNotation = rawFlowchartTarget;

  const rawEdgeStyleMode = (parsed.parsed.flags.get('--edge-style-mode') as string | undefined) ?? 'visual-safe';
  if (rawEdgeStyleMode !== 'visual-safe' && rawEdgeStyleMode !== 'portable') {
    return usageError(io, `Unsupported --edge-style-mode "${rawEdgeStyleMode}". Expected visual-safe or portable.`);
  }
  const edgeStyleMode: EdgeStyleMode = rawEdgeStyleMode;

  const rawTargetEdition = parsed.parsed.flags.get('--target-edition') as string | undefined;
  if (rawTargetEdition !== undefined &&
    rawTargetEdition !== '0.2.14' && rawTargetEdition !== '0.2.17' &&
    rawTargetEdition !== '0.2.21' && rawTargetEdition !== '0.2.24') {
    return usageError(io, `Unsupported --target-edition "${rawTargetEdition}". Expected 0.2.14, 0.2.17, 0.2.21, or 0.2.24.`);
  }
  const targetEdition = rawTargetEdition as '0.2.14' | '0.2.17' | '0.2.21' | '0.2.24' | undefined;

  const rawStateEdition = parsed.parsed.flags.get('--state-target-edition') as string | undefined;
  if (rawStateEdition !== undefined &&
    rawStateEdition !== '0.2.24' && rawStateEdition !== '0.2.21' &&
    rawStateEdition !== '0.2.17' && rawStateEdition !== '0.2.8') {
    return usageError(io, `Unsupported --state-target-edition "${rawStateEdition}". Expected 0.2.24, 0.2.21, 0.2.17, or 0.2.8.`);
  }
  const stateTargetEdition: StateTargetEdition =
    rawStateEdition ?? (targetEdition === '0.2.24' ? '0.2.24' : targetEdition === '0.2.21' ? '0.2.21' : '0.2.17');

  const strict = parsed.parsed.flags.has('--strict');

  const input = await readInput(parsed.parsed.positionals[0], io);
  if (!input.ok) return input.code;
  const content = input.text;

  let sourceFormat: 'coral' | 'mermaid' | 'dot' | 'plantuml';
  if (rawFrom === 'auto') {
    const detected = detectFormat(content).format;
    if (detected === 'mermaid' || detected === 'dot' || detected === 'plantuml' || detected === 'coral') {
      sourceFormat = detected;
    } else {
      sourceFormat = 'coral';
    }
  } else {
    sourceFormat = rawFrom;
  }

  if (sourceFormat === 'coral') {
    const checked = validateSavedCoralSource(content);
    if (!checked.valid || !checked.graph) {
      writeDiagnostics(io, checked.diagnostics);
      return 1;
    }
    const warnings = checked.diagnostics.filter((d) => d.severity !== 'error');
    if (strict && warnings.length > 0) {
      writeDiagnostics(io, checked.diagnostics);
      return 1;
    }
    if (rawTo === 'coral') {
      if (warnings.length > 0) writeDiagnostics(io, warnings);
      io.writeStdout(content);
      return 0;
    }
    const refusals = graphIrExportRefusal029(checked.graph, content);
    if (refusals.length > 0) {
      writeDiagnostics(io, refusals.map((r) => toCliDiagnostic({ ...r, severity: 'error' })));
      return 1;
    }
    if (!checked.complete || !checked.coreGraph) {
      writeDiagnostics(io, [{
        severity: 'error',
        code: 'coral.cli.convert.unverified',
        message: 'Successor model verification was incomplete.',
      }]);
      return 1;
    }
    if (warnings.length > 0) writeDiagnostics(io, warnings);
    io.writeStdout(`${JSON.stringify(checked.coreGraph, null, 2)}\n`);
    return 0;
  }

  let mermaidTranspiledDiagnostics: CliDiagnostic[] | undefined;
  if (sourceFormat === 'mermaid') {
    const transpiled = transpileAndVerifyMermaidToCoral(content, {
      mode: strict ? 'strict' : 'best-effort',
      flowchartTarget,
      edgeStyleMode,
      stateTargetEdition,
      ...(targetEdition ? { targetEdition } : {}),
    });
    const lossSummary = transpiled.lossSummary.semanticCount === undefined
      ? recomputeTranspileLossSummary(transpiled.diagnostics)
      : transpiled.lossSummary;
    const semanticCount = lossSummary.semanticCount ?? 0;
    const layoutCount = lossSummary.layoutCount ?? 0;
    const cosmeticCount = lossSummary.cosmeticCount ?? 0;
    const totalCategoryCount = semanticCount + layoutCount + cosmeticCount;
    const diagnostics = transpiled.diagnostics.map((d) => toCliDiagnostic({
      ...d,
      lossCategory: d.lossCategory ?? classifyTranspileLossCategory(d.code),
    }));
    mermaidTranspiledDiagnostics = diagnostics;
    if (rawTo === 'coral') {
      if (!transpiled.ok || !transpiled.coral) {
        if (totalCategoryCount > 0) {
          io.writeStderr(
            `Conversion summary: ${semanticCount} semantic, ${layoutCount} layout, ${cosmeticCount} cosmetic.\n`,
          );
        }
        writeDiagnostics(io, diagnostics);
        return 1;
      }
      const notes = diagnostics.filter((d) => d.severity !== 'error');
      if (totalCategoryCount > 0 || notes.length > 0) {
        io.writeStderr(
          `Conversion summary: ${semanticCount} semantic, ${layoutCount} layout, ${cosmeticCount} cosmetic.\n`,
        );
        writeDiagnostics(io, notes);
      }
      io.writeStdout(transpiled.coral.endsWith('\n') ? transpiled.coral : `${transpiled.coral}\n`);
      return 0;
    }
    if (isMermaidTop5Kind(transpiled.detectedKind)) {
      if (!transpiled.ok || !transpiled.coral) {
        if (totalCategoryCount > 0) {
          io.writeStderr(
            `Conversion summary: ${semanticCount} semantic, ${layoutCount} layout, ${cosmeticCount} cosmetic.\n`,
          );
        }
        writeDiagnostics(io, diagnostics);
        return 1;
      }
      const checked = validateSavedCoralSource(transpiled.coral);
      if (!checked.valid || !checked.graph) {
        writeDiagnostics(io, checked.diagnostics);
        return 1;
      }
      const warnings = checked.diagnostics.filter((d) => d.severity !== 'error');
      if (strict && warnings.length > 0) {
        writeDiagnostics(io, checked.diagnostics);
        return 1;
      }
      const refusals = graphIrExportRefusal029(checked.graph, transpiled.coral);
      if (refusals.length > 0) {
        writeDiagnostics(io, refusals.map((r) => toCliDiagnostic({ ...r, severity: 'error' })));
        return 1;
      }
      if (!checked.complete || !checked.coreGraph) {
        writeDiagnostics(io, [{
          severity: 'error',
          code: 'coral.cli.convert.unverified',
          message: 'Successor model verification was incomplete.',
        }]);
        return 1;
      }
      const notes = diagnostics.filter((d) => d.severity !== 'error');
      if (totalCategoryCount > 0 || notes.length > 0) {
        io.writeStderr(
          `Conversion summary: ${semanticCount} semantic, ${layoutCount} layout, ${cosmeticCount} cosmetic.\n`,
        );
        writeDiagnostics(io, notes);
      }
      if (warnings.length > 0) writeDiagnostics(io, warnings);
      io.writeStdout(`${JSON.stringify(checked.coreGraph, null, 2)}\n`);
      return 0;
    }
  }

  if (rawTo === 'coral') {
    writeDiagnostics(io, [{
      severity: 'error',
      code: 'coral.cli.writer.unavailable',
      message: `No verified Coral source writer is available for "${sourceFormat}" input.`,
    }]);
    return 1;
  }

  // External format -> GraphIR JSON
  let imported: { success: boolean; graph?: GraphIR; diagnostics: Diagnostic[] };
  if (sourceFormat === 'mermaid') {
    imported = parseMermaid(content);
  } else if (sourceFormat === 'dot') {
    imported = parseDot(content);
  } else {
    imported = parsePlantUml(content);
  }

  const diagnostics = imported.diagnostics.map((d) => toCliDiagnostic(d));
  if (!imported.success || !imported.graph || imported.graph.nodes.length === 0) {
    const unsupportedMermaid = sourceFormat === 'mermaid' &&
      mermaidTranspiledDiagnostics?.some((d) => d.code === 'mermaid.diagram.unsupported');
    const out = unsupportedMermaid ? mermaidTranspiledDiagnostics! : diagnostics;
    writeDiagnostics(
      io,
      out.length > 0
        ? out
        : [{ severity: 'error', code: 'coral.cli.import.empty', message: `Could not parse any nodes from ${sourceFormat} input.` }],
    );
    return 1;
  }
  const notes = diagnostics.filter((d) => d.severity !== 'error');
  if (strict && notes.length > 0) {
    writeDiagnostics(io, diagnostics);
    return 1;
  }
  if (notes.length > 0) {
    writeDiagnostics(io, notes);
  }
  io.writeStdout(`${JSON.stringify(imported.graph, null, 2)}\n`);
  return 0;
}

async function handleDiffCommand(args: readonly string[], io: CoralCliIo): Promise<number> {
  const parsed = parseCommandArgs(
    args,
    new Set(['--overlay-out', '--markdown-out', '--tolerance']),
    new Set(['--json', '--help']),
  );
  if (!parsed.ok) return usageError(io, parsed.message);
  if (parsed.parsed.flags.has('--help')) {
    io.writeStdout(USAGE);
    return 0;
  }
  if (parsed.parsed.positionals.length !== 2) {
    return usageError(io, 'diff requires exactly two arguments: <before.svg> <after.svg>.');
  }

  let tolerancePx = 0.5;
  const rawTolerance = parsed.parsed.flags.get('--tolerance');
  if (typeof rawTolerance === 'string') {
    const n = Number(rawTolerance);
    if (!Number.isFinite(n) || n < 0) {
      return usageError(io, `Invalid --tolerance "${rawTolerance}". Expected a non-negative number.`);
    }
    tolerancePx = n;
  }

  return executeDiffCommand(
    {
      beforePath: parsed.parsed.positionals[0]!,
      afterPath: parsed.parsed.positionals[1]!,
      overlayOut: parsed.parsed.flags.get('--overlay-out') as string | undefined,
      markdownOut: parsed.parsed.flags.get('--markdown-out') as string | undefined,
      json: parsed.parsed.flags.has('--json'),
      tolerancePx,
    },
    io,
  );
}

async function handlePublishCommand(args: readonly string[], io: CoralCliIo): Promise<number> {
  const parsed = parseCommandArgs(
    args,
    new Set([
      '--out-dir',
      '--style',
      '--theme',
      '--direction',
      '--manifest',
      '--diff-base',
      '--diff-out-dir',
      '--summary-out',
      '--tolerance',
    ]),
    new Set(['--strict', '--check', '--prune-check', '--json', '--help']),
    new Set(['--format']),
  );
  if (!parsed.ok) return usageError(io, parsed.message);
  if (parsed.parsed.flags.has('--help')) {
    io.writeStdout(USAGE);
    return 0;
  }

  const rawFormats = parsed.parsed.multiFlags.get('--format') ?? ['svg'];
  const formats: PublishFormat[] = [];
  for (const entry of rawFormats) {
    for (const part of entry.split(',').map((s) => s.trim()).filter(Boolean)) {
      if (part !== 'svg' && part !== 'txt' && part !== 'ascii') {
        return usageError(io, `Unsupported --format "${part}". Expected svg, txt, or ascii.`);
      }
      if (!formats.includes(part)) formats.push(part);
    }
  }
  if (formats.length === 0) {
    return usageError(io, 'publish requires at least one valid --format (svg, txt, or ascii).');
  }

  const rawStyle = (parsed.parsed.flags.get('--style') as string | undefined) ?? 'lowfi';
  if (
    rawStyle !== 'lowfi' &&
    rawStyle !== 'hifi' &&
    rawStyle !== 'anemone' &&
    rawStyle !== 'ane' &&
    rawStyle !== 'parrotfish' &&
    rawStyle !== 'pf'
  ) {
    return usageError(io, `Unsupported --style "${rawStyle}". Expected lowfi, hifi, anemone, ane, parrotfish, or pf.`);
  }
  const style: PublishStyle = rawStyle === 'ane'
    ? 'anemone'
    : rawStyle === 'pf'
      ? 'parrotfish'
      : rawStyle;

  const rawTheme = (parsed.parsed.flags.get('--theme') as string | undefined) ?? 'light';
  if (rawTheme !== 'light' && rawTheme !== 'dark' && rawTheme !== 'both') {
    return usageError(io, `Unsupported --theme "${rawTheme}". Expected light, dark, or both.`);
  }
  const theme: PublishTheme = rawTheme;

  const rawDirection = parsed.parsed.flags.get('--direction') as string | undefined;
  if (
    rawDirection !== undefined &&
    rawDirection !== 'RIGHT' &&
    rawDirection !== 'DOWN' &&
    rawDirection !== 'LEFT' &&
    rawDirection !== 'UP'
  ) {
    return usageError(io, `Unsupported --direction "${rawDirection}". Expected RIGHT, DOWN, LEFT, or UP.`);
  }

  let tolerancePx = 0.5;
  const rawTolerance = parsed.parsed.flags.get('--tolerance');
  if (typeof rawTolerance === 'string') {
    const n = Number(rawTolerance);
    if (!Number.isFinite(n) || n < 0) {
      return usageError(io, `Invalid --tolerance "${rawTolerance}". Expected a non-negative number.`);
    }
    tolerancePx = n;
  }

  const renderArtifact: PublishArtifactRenderer = async (source, opts) => {
    if (opts.format === 'svg') {
      const rendered = await renderSavedCoralSvgOrHtml(source, {
        format: 'svg',
        normalizedStyle: opts.style,
        theme: opts.theme,
        direction: opts.direction,
        strict: opts.strict,
      });
      if (!rendered.ok) {
        return { ok: false, diagnostics: rendered.diagnostics };
      }
      return { ok: true, content: rendered.artifact, warnings: rendered.notices };
    }

    if (detectFormat(source).format === 'coral-document') {
      return { ok: false, diagnostics: [WORKSPACE_JSON_UNSUPPORTED_DIAGNOSTIC] };
    }
    if (opts.strict) {
      const checked = validateSavedCoralSource(source);
      if (checked.diagnostics.some((d) => d.severity === 'error' || d.severity === 'warning')) {
        return { ok: false, diagnostics: checked.diagnostics };
      }
    }
    try {
      const textOptions: RenderTextOptions = {
        ...(opts.format === 'ascii' ? { charset: 'ascii' } : {}),
        ...(opts.direction ? { direction: opts.direction } : {}),
        ...(opts.strict ? { strict: true } : {}),
      };
      const result = await renderText(source, textOptions);
      if (opts.strict && result.diagnostics.some((d) => d.severity === 'error' || d.severity === 'warning')) {
        return { ok: false, diagnostics: [...result.diagnostics] };
      }
      return { ok: true, content: result.text, warnings: [...result.diagnostics] };
    } catch (error) {
      return {
        ok: false,
        diagnostics: error instanceof TextRenderError
          ? [...error.diagnostics]
          : [{ severity: 'error', code: 'coral.cli.render.failed', message: String(error) }],
      };
    }
  };

  return executePublishCommand(
    {
      rawInputs: parsed.parsed.positionals,
      outDir: parsed.parsed.flags.get('--out-dir') as string | undefined,
      formats,
      style,
      theme,
      direction: rawDirection,
      strict: parsed.parsed.flags.has('--strict'),
      check: parsed.parsed.flags.has('--check'),
      pruneCheck: parsed.parsed.flags.has('--prune-check'),
      manifest: parsed.parsed.flags.get('--manifest') as string | undefined,
      diffBase: parsed.parsed.flags.get('--diff-base') as string | undefined,
      diffOutDir: parsed.parsed.flags.get('--diff-out-dir') as string | undefined,
      summaryOut: parsed.parsed.flags.get('--summary-out') as string | undefined,
      tolerancePx,
      json: parsed.parsed.flags.has('--json'),
      coralVersion: CLI_VERSION,
    },
    io,
    renderArtifact,
  );
}

async function handleGuideCommand(args: readonly string[], io: CoralCliIo): Promise<number> {
  const parsed = parseCommandArgs(
    args,
    new Set(['--edition']),
    new Set(['--list', '--json', '--help']),
  );
  if (!parsed.ok) return usageError(io, parsed.message);
  if (parsed.parsed.flags.has('--help')) {
    io.writeStdout(USAGE);
    return 0;
  }
  if (parsed.parsed.positionals.length > 1) {
    return usageError(io, 'guide accepts at most one [notation] argument.');
  }

  const listFlag = parsed.parsed.flags.has('--list');
  const jsonFlag = parsed.parsed.flags.has('--json');
  const rawEdition = parsed.parsed.flags.get('--edition') as string | undefined;
  const notationArg = parsed.parsed.positionals[0];

  if (rawEdition !== undefined && !isValidGuideEdition(rawEdition)) {
    return usageError(
      io,
      `Unsupported --edition "${rawEdition}". Expected ${GUIDE_VALID_EDITIONS.join(', ')}.`,
    );
  }

  if (listFlag && notationArg !== undefined) {
    return usageError(io, 'guide --list cannot be combined with a [notation] argument.');
  }

  if (listFlag || notationArg === undefined) {
    const entries = buildNotationList();
    if (jsonFlag) {
      io.writeStdout(`${JSON.stringify({ notations: entries }, null, 2)}\n`);
    } else {
      io.writeStdout(formatNotationListText(entries));
    }
    return 0;
  }

  const guide = buildNotationGuide(notationArg, rawEdition ?? GUIDE_DEFAULT_EDITION);
  if (!guide) {
    return usageError(io, formatUnknownNotationMessage(notationArg));
  }

  if (jsonFlag) {
    io.writeStdout(`${JSON.stringify(guide, null, 2)}\n`);
  } else {
    io.writeStdout(formatNotationGuideText(guide));
  }
  return 0;
}

async function handleFromMermaidCommand(args: readonly string[], io: CoralCliIo): Promise<number> {
  const parsed = parseCommandArgs(
    args,
    new Set([
      '--format',
      '--out',
      '--style',
      '--theme',
      '--direction',
      '--charset',
      '--editor-url',
      '--flowchart-target',
      '--edge-style-mode',
      '--state-target-edition',
      '--target-edition',
    ]),
    new Set(['--strict', '--no-open-url', '--print-url', '--help']),
  );
  if (!parsed.ok) return usageError(io, parsed.message);
  if (parsed.parsed.flags.has('--help')) {
    io.writeStdout(USAGE);
    return 0;
  }
  if (parsed.parsed.positionals.length > 1) {
    return usageError(io, 'from-mermaid accepts at most one [file] argument.');
  }

  const outPath = parsed.parsed.flags.get('--out') as string | undefined;
  const explicitFormat = parsed.parsed.flags.get('--format') as string | undefined;
  let rawFormat: string;
  if (explicitFormat !== undefined) {
    rawFormat = explicitFormat;
  } else if (outPath !== undefined && outPath !== '-') {
    const inferred = inferFromMermaidFormatFromOutPath(outPath);
    if (!inferred) {
      return usageError(
        io,
        `Cannot infer --format from --out "${outPath}". Expected .coral, .svg, .html, .htm, .txt, .ascii, or .md, or pass --format explicitly.`,
      );
    }
    rawFormat = inferred;
  } else {
    rawFormat = 'coral';
  }
  if (
    rawFormat !== 'coral' &&
    rawFormat !== 'svg' &&
    rawFormat !== 'html' &&
    rawFormat !== 'txt' &&
    rawFormat !== 'ascii' &&
    rawFormat !== 'pr-comment'
  ) {
    return usageError(
      io,
      `Unsupported --format "${rawFormat}". Expected coral, svg, html, txt, ascii, or pr-comment.`,
    );
  }

  const rawStyle = (parsed.parsed.flags.get('--style') as string | undefined) ?? 'anemone';
  if (
    rawStyle !== 'lowfi' &&
    rawStyle !== 'hifi' &&
    rawStyle !== 'anemone' &&
    rawStyle !== 'ane' &&
    rawStyle !== 'parrotfish' &&
    rawStyle !== 'pf'
  ) {
    return usageError(io, `Unsupported --style "${rawStyle}". Expected lowfi, hifi, anemone, ane, parrotfish, or pf.`);
  }
  const normalizedStyle: PublishStyle = rawStyle === 'ane'
    ? 'anemone'
    : rawStyle === 'pf'
      ? 'parrotfish'
      : rawStyle;

  const rawTheme = (parsed.parsed.flags.get('--theme') as string | undefined) ?? 'light';
  if (rawTheme !== 'light' && rawTheme !== 'dark') {
    return usageError(io, `Unsupported --theme "${rawTheme}". Expected light or dark.`);
  }

  const rawDirection = parsed.parsed.flags.get('--direction') as string | undefined;
  if (
    rawDirection !== undefined &&
    rawDirection !== 'RIGHT' &&
    rawDirection !== 'DOWN' &&
    rawDirection !== 'LEFT' &&
    rawDirection !== 'UP'
  ) {
    return usageError(io, `Unsupported --direction "${rawDirection}". Expected RIGHT, DOWN, LEFT, or UP.`);
  }

  const rawCharset = parsed.parsed.flags.get('--charset') as string | undefined;
  if (
    rawCharset !== undefined &&
    rawCharset !== 'ascii' &&
    rawCharset !== 'utf8-box' &&
    rawCharset !== 'monotrue-v1'
  ) {
    return usageError(io, `Unsupported --charset "${rawCharset}". Expected ascii, utf8-box, or monotrue-v1.`);
  }

  const rawFlowchartTarget = (parsed.parsed.flags.get('--flowchart-target') as string | undefined) ?? 'flowchart';
  if (rawFlowchartTarget !== 'flowchart' && rawFlowchartTarget !== 'block' && rawFlowchartTarget !== 'architecture') {
    return usageError(io, `Unsupported --flowchart-target "${rawFlowchartTarget}". Expected flowchart, block, or architecture.`);
  }
  const flowchartTarget: FlowchartTargetNotation = rawFlowchartTarget;

  const rawEdgeStyleMode = (parsed.parsed.flags.get('--edge-style-mode') as string | undefined) ?? 'visual-safe';
  if (rawEdgeStyleMode !== 'visual-safe' && rawEdgeStyleMode !== 'portable') {
    return usageError(io, `Unsupported --edge-style-mode "${rawEdgeStyleMode}". Expected visual-safe or portable.`);
  }
  const edgeStyleMode: EdgeStyleMode = rawEdgeStyleMode;

  const rawTargetEdition = parsed.parsed.flags.get('--target-edition') as string | undefined;
  if (
    rawTargetEdition !== undefined &&
    rawTargetEdition !== '0.2.14' &&
    rawTargetEdition !== '0.2.17' &&
    rawTargetEdition !== '0.2.21' &&
    rawTargetEdition !== '0.2.24'
  ) {
    return usageError(io, `Unsupported --target-edition "${rawTargetEdition}". Expected 0.2.14, 0.2.17, 0.2.21, or 0.2.24.`);
  }
  const targetEdition = rawTargetEdition as '0.2.14' | '0.2.17' | '0.2.21' | '0.2.24' | undefined;

  const rawStateEdition = parsed.parsed.flags.get('--state-target-edition') as string | undefined;
  if (
    rawStateEdition !== undefined &&
    rawStateEdition !== '0.2.24' &&
    rawStateEdition !== '0.2.21' &&
    rawStateEdition !== '0.2.17' &&
    rawStateEdition !== '0.2.8'
  ) {
    return usageError(io, `Unsupported --state-target-edition "${rawStateEdition}". Expected 0.2.24, 0.2.21, 0.2.17, or 0.2.8.`);
  }
  const stateTargetEdition: StateTargetEdition =
    rawStateEdition ?? (targetEdition === '0.2.24' ? '0.2.24' : targetEdition === '0.2.21' ? '0.2.21' : '0.2.17');

  const noOpenUrl = parsed.parsed.flags.has('--no-open-url');
  const printUrl = parsed.parsed.flags.has('--print-url');
  if (noOpenUrl && printUrl) {
    return usageError(io, '--print-url and --no-open-url cannot be combined.');
  }

  const rawEditorUrl =
    (parsed.parsed.flags.get('--editor-url') as string | undefined) ?? DEFAULT_CORAL_EDITOR_URL;
  const validatedEditorUrl = validateEditorBaseUrl(rawEditorUrl);
  if (!validatedEditorUrl.ok) {
    return usageError(io, validatedEditorUrl.message);
  }

  const strict = parsed.parsed.flags.has('--strict');

  const input = await readInput(parsed.parsed.positionals[0], io);
  if (!input.ok) return input.code;
  const content = input.text;

  const transpiled = transpileAndVerifyMermaidToCoral(content, {
    mode: strict ? 'strict' : 'best-effort',
    flowchartTarget,
    edgeStyleMode,
    stateTargetEdition,
    ...(targetEdition ? { targetEdition } : {}),
  });
  const lossSummary = transpiled.lossSummary.semanticCount === undefined
    ? recomputeTranspileLossSummary(transpiled.diagnostics)
    : transpiled.lossSummary;
  const semanticCount = lossSummary.semanticCount ?? 0;
  const layoutCount = lossSummary.layoutCount ?? 0;
  const cosmeticCount = lossSummary.cosmeticCount ?? 0;
  const totalCategoryCount = semanticCount + layoutCount + cosmeticCount;
  const diagnostics = transpiled.diagnostics.map((d) => toCliDiagnostic({
    ...d,
    lossCategory: d.lossCategory ?? classifyTranspileLossCategory(d.code),
  }));

  if (!transpiled.ok || !transpiled.coral) {
    if (totalCategoryCount > 0) {
      io.writeStderr(
        `Conversion summary: ${semanticCount} semantic, ${layoutCount} layout, ${cosmeticCount} cosmetic.\n`,
      );
    }
    writeDiagnostics(io, diagnostics);
    return 1;
  }

  const coralSource = transpiled.coral.endsWith('\n') ? transpiled.coral : `${transpiled.coral}\n`;
  const conversionNotes = diagnostics.filter((d) => d.severity !== 'error');

  const deepLinkResult = noOpenUrl
    ? undefined
    : await encodeCoralDeepLink(coralSource, validatedEditorUrl.url, io.deflateRaw);

  if (printUrl) {
    if (totalCategoryCount > 0 || conversionNotes.length > 0) {
      io.writeStderr(
        `Conversion summary: ${semanticCount} semantic, ${layoutCount} layout, ${cosmeticCount} cosmetic.\n`,
      );
      writeDiagnostics(io, conversionNotes);
    }
    if (!deepLinkResult || !deepLinkResult.ok) {
      writeDiagnostics(io, [{
        severity: 'error',
        code: 'coral.cli.deeplink.unavailable',
        message: deepLinkResult?.reason ?? 'Could not build Coral editor deep link.',
      }]);
      return 1;
    }
    return (await emitRenderedOutput(io, outPath, `${deepLinkResult.url}\n`)) ? 0 : 1;
  }

  let artifact: string;
  let extraDiagnostics: CliDiagnostic[] = [];

  if (rawFormat === 'coral') {
    artifact = coralSource;
  } else if (rawFormat === 'svg' || rawFormat === 'html') {
    const rendered = await renderSavedCoralSvgOrHtml(coralSource, {
      format: rawFormat,
      normalizedStyle,
      theme: rawTheme,
      direction: rawDirection,
      strict,
    });
    if (!rendered.ok) {
      if (totalCategoryCount > 0) {
        io.writeStderr(
          `Conversion summary: ${semanticCount} semantic, ${layoutCount} layout, ${cosmeticCount} cosmetic.\n`,
        );
      }
      writeDiagnostics(io, [...conversionNotes, ...rendered.diagnostics]);
      return 1;
    }
    artifact = rendered.artifact;
    extraDiagnostics = rendered.notices;
  } else if (rawFormat === 'txt' || rawFormat === 'ascii') {
    const textOptions: RenderTextOptions = {
      ...(rawFormat === 'ascii' ? { charset: 'ascii' } : {}),
      ...(rawCharset ? { charset: rawCharset } : {}),
      ...(rawDirection ? { direction: rawDirection } : {}),
      ...(strict ? { strict: true } : {}),
    };
    try {
      const result = await renderText(coralSource, textOptions);
      if (strict && result.diagnostics.some((d) => d.severity === 'error' || d.severity === 'warning')) {
        writeDiagnostics(io, [...conversionNotes, ...result.diagnostics]);
        return 1;
      }
      artifact = result.text;
      extraDiagnostics = [...result.diagnostics];
    } catch (error) {
      writeDiagnostics(
        io,
        error instanceof TextRenderError
          ? [...conversionNotes, ...error.diagnostics]
          : [...conversionNotes, { severity: 'error', code: 'coral.cli.render.failed', message: String(error) }],
      );
      return 1;
    }
  } else {
    // pr-comment
    const textOptions: RenderTextOptions = {
      profile: 'comment',
      charset: rawCharset ?? 'utf8-box',
      ...(rawDirection ? { direction: rawDirection } : {}),
      ...(strict ? { strict: true } : {}),
    };
    try {
      const result = await renderText(coralSource, textOptions);
      if (strict && result.diagnostics.some((d) => d.severity === 'error' || d.severity === 'warning')) {
        writeDiagnostics(io, [...conversionNotes, ...result.diagnostics]);
        return 1;
      }
      artifact = formatPrCommentMarkdown({
        textDiagram: result.text,
        coralSource,
        editorUrl: deepLinkResult?.ok ? deepLinkResult.url : undefined,
      });
      extraDiagnostics = [...result.diagnostics];
    } catch (error) {
      writeDiagnostics(
        io,
        error instanceof TextRenderError
          ? [...conversionNotes, ...error.diagnostics]
          : [...conversionNotes, { severity: 'error', code: 'coral.cli.render.failed', message: String(error) }],
      );
      return 1;
    }
  }

  const emitted = await emitRenderedOutput(io, outPath, artifact);
  if (!emitted) {
    return 1;
  }
  if (totalCategoryCount > 0 || conversionNotes.length > 0) {
    io.writeStderr(
      `Conversion summary: ${semanticCount} semantic, ${layoutCount} layout, ${cosmeticCount} cosmetic.\n`,
    );
    writeDiagnostics(io, conversionNotes);
  }
  if (extraDiagnostics.length > 0) {
    writeDiagnostics(io, extraDiagnostics);
  }
  if (deepLinkResult) {
    if (deepLinkResult.ok) {
      io.writeStderr(`Open in Coral Editor: ${deepLinkResult.url}\n`);
    } else {
      io.writeStderr(`Notice: ${deepLinkResult.reason}\n`);
    }
  }

  return 0;
}

export async function runCoralCli(
  argv: readonly string[],
  io: CoralCliIo,
): Promise<number> {
  if (argv.length === 0) {
    return usageError(io, 'Missing command.');
  }
  const [command, ...rest] = argv;
  if (command === '--help' || command === '-h') {
    io.writeStdout(USAGE);
    return 0;
  }
  if (command === '--version' || command === '-v') {
    io.writeStdout(`${CLI_VERSION}\n`);
    return 0;
  }
  if (command === 'validate') {
    return handleValidateCommand(rest, io);
  }
  if (command === 'render') {
    return handleRenderCommand(rest, io);
  }
  if (command === 'guide') {
    return handleGuideCommand(rest, io);
  }
  if (command === 'from-mermaid') {
    return handleFromMermaidCommand(rest, io);
  }
  if (command === 'convert') {
    return handleConvertCommand(rest, io);
  }
  if (command === 'diff') {
    return handleDiffCommand(rest, io);
  }
  if (command === 'publish') {
    return handlePublishCommand(rest, io);
  }
  return usageError(io, `Unknown command "${command}". Expected validate, render, guide, from-mermaid, convert, diff, publish, or serve.`);
}
