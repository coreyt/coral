/** Generate deterministic SVG or standalone HTML from GraphIR or Coral DSL. */

import { closeSync, constants as fsConstants, fstatSync, lstatSync, mkdirSync, openSync, realpathSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { z } from 'zod';
import { validateIR, type GraphIR } from '@graph-ir/core';
import { detectFormat, isSequenceGraph, repairCoralDsl, validateSequenceInteraction,
  type CandidateFragmentSyntax, type CandidateNodeSyntax, type CandidatePortSyntax, type Diagnostic,
  type RepairResult } from '@coral-viz/language';
import {
  assessInstalledSuccessorSourceIntegrity028,
  assessSuccessorSourcePortReferences028,
  installedWrittenPortReferenceRanges028,
  notationRegistry,
  PARROTFISH_MODEL_0215,
  parseInstalledDocument028,
  projectInstalledSourceToSuccessor028,
  resolveSuccessorGraphNodes028,
  RenderCapabilityError,
  renderHtml,
  renderText,
  renderTextGraph,
  TextRenderError,
  renderSvg,
  sourceLayoutCapabilityNotices028,
  sourceSpatialFailureDiagnostics028,
  spatialValidationGraph028,
  sourceSemanticCapabilityNotices028,
  successorSourceDisplay028,
  successorDisplayFailureDiagnostic028,
  successorSourceDisplayWithSemanticPorts028,
  sourceNodeCatalogChoiceDiagnostics028,
  sourcePortDeclarationDiagnostics028,
  sequenceSourcePortCapabilityDiagnostics028,
  sequenceFragmentDisplayDiagnostics028,
  type DiagramRenderFontSettings,
  type RenderFontWeight,
  type SvgOptions,
} from '@coral-viz/render';
import { layoutGraphForSvg, type SvgLayoutGraph } from '@coral-viz/render/svg-layout';
import { SpatialLayoutError } from '@coral-viz/render/layout';
import { readGraph, type LayoutOptions } from './layout.js';
import { GraphInputFailure, inputFailureResponse } from './diagnostics.js';
import { installedSourceDiagnostics028, readCoralSource028 } from './coralSource028.js';

export const renderTool = {
  name: 'coral_render',
  description: 'Generate a deterministic SVG, standalone HTML, or plain-text visualization of a Coral diagram or Graph-IR.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      content: { type: 'string', description: 'Graph-IR JSON or Coral DSL to render' },
      options: {
        type: 'object',
        description: 'Rendering options',
        properties: {
          format: {
            type: 'string',
            enum: ['svg', 'html', 'txt', 'ascii'],
            description: 'Output document format',
            default: 'svg',
          },
          profile: { type: 'string', enum: ['document', 'comment'] },
          page: { type: 'string', enum: ['letter', 'a4'] },
          charset: { type: 'string', enum: ['ascii', 'utf8-box', 'monotrue-v1'] },
          density: { type: 'string', enum: ['compact', 'standard'] },
          commentStyle: { type: 'string', enum: ['none', 'slash', 'hash', 'dash', 'block-c', 'html'] },
          legend: { type: 'string', enum: ['auto', 'always', 'none'] },
          eol: { type: 'string', enum: ['lf', 'crlf'] },
          columns: { type: 'integer', minimum: 32 },
          pageWidth: { type: 'integer', minimum: 40 },
          pageHeight: { type: 'integer', minimum: 1 },
          monoTrue: { type: 'object', properties: {
            profile: { const: 'monotrue-v1' }, selected: { const: true },
            face: { enum: ['Regular', 'Bold', 'Italic', 'BoldItalic'] },
            fontSha256: { type: 'string' }, validatedRoles: { type: 'array', items: { type: 'string' } },
          }, required: ['profile', 'selected', 'face', 'fontSha256', 'validatedRoles'] },
          commentPrefix: { type: 'string' },
          strict: { type: 'boolean' },
          header: { type: 'boolean' },
          direction: {
            type: 'string',
            enum: ['RIGHT', 'DOWN', 'LEFT', 'UP'],
            description: 'Layout direction for nodes without complete geometry',
            default: 'RIGHT',
          },
          theme: {
            type: 'string',
            enum: ['light', 'dark'],
            description: 'Color theme',
            default: 'light',
          },
          style: {
            type: 'string', enum: ['lowfi', 'hifi', 'anemone', 'ane', 'parrotfish', 'pf'],
            description: 'Visual style: modeled anemone (shorthand ane, default), monochrome lowfi or hifi, or classic parrotfish (shorthand pf); thx is reserved',
            default: 'anemone',
          },
          compact: {
            type: 'boolean',
            description: 'Return concise summary metadata instead of dumping full rendered output into content text',
            default: false,
          },
          outputPath: {
            type: 'string',
            description: 'Write rendered artifact to a safe relative path inside the current working directory',
          },
          repair: {
            type: 'boolean',
            description: 'Attempt deterministic syntax repair on Coral DSL before rendering',
            default: false,
          },
          nodeSpacing: { type: 'number', description: 'Spacing between nodes', default: 50 },
          fontSettings: {
            type: 'object',
            description: 'Portable diagram font defaults and per-symbol or per-node-type overrides',
            properties: {
              default: { $ref: '#/$defs/fontSettings' },
              symbolOverrides: {
                type: 'object',
                additionalProperties: { $ref: '#/$defs/fontSettings' },
              },
            },
            additionalProperties: false,
          },
          fontFamily: {
            type: 'string', minLength: 1, pattern: '\\S', description: 'Font-family scalar override',
          },
          fontSize: { type: 'number', exclusiveMinimum: 0, description: 'Font-size scalar override' },
          fontWeight: {
            oneOf: [{ enum: ['normal', 'bold'] }, { type: 'number' }],
            description: 'Font-weight scalar override',
          },
          lineHeight: { type: 'number', exclusiveMinimum: 0, description: 'Line-height scalar override' },
          notation: {
            type: 'string', minLength: 1, description: 'Notation catalog for edge and endpoint semantics',
          },
        },
      },
    },
    required: ['content'],
    $defs: {
      fontSettings: {
        type: 'object',
        properties: {
          family: { type: 'string', minLength: 1, pattern: '\\S' },
          size: { type: 'number', exclusiveMinimum: 0 },
          weight: { oneOf: [{ enum: ['normal', 'bold'] }, { type: 'number' }] },
          lineHeight: { type: 'number', exclusiveMinimum: 0 },
        },
        additionalProperties: false,
      },
    },
  },
};

const FontWeightSchema = z.union([
  z.enum(['normal', 'bold']),
  z.number().finite(),
]);
const PartialFontSettingsSchema = z.object({
  family: z.string().trim().min(1).optional(),
  size: z.number().finite().positive().optional(),
  weight: FontWeightSchema.optional(),
  lineHeight: z.number().finite().positive().optional(),
}).strict();
const DiagramFontSettingsSchema = z.object({
  default: PartialFontSettingsSchema.optional(),
  symbolOverrides: z.record(z.string(), PartialFontSettingsSchema).optional(),
}).strict();

const RenderOptionsSchema = z.object({
  profile: z.enum(['document', 'comment']).optional(),
  page: z.enum(['letter', 'a4']).optional(),
  charset: z.enum(['ascii', 'utf8-box', 'monotrue-v1']).optional(),
  density: z.enum(['compact', 'standard']).optional(),
  commentStyle: z.enum(['none', 'slash', 'hash', 'dash', 'block-c', 'html']).optional(),
  legend: z.enum(['auto', 'always', 'none']).optional(),
  eol: z.enum(['lf', 'crlf']).optional(),
  columns: z.number().int().min(32).optional(),
  pageWidth: z.number().int().min(40).optional(),
  pageHeight: z.number().int().min(1).optional(),
  monoTrue: z.object({ profile: z.literal('monotrue-v1'), selected: z.literal(true),
    face: z.enum(['Regular', 'Bold', 'Italic', 'BoldItalic']), fontSha256: z.string(),
    validatedRoles: z.array(z.string()) }).optional(),
  commentPrefix: z.string().optional(),
  strict: z.boolean().optional(),
  header: z.boolean().optional(),
  format: z.enum(['svg', 'html', 'txt', 'ascii']).default('svg'),
  direction: z.enum(['RIGHT', 'DOWN', 'LEFT', 'UP']).optional(),
  theme: z.enum(['light', 'dark']).default('light'),
  style: z.enum(['lowfi', 'hifi', 'anemone', 'ane', 'parrotfish', 'pf']).default('anemone'),
  compact: z.boolean().default(false),
  outputPath: z.string().optional(),
  repair: z.boolean().default(false),
  nodeSpacing: z.number().positive().default(50),
  fontSettings: DiagramFontSettingsSchema.optional(),
  fontFamily: z.string().trim().min(1).optional(),
  fontSize: z.number().finite().positive().optional(),
  fontWeight: FontWeightSchema.optional(),
  lineHeight: z.number().finite().positive().optional(),
  notation: z.string().trim().min(1).optional(),
});

const RenderArgsSchema = z.object({
  content: z.string(),
  options: RenderOptionsSchema.optional(),
});

type RenderNotice028 = Omit<Diagnostic, 'severity'> & { severity: 'warning' };

async function toRenderGraph(
  content: string,
  direction: LayoutOptions['direction'],
  nodeSpacing: number,
  svgOptions: SvgOptions,
): Promise<{ graph: SvgLayoutGraph;
  semanticGraph: GraphIR;
  successorSource?: import('@coral-viz/render').SuccessorSourceGraph028;
  capabilityNotices: RenderNotice028[] } | null> {
  let graph;
  let sourceProjection: ReturnType<typeof projectInstalledSourceToSuccessor028> | undefined;
  let installedDocument: ReturnType<typeof parseInstalledDocument028> | undefined;
  let semanticInterpretations: ReturnType<typeof successorSourceDisplayWithSemanticPorts028>['semanticInterpretations'] | undefined;
  try {
    const savedSource = /^[ \t]*@diagram\b/m.test(content);
    if (savedSource) {
      installedDocument = parseInstalledDocument028(content);
      const sourceDiagnostics = installedSourceDiagnostics028(installedDocument);
      if (sourceDiagnostics.some((item) => item.severity === 'error'))
        throw new GraphInputFailure(sourceDiagnostics);
    }
    sourceProjection = installedDocument ? projectInstalledSourceToSuccessor028(installedDocument) : undefined;
    if (sourceProjection && !sourceProjection.graph && sourceProjection.diagnostics.length) {
      throw new GraphInputFailure(sourceProjection.diagnostics.map((item) => ({
        severity: 'error' as const, code: item.code, message: item.message,
        ...(item.range ? { position: item.range.start, range: item.range } : {}),
        ...(item.hint ? { hint: item.hint } : {}),
      })));
    }
    if (sourceProjection && !sourceProjection.graph) throw new GraphInputFailure([{
      severity: 'error', code: 'coral.successor.projection.unsupported',
      message: 'The saved Coral source cannot be projected without loss.',
    }]);
    if (sourceProjection?.graph) {
      const fragmentDeclarations = installedDocument?.syntax.statements.filter(
        (item): item is CandidateFragmentSyntax => item.kind === 'fragment') ?? [];
      const fragmentCapabilities = sourceProjection.graph.interaction
        ? sequenceFragmentDisplayDiagnostics028(fragmentDeclarations, sourceProjection.graph) : [];
      if (fragmentCapabilities.length) {
        const capability = fragmentCapabilities.map((item) => ({
          severity: item.severity, code: item.code, message: item.message,
          position: item.range.start, range: item.range,
        }));
        const integrity = assessInstalledSuccessorSourceIntegrity028(installedDocument!, sourceProjection.graph)
          .map((item) => ({ severity: 'error' as const, code: item.code, message: item.message,
            ...(item.subject ? { subject: item.subject } : {}),
            ...(item.range ? { position: item.range.start, range: item.range } : {}),
            ...(item.hint ? { hint: item.hint } : {}),
          }));
        throw new GraphInputFailure([...capability, ...integrity]);
      }
      const portDeclarations = installedDocument?.syntax.statements.filter(
        (item): item is CandidatePortSyntax => item.kind === 'port') ?? [];
      if (sourceProjection.graph.interaction && portDeclarations.length) {
        const capability = sequenceSourcePortCapabilityDiagnostics028(portDeclarations).map((item) => ({
          severity: 'error' as const, code: item.code, message: item.message,
          subject: item.subject,
          ...(item.range ? { position: item.range.start, range: item.range } : {}),
        }));
        const integrity = assessInstalledSuccessorSourceIntegrity028(installedDocument!, sourceProjection.graph)
          .map((item) => ({ severity: 'error' as const, code: item.code, message: item.message,
            ...(item.subject ? { subject: item.subject } : {}),
            ...(item.range ? { position: item.range.start, range: item.range } : {}),
            ...(item.hint ? { hint: item.hint } : {}),
          }));
        throw new GraphInputFailure([...capability, ...integrity]);
      }
      if (sourceProjection.graph.interaction) {
        const integrity = assessInstalledSuccessorSourceIntegrity028(installedDocument!, sourceProjection.graph);
        if (integrity.length) throw new GraphInputFailure(integrity.map((item) => ({
          severity: 'error' as const, code: item.code, message: item.message,
          ...(item.subject ? { subject: item.subject } : {}),
          ...(item.range ? { position: item.range.start, range: item.range } : {}),
          ...(item.hint ? { hint: item.hint } : {}),
        })));
      }
      try {
        if (sourceProjection.graph.interaction) graph = successorSourceDisplay028(sourceProjection.graph);
        else {
          const paired = successorSourceDisplayWithSemanticPorts028(sourceProjection.graph);
          graph = paired.display;
          semanticInterpretations = paired.semanticInterpretations;
        }
      }
      catch (cause) {
        throw new GraphInputFailure([successorDisplayFailureDiagnostic028(cause,
          sourceProjection.graph, installedDocument, 'coral.successor.display.unsupported')]);
      }
      if (installedDocument) {
        const catalogInterpretations = semanticInterpretations ?? resolveSuccessorGraphNodes028(sourceProjection.graph);
        const sourceIssues = [
          ...sourceNodeCatalogChoiceDiagnostics028(installedDocument.syntax.statements.filter(
            (item): item is CandidateNodeSyntax => item.kind === 'node'), catalogInterpretations),
          ...sourcePortDeclarationDiagnostics028(portDeclarations, catalogInterpretations),
        ];
        if (sourceIssues.length) throw new GraphInputFailure(sourceIssues.map((item) => ({
          severity: 'error' as const, code: item.code, message: item.message,
          subject: item.subject,
          ...(item.range ? { position: item.range.start, range: item.range } : {}),
          ...(item.hint ? { hint: item.hint } : {}),
        })));
      }
    } else graph = readGraph(content);
  } catch (error) {
    if (error instanceof GraphInputFailure) throw error;
    throw new GraphInputFailure([{
      severity: 'error', code: 'render.capability.input-projection',
      message: error instanceof Error ? error.message : 'The input cannot be projected without loss.',
    }]);
  }

  const validation = validateIR(sourceProjection?.graph ? spatialValidationGraph028(graph) : graph);
  const portReferences = semanticInterpretations && sourceProjection?.graph
    ? assessSuccessorSourcePortReferences028(sourceProjection.graph,
      installedDocument ? installedWrittenPortReferenceRanges028(installedDocument) : undefined,
      semanticInterpretations) : undefined;
  const portableErrors = validation.errors.filter((error) =>
    error.code !== 'INVALID_PORT_REFERENCE' ||
      !portReferences?.supersededGraphIrPaths.has(error.path));
  if (portableErrors.length) throw new GraphInputFailure(portableErrors.map((error) => ({
    severity: 'error' as const, code: error.code,
    message: `${error.path || '/'}: ${error.message}`,
  })));
  const semanticPortErrors = portReferences?.assessments.flatMap(({ assessment }) => assessment.diagnostics) ?? [];
  if (semanticPortErrors.length) {
    throw new GraphInputFailure(semanticPortErrors.map((item) => ({
      severity: 'error', code: item.code, message: item.message,
      ...(item.range ? { position: item.range.start, range: item.range } : {}),
      subject: { kind: 'edge', id: item.edgeId },
    })));
  }
  // A sequence document draws the specialized sequence scene: no generic ELK
  // layout, and no silently dropped interaction (R-060 AC-2/AC-4).
  if (isSequenceGraph(graph)) {
    const issues = validateSequenceInteraction(graph);
    if (issues.length) {
      throw new GraphInputFailure(issues.map((issue) => ({ severity: 'error' as const, code: issue.code, message: issue.message })));
    }
  }
  const laidOut = await layoutGraphForSvg(graph, { direction, nodeSpacing, svgOptions,
    ...(semanticInterpretations ? { semanticInterpretations } : {}) });
  const edgeStatements = installedDocument?.syntax.statements.filter((item) => item.kind === 'edge') ?? [];
  const rejectedIntent = (laidOut.layoutDiagnostics028 ?? []).filter((item) =>
    item.code === 'layout.proximity.rejected' || item.code === 'layout.constraint.preferred-rejected' ||
    item.code === 'layout.route.degraded');
  const locatedIntent = installedDocument && rejectedIntent.length
    ? sourceSpatialFailureDiagnostics028({ diagnostics: rejectedIntent }, installedDocument) : rejectedIntent;
  const capabilityNotices: RenderNotice028[] = [
    ...locatedIntent.map((item): RenderNotice028 => ({ ...item, severity: 'warning' })),
    ...(sourceProjection?.graph
    ? [...sourceLayoutCapabilityNotices028(sourceProjection.graph, edgeStatements),
      ...sourceSemanticCapabilityNotices028(sourceProjection.graph,
        installedDocument?.syntax.statements.filter((item): item is CandidateNodeSyntax => item.kind === 'node') ?? [],
        edgeStatements)] : []),
    ...validation.warnings.map((warning): RenderNotice028 => ({
      severity: 'warning', code: warning.code,
      message: `${warning.path || '/'}: ${warning.message}`,
    })),
  ].sort((left, right) =>
      (left.range?.start.offset ?? Number.MAX_SAFE_INTEGER) -
      (right.range?.start.offset ?? Number.MAX_SAFE_INTEGER));
  return { graph: laidOut, semanticGraph: graph, capabilityNotices,
    ...(sourceProjection?.graph ? { successorSource: sourceProjection.graph } : {}) };
}

type ValidatedOutputPath = {
  ok: true;
  cwdReal: string;
  targetPath: string;
  relPath: string;
  segments: string[];
} | {
  ok: false;
  message: string;
};

function isInsideDir(baseReal: string, candidatePath: string): { ok: boolean; rel: string } {
  const rel = relative(baseReal, candidatePath).replaceAll('\\', '/');
  if (rel === '..' || rel.startsWith('../') || isAbsolute(rel) || /^[A-Za-z]:/.test(rel)) {
    return { ok: false, rel };
  }
  return { ok: true, rel };
}

const WINDOWS_RESERVED_NAME_RE = /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i;

function validateOutputPath(rawPath: string): ValidatedOutputPath {
  if (!rawPath || !rawPath.trim()) {
    return { ok: false, message: 'outputPath must be a non-empty relative path inside the working directory.' };
  }
  if (rawPath.includes('\0')) {
    return { ok: false, message: 'outputPath must not contain NUL bytes.' };
  }
  if (/[\\/]$/.test(rawPath)) {
    return { ok: false, message: 'outputPath must name a file, not a directory.' };
  }
  const normalizedInput = rawPath.replaceAll('\\', '/');
  if (normalizedInput.startsWith('/') || /^[A-Za-z]:/.test(normalizedInput)) {
    return { ok: false, message: 'outputPath must be a relative path inside the current working directory.' };
  }
  const segments = normalizedInput.split('/');
  for (const segment of segments) {
    if (!segment || segment === '.' || segment === '..') {
      return { ok: false, message: 'outputPath must not contain empty, ".", or ".." path segments.' };
    }
    if (segment.includes(':')) {
      return { ok: false, message: 'outputPath must not contain ":" characters.' };
    }
    if (/[. ]$/.test(segment)) {
      return { ok: false, message: 'outputPath segments must not end with "." or space.' };
    }
    if (WINDOWS_RESERVED_NAME_RE.test(segment)) {
      return { ok: false, message: 'outputPath must not use Windows reserved device names.' };
    }
  }
  const fileName = segments[segments.length - 1]!;
  if (/(?:^|\.)coral$/i.test(fileName)) {
    return { ok: false, message: 'outputPath cannot overwrite .coral source files.' };
  }
  let cwdReal: string;
  try {
    cwdReal = realpathSync(process.cwd());
  } catch (error) {
    return {
      ok: false,
      message: `Unable to resolve current working directory: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
  const targetPath = resolve(cwdReal, normalizedInput);
  const check = isInsideDir(cwdReal, targetPath);
  if (!check.ok || check.rel === '' || check.rel === '.') {
    return { ok: false, message: 'outputPath must resolve to a file inside the current working directory.' };
  }
  let cursor = cwdReal;
  for (let i = 0; i < segments.length; i++) {
    cursor = join(cursor, segments[i]!);
    let stat;
    try {
      stat = lstatSync(cursor);
    } catch {
      break;
    }
    const isFinal = i === segments.length - 1;
    if (isFinal) {
      if (stat.isSymbolicLink()) {
        return { ok: false, message: 'outputPath must not target a symbolic link.' };
      }
      if (stat.isDirectory() || !stat.isFile()) {
        return { ok: false, message: 'outputPath must target a regular file, not a directory or special file.' };
      }
    } else {
      if (stat.isSymbolicLink()) {
        return { ok: false, message: 'outputPath must not traverse symbolic link directories.' };
      }
      if (!stat.isDirectory()) {
        return { ok: false, message: 'outputPath parent segment is not a directory.' };
      }
      let realAncestor: string;
      try {
        realAncestor = realpathSync(cursor);
      } catch {
        return { ok: false, message: 'outputPath parent directory cannot be resolved safely.' };
      }
      if (!isInsideDir(cwdReal, realAncestor).ok) {
        return { ok: false, message: 'outputPath parent directory resolves outside the working directory.' };
      }
    }
  }
  return { ok: true, cwdReal, targetPath, relPath: check.rel, segments };
}

function writeSafeOutput(validated: Extract<ValidatedOutputPath, { ok: true }>, content: string): string {
  let currentDir = validated.cwdReal;
  for (let i = 0; i < validated.segments.length - 1; i++) {
    const nextDir = join(currentDir, validated.segments[i]!);
    let stat;
    try {
      stat = lstatSync(nextDir);
    } catch {
      mkdirSync(nextDir);
      stat = lstatSync(nextDir);
    }
    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      throw new Error('outputPath traverses a symbolic link or non-directory segment.');
    }
    const realDir = realpathSync(nextDir);
    if (!isInsideDir(validated.cwdReal, realDir).ok) {
      throw new Error('outputPath parent directory resolved outside the working directory.');
    }
    currentDir = realDir;
  }
  const finalTarget = join(currentDir, validated.segments[validated.segments.length - 1]!);
  let existingStat;
  try {
    existingStat = lstatSync(finalTarget);
  } catch {
    existingStat = undefined;
  }
  if (existingStat && (existingStat.isSymbolicLink() || existingStat.isDirectory() || !existingStat.isFile())) {
    throw new Error('outputPath must not overwrite a symbolic link, directory, or non-regular file.');
  }
  const flags =
    fsConstants.O_WRONLY |
    fsConstants.O_CREAT |
    fsConstants.O_TRUNC |
    (fsConstants.O_NOFOLLOW ?? 0) |
    (fsConstants.O_NONBLOCK ?? 0);
  const fd = openSync(finalTarget, flags, 0o644);
  try {
    if (!fstatSync(fd).isFile()) {
      throw new Error('outputPath opened a non-regular file.');
    }
    writeFileSync(fd, content, 'utf8');
  } finally {
    closeSync(fd);
  }
  return relative(validated.cwdReal, finalTarget).replaceAll('\\', '/');
}

function countGraphNodesRecursive(nodes: readonly { children?: readonly unknown[] }[]): number {
  let count = 0;
  for (const node of nodes) {
    count += 1;
    if (Array.isArray(node.children) && node.children.length > 0) {
      count += countGraphNodesRecursive(node.children as readonly { children?: readonly unknown[] }[]);
    }
  }
  return count;
}

function outputPathErrorResponse(message: string) {
  return {
    content: [{ type: 'text' as const, text: message }],
    structuredContent: {
      diagnostics: [{ severity: 'error' as const, code: 'mcp.render.output-path.invalid', message }],
    },
    isError: true as const,
  };
}

export async function handleRender(args: unknown) {
  const parsed = RenderArgsSchema.parse(args);
  const options = RenderOptionsSchema.parse(parsed.options ?? {});
  const validatedOutput = options.outputPath !== undefined ? validateOutputPath(options.outputPath) : undefined;
  if (validatedOutput && !validatedOutput.ok) {
    return outputPathErrorResponse(validatedOutput.message);
  }
  const normalizedStyle = options.style === 'ane'
    ? 'anemone'
    : options.style === 'pf'
      ? 'parrotfish'
      : options.style;
  let effectiveContent = parsed.content;
  let repairResult: RepairResult | undefined;
  if (options.repair && detectFormat(parsed.content).format === 'coral') {
    repairResult = repairCoralDsl(parsed.content);
    effectiveContent = repairResult.fixed;
  }
  const repairMeta = repairResult
    ? { repairedSource: repairResult.fixed, appliedFixes: repairResult.appliedFixes }
    : undefined;
  const repairSummary = repairResult
    ? (repairResult.appliedFixes.length > 0
      ? `Repaired ${repairResult.appliedFixes.length} syntax issue${repairResult.appliedFixes.length === 1 ? '' : 's'}.`
      : 'Repair checked: no syntax fixes needed.')
    : undefined;

  if (options.notation !== undefined && !notationRegistry.get(options.notation)) {
    return {
      content: [{ type: 'text' as const, text: `Unknown notation "${options.notation}".` }],
      ...(repairMeta ? { structuredContent: { ...repairMeta } } : {}),
      isError: true,
    };
  }
  if (options.notation !== undefined && detectFormat(effectiveContent).format === 'coral') {
    const source = readCoralSource028(effectiveContent);
    const selected = source.header?.catalog.id;
    const successorAccepted = !source.parse.success && /^[ \t]*@diagram\b/m.test(effectiveContent)
      ? projectInstalledSourceToSuccessor028(effectiveContent).graph !== undefined : false;
    if ((source.parse.success || successorAccepted) && selected !== undefined && options.notation !== selected) {
      const diagnostic = { severity: 'error' as const, code: 'mcp.render.notation.conflict',
        message: `Source selects notation "${selected}"; the render option cannot replace it with "${options.notation}".` };
      return { content: [{ type: 'text' as const, text: diagnostic.message }],
        structuredContent: { diagnostics: [diagnostic], ...(repairMeta ?? {}) }, isError: true as const };
    }
  }
  if (options.format === 'txt' || options.format === 'ascii') {
    const settings = { ...options, charset: options.charset ?? (options.format === 'ascii' ? 'ascii' : undefined) };
    try {
      const isGraphIr = detectFormat(effectiveContent).format === 'graphir-json';
      const textGraph = isGraphIr ? readGraph(effectiveContent) : undefined;
      const result = textGraph
        ? await renderTextGraph(textGraph, settings)
        : await renderText(effectiveContent, settings);
      if (validatedOutput?.ok || options.compact) {
        const byteLength = Buffer.byteLength(result.text, 'utf8');
        let nodes = 0;
        let edges = 0;
        if (textGraph) {
          nodes = countGraphNodesRecursive(textGraph.nodes);
          edges = textGraph.edges.length;
        } else {
          const doc = parseInstalledDocument028(effectiveContent);
          nodes = countGraphNodesRecursive(doc.syntax.graph.nodes);
          edges = doc.syntax.graph.edges.length;
        }
        if (validatedOutput?.ok) {
          let writtenRel: string;
          try {
            writtenRel = writeSafeOutput(validatedOutput, result.text);
          } catch (writeErr) {
            return outputPathErrorResponse(writeErr instanceof Error ? writeErr.message : String(writeErr));
          }
          const summary = [
            `Wrote ${options.format} (${byteLength} bytes) for ${nodes} nodes, ${edges} edges to ${writtenRel}.`,
            ...(repairSummary ? [repairSummary] : []),
          ].join('\n');
          return {
            content: [{ type: 'text' as const, text: summary }],
            structuredContent: {
              format: options.format,
              style: normalizedStyle,
              theme: options.theme,
              nodes,
              edges,
              byteLength,
              outputPath: writtenRel,
              ...(result.diagnostics.length ? { diagnostics: result.diagnostics } : {}),
              ...(repairMeta ?? {}),
            },
          };
        }
        const summary = [
          `Rendered ${options.format.toUpperCase()} (${byteLength} bytes) for ${nodes} nodes, ${edges} edges (${result.pageCount} page${result.pageCount === 1 ? '' : 's'}, charset: ${result.charset}).`,
          ...(repairSummary ? [repairSummary] : []),
        ].join('\n');
        return {
          content: [{ type: 'text' as const, text: summary }],
          structuredContent: {
            format: options.format,
            style: normalizedStyle,
            theme: options.theme,
            nodes,
            edges,
            byteLength,
            ...(result.diagnostics.length ? { diagnostics: result.diagnostics } : {}),
            ...(repairMeta ?? {}),
          },
        };
      }
      return {
        content: [{ type: 'text' as const, text: repairSummary ? `${repairSummary}\n\n${result.text}` : result.text }],
        structuredContent: { ...result, ...(repairMeta ?? {}) },
      };
    } catch (error) {
      if (error instanceof GraphInputFailure) {
        const failure = inputFailureResponse(error);
        return repairMeta
          ? { ...failure, structuredContent: { ...failure.structuredContent, ...repairMeta } }
          : failure;
      }
      const message = error instanceof Error ? error.message : String(error);
      return { isError: true as const, content: [{ type: 'text' as const, text: message }],
        structuredContent: {
          diagnostics: error instanceof TextRenderError ? error.diagnostics :
            [{ severity: 'error', code: 'text.render.failed', message }],
          ...(repairMeta ?? {}),
        } };
    }
  }
  const scalarFontOption = options.fontFamily !== undefined
    || options.fontSize !== undefined
    || options.fontWeight !== undefined
    || options.lineHeight !== undefined;
  const isParrotfish = normalizedStyle === 'parrotfish';
  const svgDirection = options.direction ?? 'RIGHT';
  const svgOptions: SvgOptions = {
    theme: options.theme,
    style: normalizedStyle === 'lowfi' ? 'lowfi' : 'hifi',
    renderStyle: isParrotfish ? 'hifi' : normalizedStyle,
    ...(isParrotfish ? { parrotfish: PARROTFISH_MODEL_0215 } : {}),
    layoutDirection: svgDirection,
    ...(options.fontSettings !== undefined || scalarFontOption
      ? { fontSettings: (options.fontSettings ?? {}) as DiagramRenderFontSettings }
      : {}),
    ...(options.fontFamily !== undefined ? { fontFamily: options.fontFamily } : {}),
    ...(options.fontSize !== undefined ? { fontSize: options.fontSize } : {}),
    ...(options.fontWeight !== undefined
      ? { fontWeight: options.fontWeight as RenderFontWeight }
      : {}),
    ...(options.lineHeight !== undefined ? { lineHeight: options.lineHeight } : {}),
    ...(options.notation !== undefined ? { notation: options.notation } : {}),
  };
  let rendered;
  try { rendered = await toRenderGraph(
    effectiveContent,
    svgDirection,
    options.nodeSpacing,
    svgOptions,
  ); } catch (error) {
    if (error instanceof GraphInputFailure) {
      const failure = inputFailureResponse(error);
      return repairMeta
        ? { ...failure, structuredContent: { ...failure.structuredContent, ...repairMeta } }
        : failure;
    }
    if (error instanceof RenderCapabilityError) return renderCapabilityResponse(error, effectiveContent, repairMeta);
    if (error instanceof SpatialLayoutError) return spatialLayoutFailureResponse(error, effectiveContent, repairMeta);
    throw error;
  }

  if (!rendered || rendered.graph.nodes.length === 0) {
    return {
      content: [{ type: 'text' as const, text: 'Could not parse and validate any nodes from the input.' }],
      ...(repairMeta ? { structuredContent: { ...repairMeta } } : {}),
      isError: true,
    };
  }

  const { graph, semanticGraph, successorSource, capabilityNotices } = rendered;

  const renderOptions = { ...svgOptions, edgeRoutes: graph.edgeRoutes, semanticGraph,
    ...(successorSource ? { successorSource } : {}),
  };
  let document: string;
  try {
    document = options.format === 'html'
      ? renderHtml(graph, renderOptions)
      : renderSvg(graph, renderOptions);
  } catch (error) {
    if (error instanceof RenderCapabilityError) return renderCapabilityResponse(error, effectiveContent, repairMeta);
    throw error;
  }
  const label = options.format.toUpperCase();
  const byteLength = Buffer.byteLength(document, 'utf8');

  if (validatedOutput?.ok) {
    let writtenRel: string;
    try {
      writtenRel = writeSafeOutput(validatedOutput, document);
    } catch (writeErr) {
      return outputPathErrorResponse(writeErr instanceof Error ? writeErr.message : String(writeErr));
    }
    const text = [
      `Wrote ${options.format} (${byteLength} bytes) for ${graph.nodes.length} nodes, ${graph.edges.length} edges to ${writtenRel}.`,
      ...(repairSummary ? [repairSummary] : []),
      ...(capabilityNotices.length ? [`Warning: ${capabilityNotices.map((item) => item.message).join(' ')}`] : []),
    ].join('\n');
    return {
      content: [{ type: 'text' as const, text }],
      structuredContent: {
        format: options.format,
        style: normalizedStyle,
        theme: options.theme,
        nodes: graph.nodes.length,
        edges: graph.edges.length,
        byteLength,
        outputPath: writtenRel,
        ...(capabilityNotices.length ? { diagnostics: capabilityNotices } : {}),
        ...(repairMeta ?? {}),
      },
    };
  }

  if (options.compact) {
    const text = [
      `Rendered ${label} (${byteLength} bytes) for ${graph.nodes.length} nodes, ${graph.edges.length} edges (style: ${normalizedStyle}, theme: ${options.theme}).`,
      ...(repairSummary ? [repairSummary] : []),
      ...(capabilityNotices.length ? [`Warning: ${capabilityNotices.map((item) => item.message).join(' ')}`] : []),
    ].join('\n');
    return {
      content: [{ type: 'text' as const, text }],
      structuredContent: {
        format: options.format,
        style: normalizedStyle,
        theme: options.theme,
        nodes: graph.nodes.length,
        edges: graph.edges.length,
        byteLength,
        ...(capabilityNotices.length ? { diagnostics: capabilityNotices } : {}),
        ...(repairMeta ?? {}),
      },
    };
  }

  const structuredContent = capabilityNotices.length || repairMeta
    ? {
      ...(capabilityNotices.length ? { diagnostics: capabilityNotices } : {}),
      ...(repairMeta ?? {}),
    }
    : undefined;

  return {
    content: [{
      type: 'text' as const,
      text: `Generated ${label} for ${graph.nodes.length} nodes, ${graph.edges.length} edges.` +
        (repairSummary ? `\n${repairSummary}` : '') +
        (capabilityNotices.length ? `\nWarning: ${capabilityNotices.map((item) => item.message).join(' ')}` : '') +
        `\n\n${document}`,
    }],
    ...(structuredContent ? { structuredContent } : {}),
  };
}

function renderCapabilityResponse(
  error: RenderCapabilityError,
  source?: string,
  repairMeta?: { repairedSource: string; appliedFixes: RepairResult['appliedFixes'] },
) {
  return {
    content: [{ type: 'text' as const, text: `Could not render diagram:\n${error.message}` }],
    structuredContent: {
      diagnostics: source ? sourceSpatialFailureDiagnostics028(error, source) : error.diagnostics.map((diagnostic) => ({
        severity: 'error' as const, ...diagnostic,
      })),
      ...(repairMeta ?? {}),
    },
    isError: true as const,
  };
}

function spatialLayoutFailureResponse(
  error: SpatialLayoutError,
  source?: string,
  repairMeta?: { repairedSource: string; appliedFixes: RepairResult['appliedFixes'] },
) {
  return {
    content: [{ type: 'text' as const, text: `Could not lay out diagram:\n${error.message}` }],
    structuredContent: {
      diagnostics: source ? sourceSpatialFailureDiagnostics028(error, source) : error.diagnostics,
      ...(repairMeta ?? {}),
    },
    isError: true as const,
  };
}
