/**
 * `@coral-viz/render/plan-runtime` — binds `@coral-viz/language/plan` to the
 * installed notation catalogs, semantic port resolution, GraphIR 4.0.0 export
 * verification, and deterministic SVG layout (`previewGeometry`).
 *
 * Strictly zero React or DOM dependencies. Never re-exported from
 * `@coral-viz/render` root entry so browser bundles stay at +0 B.
 */
import { validateGraphIRSuccessorWithCatalog } from '@graph-ir/core';
import {
  CAMEL_RELATION_MAP_0214,
  HEADER_MANIFEST_028,
  editionAdmits0214,
  editionAdmits0217,
  editionAdmits0221,
  editionAdmitsUserSymbols029,
  isContainerKind028,
} from '@coral-viz/language';
import {
  FLOWCHART_PLAN_V1,
  PLAN_OPERATIONS,
  type BuildNotationCapabilityOptions,
  type MeasurePlanGeometry,
  type PlanCapability,
  type PlanEdgeDirection,
  type PlanKernelEnv,
  type PlanNotationSelector,
  type PlanOperationName,
  type PlanParsedDocument,
  type PlanProjectionResult,
  type PlanRefusal,
  type PlanSemanticValidator,
  type PlanSourceGraph,
  type PlanSourceNode,
  type PlanSourceRuntime,
} from '@coral-viz/language/plan';
import {
  installedWrittenPortReferenceRanges028,
  parseInstalledDocument028,
  pinInstalledDocumentEdition029,
} from './installedDocument028.js';
import {
  getNotationVocabulary,
  notationRegistry,
} from './notations/index.js';
import { resolveSuccessorGraphNodes028, successorCoreValidationInput029 } from './successorInterpretation028.js';
import {
  graphIrExportRefusal029,
  verifyPortableSuccessorSource028,
} from './successorPortableExport028.js';
import { successorSourceDisplayWithSemanticPorts028 } from './successorSourceDisplay028.js';
import {
  assessSuccessorSourcePortLimits029,
  assessSuccessorSourcePortReferences028,
} from './successorSourcePortReferences028.js';
import {
  projectInstalledSourceToSuccessor028,
  type SuccessorGraphIr029,
  type SuccessorSourceGraph028,
} from './successorSourceProjection028.js';
import { printSourcePortLine029, printUserSymbolDefinition029 } from './successorSourceWriter028.js';
import type { SvgOptions } from './svg/serialize.js';

export type { BuildNotationCapabilityOptions } from '@coral-viz/language/plan';

export interface InstalledPlanRuntimeOptions {
  readonly capabilityOptions?: Omit<BuildNotationCapabilityOptions, 'edition'>;
}

export interface PreviewGeometryOptions {
  readonly direction: 'RIGHT' | 'DOWN' | 'LEFT' | 'UP';
  readonly svgOptions?: SvgOptions;
  readonly spacing?: {
    readonly nodeNode?: number;
    readonly layerSpacing?: number;
  };
}

interface NotationCapabilityMeta {
  readonly defaultRelationType: string;
  readonly nodeDescriptions: Readonly<Record<string, string>>;
  readonly relationDescriptions: Readonly<Record<string, string>>;
  readonly edgeDirections: readonly PlanEdgeDirection[];
  readonly unsupported: readonly string[];
}

const DEFAULT_UNSUPPORTED: readonly string[] = Object.freeze([
  'reparenting a node',
  'renaming a source ID',
  'style or property changes',
  'cascading deletion',
]);

const BASELINE_DIRECTIONS: readonly PlanEdgeDirection[] = Object.freeze(['first-to-second'] as const);
const BASELINE_OPERATIONS: readonly PlanOperationName[] = Object.freeze(
  Object.keys(PLAN_OPERATIONS) as PlanOperationName[],
);
const SEQUENCE_OPERATIONS: readonly PlanOperationName[] = Object.freeze(['entity.label.set'] as const);
const SEQUENCE_UNSUPPORTED: readonly string[] = Object.freeze([
  'structural sequence participant, message, and fragment edits (deferred to 0.2.26)',
  'reparenting a node',
  'renaming a source ID',
  'style or property changes',
  'cascading deletion',
]);

const NOTATION_META: Readonly<Record<string, NotationCapabilityMeta>> = {
  block: {
    defaultRelationType: 'flow',
    nodeDescriptions: {
      block: 'a functional block',
      box: 'a rectangular block',
      rounded: 'a rounded block',
      circle: 'a circular block',
      oval: 'an oval block',
      triangle: 'a triangular block',
      diamond: 'a diamond block',
      cylinder: 'a cylindrical block',
      pill: 'a pill-shaped block',
      note: 'a note annotation',
      group: 'a container for other blocks',
    },
    relationDescriptions: {
      flow: 'a directed flow between blocks',
      annotation: 'an annotation link',
    },
    edgeDirections: BASELINE_DIRECTIONS,
    unsupported: DEFAULT_UNSUPPORTED,
  },
  flowchart: {
    defaultRelationType: 'flow',
    nodeDescriptions: {
      terminal: 'start or end of a flow',
      process: 'an action step',
      decision: 'a branch with yes/no ports',
      io: 'an input or output step',
      document: 'a document artifact',
      group: 'a container for other nodes',
    },
    relationDescriptions: {
      flow: 'a directed flow between two nodes',
      annotation: 'an annotation link',
    },
    edgeDirections: BASELINE_DIRECTIONS,
    unsupported: DEFAULT_UNSUPPORTED,
  },
  bpmn: {
    defaultRelationType: 'sequence',
    nodeDescriptions: {
      task: 'a process task',
      startEvent: 'a start event',
      endEvent: 'an end event',
      exclusiveGateway: 'an exclusive decision gateway',
      parallelGateway: 'a parallel fork/join gateway',
    },
    relationDescriptions: {
      sequence: 'a sequence flow',
      message: 'a message flow',
      association: 'a data or artifact association',
      annotation: 'an annotation link',
    },
    edgeDirections: BASELINE_DIRECTIONS,
    unsupported: DEFAULT_UNSUPPORTED,
  },
  erd: {
    defaultRelationType: 'relationship',
    nodeDescriptions: {
      entity: 'a data entity',
      weakEntity: 'a weak entity',
      table: 'a relational table',
      view: 'a relational view',
      note: 'a note annotation',
      attribute: 'an entity attribute',
      relationship: 'a relationship diamond',
    },
    relationDescriptions: {
      relationship: 'a relationship between entities',
      identifying: 'an identifying relationship',
      nonIdentifying: 'a non-identifying relationship',
      attribute: 'an attribute link',
      inheritance: 'an inheritance relationship',
      annotation: 'an annotation link',
    },
    edgeDirections: BASELINE_DIRECTIONS,
    unsupported: DEFAULT_UNSUPPORTED,
  },
  code: {
    defaultRelationType: 'uses',
    nodeDescriptions: {
      function: 'a function or method',
      class: 'a class definition',
      module: 'a module or file',
      variable: 'a variable or constant',
      type: 'a type definition',
      namespace: 'a namespace or package',
      external: 'an external dependency',
      comment: 'a comment annotation',
    },
    relationDescriptions: {
      calls: 'a call relationship',
      imports: 'an import dependency',
      extends: 'an inheritance relationship',
      implements: 'an interface implementation',
      uses: 'a usage dependency',
      contains: 'a containment relationship',
      annotation: 'an annotation link',
    },
    edgeDirections: BASELINE_DIRECTIONS,
    unsupported: DEFAULT_UNSUPPORTED,
  },
  architecture: {
    defaultRelationType: 'sync',
    nodeDescriptions: {
      service: 'a software service',
      database: 'a database or store',
      actor: 'a user or external actor',
      person: 'a person or user role',
      system: 'a software system',
      externalSystem: 'an external software system',
      container: 'a deployable unit',
      component: 'an internal component',
      queue: 'a message queue or topic',
      storage: 'object or file storage',
      cdn: 'a content delivery network',
      function: 'a serverless function',
      loadBalancer: 'a load balancer',
      gateway: 'an API or network gateway',
      boundary: 'a boundary container',
      systemBoundary: 'a system boundary container',
      containerBoundary: 'a container boundary',
      group: 'a container for other nodes',
    },
    relationDescriptions: {
      sync: 'a synchronous call',
      async: 'an asynchronous message',
      data: 'a data flow',
      bidirectional: 'a bidirectional channel',
      uses: 'a dependency usage',
      calls: 'a direct call',
      reads: 'a read operation',
      writes: 'a write operation',
      annotation: 'an annotation link',
    },
    edgeDirections: BASELINE_DIRECTIONS,
    unsupported: DEFAULT_UNSUPPORTED,
  },
  infrastructure: {
    defaultRelationType: 'network',
    nodeDescriptions: {
      users: 'end users',
      cdn: 'a content delivery network',
      dns: 'a DNS service',
      waf: 'a web application firewall',
      firewall: 'a network firewall',
      gateway: 'a network gateway',
      loadBalancer: 'a load balancer',
      compute: 'a compute instance',
      vm: 'a virtual machine',
      container: 'a container workload',
      kubernetes: 'a Kubernetes cluster or workload',
      k8s: 'a Kubernetes workload',
      function: 'a serverless function',
      database: 'a managed database',
      nosql: 'a NoSQL database',
      cache: 'a cache service',
      storage: 'object storage',
      blockStorage: 'block storage volume',
      queue: 'a message queue',
      eventBus: 'an event bus',
      iam: 'identity and access management',
      secrets: 'a secrets store',
      monitoring: 'monitoring or observability',
      ml: 'a machine-learning service',
      note: 'a note annotation',
      cloud: 'a cloud provider boundary',
      account: 'a cloud account boundary',
      subscription: 'a cloud subscription boundary',
      project: 'a cloud project boundary',
      region: 'a cloud region boundary',
      az: 'an availability zone boundary',
      availabilityZone: 'an availability zone boundary',
      vpc: 'a virtual private cloud boundary',
      vnet: 'a virtual network boundary',
      subnet: 'a network subnet boundary',
      cluster: 'a cluster boundary',
      securityGroup: 'a security group boundary',
      boundary: 'a generic boundary container',
      namespace: 'a namespace boundary container',
      resourceGroup: 'a resource group boundary container',
    },
    relationDescriptions: {
      network: 'a network connection',
      sync: 'a synchronous call',
      async: 'an asynchronous message',
      data: 'a data flow',
      dns: 'a DNS resolution link',
      replication: 'a replication stream',
      monitoring: 'a telemetry link',
      annotation: 'an annotation link',
    },
    edgeDirections: BASELINE_DIRECTIONS,
    unsupported: DEFAULT_UNSUPPORTED,
  },
  aiml: {
    defaultRelationType: 'dataFlow',
    nodeDescriptions: {
      model: 'a machine-learning model',
      llm: 'a large language model',
      dataset: 'a dataset',
      vectorStore: 'a vector store',
      vectorDb: 'a vector database',
      embedding: 'an embedding step',
      training: 'a training pipeline step',
      inference: 'an inference service',
      featureStore: 'a feature store',
      gpu: 'a GPU compute resource',
      agent: 'an AI agent',
      prompt: 'a prompt template',
      guardrail: 'a safety guardrail',
      evaluator: 'an evaluator',
      retriever: 'a retriever',
      rag: 'a retrieval-augmented generation step',
      memory: 'agent memory',
      tool: 'a tool invocation',
      annotation: 'an annotation note',
    },
    relationDescriptions: {
      dataFlow: 'a data flow',
      training: 'a training flow',
      inference: 'an inference request',
      embedding: 'an embedding flow',
      toolUse: 'a tool call',
      annotation: 'an annotation link',
    },
    edgeDirections: BASELINE_DIRECTIONS,
    unsupported: DEFAULT_UNSUPPORTED,
  },
  'data-engineering': {
    defaultRelationType: 'batchFlow',
    nodeDescriptions: {
      source: 'a data source',
      sink: 'a data sink',
      transform: 'a transformation step',
      lake: 'a data lake',
      warehouse: 'a data warehouse',
      stream: 'a streaming processor',
      batch: 'a batch job',
      quality: 'a data quality check',
      schema: 'a data schema',
      catalog: 'a data catalog',
      cdc: 'change data capture',
      dashboard: 'a BI dashboard',
      pipeline: 'a data pipeline',
      annotation: 'an annotation note',
    },
    relationDescriptions: {
      batchFlow: 'a batch data flow',
      streamFlow: 'a streaming data flow',
      lineage: 'a lineage dependency',
      quality: 'a quality check link',
      annotation: 'an annotation link',
    },
    edgeDirections: BASELINE_DIRECTIONS,
    unsupported: DEFAULT_UNSUPPORTED,
  },
  sketch: {
    defaultRelationType: 'flow',
    nodeDescriptions: {
      step: 'a sketch step',
      label: 'a free text label',
      box: 'a sketch box',
      decision: 'a sketch decision',
      circle: 'a sketch circle',
      cloud: 'a sketch cloud',
      group: 'a sketch group container',
    },
    relationDescriptions: {
      flow: 'a directed flow',
      annotation: 'an annotation link',
    },
    edgeDirections: BASELINE_DIRECTIONS,
    unsupported: DEFAULT_UNSUPPORTED,
  },
  'uml-class': {
    defaultRelationType: 'association',
    nodeDescriptions: {
      class: 'a UML class classifier',
      interface: 'a UML interface classifier',
      enum: 'a UML enumeration classifier',
      note: 'a UML note',
    },
    relationDescriptions: {
      association: 'a class association',
      aggregation: 'an aggregation relationship',
      composition: 'a composition relationship',
      generalization: 'a generalization relationship',
      inheritance: 'an inheritance relationship',
      realization: 'an interface realization',
      dependency: 'a dependency relationship',
      annotation: 'an annotation link',
    },
    edgeDirections: BASELINE_DIRECTIONS,
    unsupported: DEFAULT_UNSUPPORTED,
  },
  'uml-sequence': {
    defaultRelationType: 'sync',
    nodeDescriptions: {
      participant: 'a sequence lifeline participant',
      actor: 'a sequence actor lifeline',
    },
    relationDescriptions: {
      sync: 'a synchronous message',
      async: 'an asynchronous message',
      return: 'a return message',
      create: 'a creation message',
      destroy: 'a destruction message',
      lost: 'a lost message',
      found: 'a found message',
    },
    edgeDirections: BASELINE_DIRECTIONS,
    unsupported: SEQUENCE_UNSUPPORTED,
  },
  'uml-state': {
    defaultRelationType: 'transition',
    nodeDescriptions: {
      initial: 'an initial pseudostate',
      state: 'a state',
      final: 'a final state',
      choice: 'a choice pseudostate',
      fork: 'a fork bar',
      join: 'a join bar',
      composite: 'a composite state container',
      group: 'a state group container',
      note: 'a note annotation',
      history: 'a shallow history pseudostate',
      deepHistory: 'a deep history pseudostate',
      entryPoint: 'an entry point pseudostate',
      exitPoint: 'an exit point pseudostate',
      terminate: 'a terminate pseudostate',
      region: 'a concurrent region container',
    },
    relationDescriptions: {
      transition: 'a state transition',
      annotation: 'an annotation link',
    },
    edgeDirections: BASELINE_DIRECTIONS,
    unsupported: DEFAULT_UNSUPPORTED,
  },
};

function resolveNotationId(selector: PlanNotationSelector): string | undefined {
  if (typeof selector === 'string') {
    return notationRegistry.get(selector) ? selector : undefined;
  }
  if (selector.id === 'uml') {
    if (selector.kind === 'class' || selector.kind === 'sequence') {
      return `uml-${selector.kind}`;
    }
    return undefined;
  }
  if (selector.kind !== undefined) return undefined;
  return notationRegistry.get(selector.id) ? selector.id : undefined;
}

function defaultRelationToken(notationId: string, meta: NotationCapabilityMeta): string {
  const defaultStyle = notationRegistry.get(notationId)?.defaultEdgeStyle;
  if (typeof defaultStyle !== 'string') return meta.defaultRelationType;
  const camelMap = CAMEL_RELATION_MAP_0214[notationId];
  if (camelMap) {
    const mapped = Object.entries(camelMap).find(([, hyphenated]) => hyphenated === defaultStyle)?.[0];
    if (mapped) return mapped;
  }
  return defaultStyle;
}

/**
 * Derive an edition-gated `PlanCapability` for any of the 13 installed notations.
 * Disambiguates `{ id: 'uml', kind: 'class' | 'sequence' }` and returns the
 * frozen `FLOWCHART_PLAN_V1` object when `frozenFlowchart: true` for flowchart.
 */
export function buildNotationCapability(
  notationOrProfile: PlanNotationSelector,
  options?: BuildNotationCapabilityOptions,
): PlanCapability | undefined {
  const notationId = resolveNotationId(notationOrProfile);
  if (!notationId) return undefined;
  if (notationId === 'flowchart' && options?.frozenFlowchart) {
    return FLOWCHART_PLAN_V1;
  }
  const normalizedEdition = options?.edition ?? '0.2.21';
  const manifestEdition = HEADER_MANIFEST_028[normalizedEdition];
  const manifestEntry = manifestEdition?.[notationId];
  if (!manifestEntry || manifestEntry.enabled === false) return undefined;
  const meta = NOTATION_META[notationId];
  if (!meta) return undefined;

  const vocab = getNotationVocabulary(notationId, normalizedEdition);
  if (!vocab || !vocab.nodeTypes.length) return undefined;

  const admits0214 = editionAdmits0214(normalizedEdition);
  const admits0217 = editionAdmits0217(normalizedEdition);
  const admits0221 = editionAdmits0221(normalizedEdition);

  const admittedWords = vocab.nodeTypes.filter(
    (word) => !(notationId === 'uml-state' && word === 'region'),
  );
  if (!admittedWords.length) return undefined;

  const admittedContainers = notationId === 'uml-sequence'
    ? []
    : vocab.containerTypes.filter(
        (word) =>
          !(notationId === 'uml-state' && word === 'region')
          && isContainerKind028(notationId, word, admits0214, admits0217, admits0221),
      );

  // Enforce invariant: containers ⊆ Object.keys(nodeTypes).
  const nodeTypes: Record<string, string> = {};
  for (const word of Array.from(new Set([...admittedWords, ...admittedContainers])).sort()) {
    nodeTypes[word] = meta.nodeDescriptions[word] ?? `${notationId} ${word}`;
  }

  const relationKeys = vocab.relations;
  if (!relationKeys.length) return undefined;
  const relationTypes: Record<string, string> = {};
  for (const key of relationKeys) {
    relationTypes[key] = meta.relationDescriptions[key] ?? `${notationId} ${key}`;
  }
  const preferredDefault = defaultRelationToken(notationId, meta);
  const defaultRelationType = Object.prototype.hasOwnProperty.call(relationTypes, preferredDefault)
    ? preferredDefault
    : relationKeys[0]!;

  return Object.freeze({
    id: `${notationId}-plan-v1`,
    version: 1,
    profile: notationId,
    edition: normalizedEdition,
    operations: notationId === 'uml-sequence' ? SEQUENCE_OPERATIONS : BASELINE_OPERATIONS,
    nodeTypes: Object.freeze(nodeTypes),
    containers: Object.freeze(admittedContainers),
    relationTypes: Object.freeze(relationTypes),
    defaultRelationType,
    edgeDirections: meta.edgeDirections,
    symbols: Object.freeze([]),
    unsupported: meta.unsupported,
  });
}

function checkPortsRefusal(source: string, graph: PlanSourceGraph): PlanRefusal | undefined {
  const successor = graph as SuccessorSourceGraph028;
  const interpretations = resolveSuccessorGraphNodes028(successor);
  const nodeDiag = [...interpretations.values()].flatMap((item) => item.diagnostics).find((diagnostic) =>
    diagnostic.code.startsWith('coral.port.')
    || diagnostic.code === 'coral.symbol.unknown'
    || diagnostic.code === 'coral.variant.unknown');
  if (nodeDiag) return { code: nodeDiag.code, message: nodeDiag.message };

  const parsed = parseInstalledDocument028(source);
  const reference = assessSuccessorSourcePortReferences028(
    successor,
    installedWrittenPortReferenceRanges028(parsed),
    interpretations,
  ).assessments.flatMap(({ assessment }) => assessment.diagnostics)[0];
  if (reference) return { code: reference.code, message: reference.message };

  if (!editionAdmitsUserSymbols029(parsed.header.effectiveCoralVersion ?? '')) return undefined;
  const limit = assessSuccessorSourcePortLimits029(successor, interpretations)[0];
  return limit ? { code: limit.code, message: limit.message } : undefined;
}

/**
 * Shared GraphIR 4.0.0 export gate returning either the verified portable
 * `SuccessorGraphIr029` or a deterministic `PlanRefusal`.
 */
export function verifyExportGraph(
  source: string,
): { readonly ok: true; readonly graph: SuccessorGraphIr029 } | { readonly ok: false; readonly refusal: PlanRefusal } {
  const verified = verifyPortableSuccessorSource028(source);
  if (!verified.graph || verified.diagnostics.length) {
    return {
      ok: false,
      refusal: {
        code: 'coral.editor.source-export.invalid',
        message: 'the current source has integrity or capability errors',
      },
    };
  }
  const [refusal] = graphIrExportRefusal029(verified.graph, source);
  if (refusal) {
    return { ok: false, refusal: { code: refusal.code, message: refusal.message } };
  }
  const core = successorCoreValidationInput029(verified.graph, { limits: true });
  const model = validateGraphIRSuccessorWithCatalog(core.graph, core.snapshot, core.options);
  if (!model.valid || !model.verification.complete || model.verification.scope !== 'full') {
    const reasons = [...model.errors, ...model.warnings, ...model.verification.obligations]
      .map(({ code, path }) => `${code} at ${path}`)
      .join('; ');
    return {
      ok: false,
      refusal: {
        code: 'coral.editor.source-export.unverified',
        message: reasons || 'the installed GraphIR successor did not verify the portable model',
      },
    };
  }
  return { ok: true, graph: core.graph };
}

/** Bind `@coral-viz/language/plan` to installed catalogs, ports, export verification, and printers. */
export function createInstalledPlanRuntime(
  options?: InstalledPlanRuntimeOptions,
): PlanKernelEnv & {
  readonly runtime: PlanSourceRuntime;
  readonly validator: PlanSemanticValidator;
} {
  const runtime: PlanSourceRuntime = {
    parseDocument: (source): PlanParsedDocument => parseInstalledDocument028(source),
    projectSource: (sourceOrDoc): PlanProjectionResult =>
      projectInstalledSourceToSuccessor028(
        typeof sourceOrDoc === 'string'
          ? sourceOrDoc
          : (sourceOrDoc as ReturnType<typeof parseInstalledDocument028>),
      ),
    pinEdition029: (source) => pinInstalledDocumentEdition029(source),
    printUserSymbolDefinition: (symbol, newline) => printUserSymbolDefinition029(symbol, newline),
    printSourcePortLine: (port) => printSourcePortLine029({
      id: port.id,
      direction: port.direction,
      ...(port.anchor !== undefined ? { anchor: port.anchor } : {}),
      ...(port.label !== undefined ? { label: port.label } : {}),
      ...(port.maxConnections !== undefined ? { maxConnections: port.maxConnections } : {}),
    }),
  };

  const validator: PlanSemanticValidator = {
    resolveCapability: (notationOrProfile, edition) =>
      buildNotationCapability(notationOrProfile, {
        ...options?.capabilityOptions,
        ...(edition !== undefined ? { edition } : {}),
      }),
    resolveNodePorts: (graph) => resolveSuccessorGraphNodes028(graph as SuccessorSourceGraph028),
    checkPorts: (source, graph) => checkPortsRefusal(source, graph),
    checkExportGate: (source) => {
      const verified = verifyExportGraph(source);
      return verified.ok ? undefined : verified.refusal;
    },
    isContainer: (node: PlanSourceNode, graph: PlanSourceGraph, effectiveVersion?: string) => {
      const notationId = graph.catalog.id || graph.profile.id;
      const admits0214 = effectiveVersion !== undefined && editionAdmits0214(effectiveVersion);
      const admits0217 = effectiveVersion !== undefined && editionAdmits0217(effectiveVersion);
      const admits0221 = effectiveVersion !== undefined && editionAdmits0221(effectiveVersion);
      return isContainerKind028(notationId, node.type, admits0214, admits0217, admits0221);
    },
  };

  return { runtime, validator };
}

/**
 * Measurement with the shared SVG layout of the successor display graph.
 * Dynamically imports `./svg/layout.js` so `elkjs` stays out of main editor bundles.
 */
export function previewGeometry(options: PreviewGeometryOptions): MeasurePlanGeometry {
  return async (graph) => {
    const { layoutGraphForSvg } = await import('./svg/layout.js');
    const { display, semanticInterpretations } = successorSourceDisplayWithSemanticPorts028(
      graph as SuccessorSourceGraph028,
    );
    const laid = await layoutGraphForSvg(display, {
      direction: options.direction,
      svgOptions: options.svgOptions ?? {},
      semanticInterpretations,
      ...(options.spacing?.nodeNode !== undefined ? { nodeSpacing: options.spacing.nodeNode } : {}),
      ...(options.spacing?.layerSpacing !== undefined ? { layerSpacing: options.spacing.layerSpacing } : {}),
    });
    return Object.assign(
      new Map(
        laid.nodes.map((node) => [
          node.id,
          {
            x: node.position?.x ?? NaN,
            y: node.position?.y ?? NaN,
            width: node.dimensions?.width ?? NaN,
            height: node.dimensions?.height ?? NaN,
          },
        ]),
      ),
      { diagnostics: laid.layoutDiagnostics028 ?? [] },
    );
  };
}
