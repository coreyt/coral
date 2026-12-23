/**
 * Deterministic, zero-dependency "Did you mean?" vocabulary matcher and hint formatter.
 *
 * Combines case/separator normalization, curated semantic alias tables (strictly
 * filtered to the active candidate set), and length-bounded Optimal String Alignment
 * (Damerau-Levenshtein) edit distance. All lookup structures use `Map` so prototype
 * keys (`constructor`, `__proto__`, `toString`, etc.) are always safe.
 */

export type DidYouMeanKind = 'relation' | 'node-type' | 'symbol' | 'variant' | 'generic';

export type DidYouMeanQuoteStyle = 'double' | 'bracket' | 'none';

export interface DidYouMeanOptions {
  /** Vocabulary category used to pick semantic alias tables. Default: `'generic'`. */
  kind?: DidYouMeanKind;
  /** Optional active Coral notation ID (e.g. `'infrastructure'`, `'architecture'`). */
  notation?: string;
  /** Maximum suggestions returned. Default: `3`. */
  maxSuggestions?: number;
  /** Optional explicit edit-distance cap overriding the length-bounded default. */
  maxDistance?: number;
  /** Quoting style used by `formatDidYouMeanHint`. Default: `'double'`. */
  quote?: DidYouMeanQuoteStyle;
  /**
   * When no close match exists and candidate count is `<= listValidThreshold`,
   * `formatDidYouMeanHint` lists valid options. Set to `0` to suppress listing.
   * Default: `6`.
   */
  listValidThreshold?: number;
  /**
   * Restrict to high-confidence matches only (used for optional near-miss warnings
   * such as unmapped node types). Disables valid-option fallback listing.
   */
  highConfidenceOnly?: boolean;
}

function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/[-_\s]+/g, '');
}

function compareCodeUnits(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

const MAX_EDIT_LENGTH = 64;

function aliasMap(entries: readonly (readonly [readonly string[], readonly string[]])[]): ReadonlyMap<string, readonly string[]> {
  const map = new Map<string, readonly string[]>();
  for (const [keys, targets] of entries) {
    for (const key of keys) {
      map.set(key.toLowerCase(), targets);
      const norm = normalizeKey(key);
      if (!map.has(norm)) map.set(norm, targets);
    }
  }
  return map;
}

const NOTATION_RELATION_ALIASES: ReadonlyMap<string, ReadonlyMap<string, readonly string[]>> = new Map([
  ['infrastructure', aliasMap([
    [['http', 'https', 'rpc', 'grpc', 'rest', 'call', 'calls', 'request', 'req', 'api'], ['sync']],
    [['queue', 'event', 'events', 'kafka', 'pubsub', 'message', 'msg', 'broker', 'stream', 'webhook', 'emit'], ['async']],
    [['db', 'sql', 'query', 'read', 'reads', 'write', 'writes', 'storage', 'store', 'persist', 'fetch'], ['data']],
    [['tls', 'ssl', 'mtls', 'vpc', 'vpn', 'firewall', 'auth', 'secure', 'encrypted'], ['network']],
    [['route', 'routes', 'redirect', 'forward', 'proxy', 'ingress', 'egress', 'traffic', 'tcp', 'udp'], ['network']],
    [['metrics', 'logs', 'logging', 'telemetry', 'trace', 'tracing', 'observe', 'observability', 'alert'], ['monitoring']],
    [['replicate', 'replica', 'mirror', 'backup', 'failover'], ['replication']],
    [['resolve', 'domain', 'cname'], ['dns']],
    [['note', 'comment'], ['annotation']],
  ])],
  ['architecture', aliasMap([
    [['http', 'https', 'rest', 'grpc', 'rpc', 'request', 'call', 'invoke'], ['calls', 'sync']],
    [['sql', 'query', 'select', 'fetch', 'get', 'read'], ['reads', 'data']],
    [['save', 'insert', 'update', 'persist', 'store', 'put', 'post', 'write'], ['writes', 'data']],
    [['queue', 'event', 'events', 'pubsub', 'message', 'msg', 'kafka', 'broker', 'emit'], ['async']],
    [['depends', 'depend', 'use'], ['uses']],
    [['duplex', 'twoway', 'both'], ['bidirectional']],
    [['note', 'comment'], ['annotation']],
  ])],
  ['bpmn', aliasMap([
    [['next', 'then', 'link', 'flow', 'sequenceFlow', 'sequence-flow', 'seq', 'step', 'transition'], ['sequence']],
    [['msg', 'message', 'messageFlow', 'message-flow', 'send', 'notify'], ['message']],
    [['assoc', 'data', 'dataAssociation'], ['association']],
    [['note', 'comment'], ['annotation']],
  ])],
  ['flowchart', aliasMap([
    [['next', 'then', 'link', 'edge', 'arrow', 'sequence', 'sequenceFlow', 'transition', 'step', 'connect'], ['flow']],
    [['note', 'comment'], ['annotation']],
  ])],
  ['block', aliasMap([
    [['next', 'then', 'link', 'edge', 'arrow', 'connect'], ['flow']],
    [['note', 'comment'], ['annotation']],
  ])],
  ['sketch', aliasMap([
    [['next', 'then', 'link', 'edge', 'arrow', 'connect'], ['flow']],
    [['note', 'comment'], ['annotation']],
  ])],
  ['uml-class', aliasMap([
    [['extends', 'extend', 'inherits', 'inherit', 'subclass', 'superclass', 'is-a', 'isa'], ['generalization', 'inheritance']],
    [['implements', 'implement', 'realizes', 'realize'], ['realization']],
    [['has', 'owns', 'contains', 'composed', 'compose', 'part-of'], ['composition', 'aggregation']],
    [['aggregates', 'aggregate', 'shared'], ['aggregation']],
    [['uses', 'use', 'depends', 'depend', 'calls'], ['dependency']],
    [['relates', 'links', 'ref', 'references', 'associated'], ['association']],
    [['note', 'comment'], ['annotation']],
  ])],
  ['erd', aliasMap([
    [['has', 'fk', 'references', 'ref', 'foreign-key', 'foreignkey', 'belongs', 'relates', 'link', 'links'], ['identifying', 'nonIdentifying', 'relationship']],
    [['strong', 'dependent'], ['identifying']],
    [['weak', 'optional', 'non-identifying'], ['nonIdentifying']],
    [['note', 'comment'], ['annotation']],
  ])],
  ['uml-sequence', aliasMap([
    [['call', 'calls', 'http', 'https', 'request', 'req', 'rpc', 'grpc', 'synchronous', 'invoke'], ['sync']],
    [['reply', 'response', 'res', 'resp', 'result', 'callback'], ['return']],
    [['event', 'emit', 'notify', 'fire', 'asynchronous', 'message', 'msg', 'send'], ['async']],
    [['new', 'spawn', 'init', 'construct'], ['create']],
    [['delete', 'kill', 'stop', 'terminate', 'close'], ['destroy']],
  ])],
  ['aiml', aliasMap([
    [['data', 'data-flow', 'flow', 'input', 'output', 'feed', 'pipe'], ['dataFlow']],
    [['train', 'fit', 'finetune', 'fine-tune'], ['training']],
    [['predict', 'infer', 'serve', 'query', 'prompt', 'generate'], ['inference']],
    [['embed', 'vector', 'vectors', 'encode'], ['embedding']],
    [['tool', 'tool-use', 'call', 'invoke', 'mcp', 'function'], ['toolUse']],
    [['note', 'comment'], ['annotation']],
  ])],
  ['data-engineering', aliasMap([
    [['batch', 'batch-flow', 'etl', 'elt', 'load', 'extract'], ['batchFlow']],
    [['stream', 'stream-flow', 'kafka', 'cdc', 'realtime', 'event'], ['streamFlow']],
    [['track', 'provenance', 'derive'], ['lineage']],
    [['check', 'validate', 'test', 'dq'], ['quality']],
    [['note', 'comment'], ['annotation']],
  ])],
  ['code', aliasMap([
    [['call', 'invoke', 'invokes', 'run'], ['calls']],
    [['import', 'require', 'requires', 'include', 'includes'], ['imports']],
    [['extend', 'inherits', 'inherit'], ['extends']],
    [['implement', 'realizes'], ['implements']],
    [['use', 'depends', 'depend', 'references'], ['uses']],
    [['has', 'owns', 'holds', 'defines'], ['contains']],
    [['note', 'comment'], ['annotation']],
  ])],
  ['uml-state', aliasMap([
    [['next', 'flow', 'trigger', 'event', 'goto', 'edge'], ['transition']],
    [['note', 'comment'], ['annotation']],
  ])],
]);

const GENERAL_RELATION_ALIASES: ReadonlyMap<string, readonly string[]> = aliasMap([
  [['http', 'https', 'rpc', 'grpc', 'rest', 'request', 'call'], ['sync', 'calls', 'network']],
  [['queue', 'event', 'kafka', 'pubsub', 'message', 'msg', 'emit'], ['async', 'message']],
  [['db', 'sql', 'query', 'read'], ['data', 'reads']],
  [['save', 'insert', 'persist', 'write'], ['writes', 'data']],
  [['next', 'then', 'link'], ['sequence', 'flow', 'transition']],
  [['extends', 'inherits'], ['generalization', 'inheritance', 'extends']],
  [['implements'], ['realization', 'implements']],
  [['reply', 'response'], ['return']],
  [['note', 'comment'], ['annotation']],
]);

const NODE_TYPE_ALIASES: ReadonlyMap<string, readonly string[]> = aliasMap([
  [['db', 'postgres', 'postgresql', 'pg', 'mysql', 'mariadb', 'mongo', 'mongodb', 'sql', 'rds', 'aurora', 'dynamodb', 'sqlite', 'oracle', 'datastore'], ['database', 'warehouse', 'nosql']],
  [['svc', 'microservice', 'backend', 'api', 'server', 'app', 'webapp', 'worker', 'ec2', 'ecs'], ['service', 'compute', 'container', 'system']],
  [['service'], ['compute', 'container']],
  [['lb', 'alb', 'nlb', 'elb', 'balancer', 'load-balancer', 'load_balancer', 'ingress', 'proxy', 'nginx'], ['loadBalancer', 'load-balancer', 'gateway']],
  [['k8s', 'kube', 'pod', 'pods', 'eks', 'gke', 'aks', 'docker'], ['kubernetes', 'k8s', 'container', 'cluster']],
  [['user', 'users', 'client', 'clients', 'customer', 'human', 'browser', 'mobile'], ['actor', 'person', 'users']],
  [['msg', 'broker', 'kafka', 'sqs', 'sns', 'rabbitmq', 'pubsub', 'event-bus', 'bus', 'topic'], ['queue', 'eventBus', 'stream']],
  [['fn', 'func', 'lambda', 'serverless', 'cloudrun', 'faas'], ['function']],
  [['bucket', 's3', 'gcs', 'blob', 'blobs', 'objectstorage', 'efs', 'ebs', 'disk', 'volume'], ['storage', 'blockStorage', 'lake']],
  [['redis', 'memcached', 'elasticache'], ['cache']],
  [['cloudfront', 'akamai', 'fastly'], ['cdn']],
  [['auth', 'cognito', 'kms', 'vault', 'identity'], ['iam', 'secrets']],
  [['logs', 'metrics', 'prometheus', 'grafana', 'datadog', 'cloudwatch', 'telemetry'], ['monitoring', 'dashboard']],
  [['fw', 'shield', 'cloudflare'], ['waf', 'firewall']],
  [['route53', 'domain'], ['dns']],
  [['tbl', 'table'], ['entity', 'table']],
  [['start', 'begin'], ['startEvent', 'initial', 'terminal']],
  [['end', 'stop', 'finish'], ['endEvent', 'final', 'terminal']],
  [['cond', 'condition', 'branch', 'switch'], ['decision', 'exclusiveGateway', 'choice']],
  [['activity', 'action', 'job'], ['task', 'process', 'step']],
  [['gpt', 'claude', 'gemini', 'transformer'], ['llm', 'model', 'ml']],
  [['vectordb', 'vector-db', 'vector_db', 'vector-store', 'vector_store', 'pinecone', 'qdrant', 'weaviate', 'chroma'], ['vectorStore', 'vectorDb']],
  [['etl', 'elt', 'dbt', 'spark', 'flink', 'airflow'], ['transform', 'pipeline', 'batch']],
  [['snowflake', 'bigquery', 'redshift', 'databricks'], ['warehouse', 'lake']],
  [['comment', 'memo', 'callout'], ['note', 'annotation', 'comment']],
  [['subgraph', 'zone', 'pkg', 'package', 'folder'], ['group', 'boundary', 'cluster', 'namespace', 'composite']],
]);

const GENERIC_ALIASES: ReadonlyMap<string, readonly string[]> = aliasMap([
  // Cloud providers
  [['amazon', 'amazonwebservices'], ['aws']],
  [['google', 'googlecloud'], ['gcp']],
  [['microsoft', 'msft'], ['azure']],
  [['kubernetes', 'kube'], ['k8s']],
  // Style terms
  [['dash'], ['dashed']],
  [['dot'], ['dotted']],
  [['bold', 'heavy'], ['thick']],
  [['normal', 'thin'], ['regular']],
  [['grey'], ['gray']],
  // UML modifiers
  [['const', 'final', 'immutable'], ['readonly']],
  // ERD column flags
  [['primary', 'primarykey', 'primary-key'], ['pk']],
  [['foreign', 'foreignkey', 'foreign-key', 'ref'], ['fk']],
  [['unique', 'uniq'], ['uk']],
  [['notnull', 'not-null', 'required', 'nonnull'], ['not null']],
  [['nullable', 'optional'], ['null']],
]);

/**
 * Standard deterministic Levenshtein edit distance (insertions, deletions, substitutions).
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  // Swap so the shorter string drives DP row width: O(min(N, M)) memory.
  const long = a.length >= b.length ? a : b;
  const short = a.length >= b.length ? b : a;
  const width = short.length;
  const row = new Array<number>(width + 1);
  for (let j = 0; j <= width; j++) row[j] = j;

  for (let i = 1; i <= long.length; i++) {
    let diagonal = row[0]!;
    row[0] = i;
    const ca = long.charCodeAt(i - 1);
    for (let j = 1; j <= width; j++) {
      const previous = row[j]!;
      const cost = ca === short.charCodeAt(j - 1) ? 0 : 1;
      const deletion = previous + 1;
      const insertion = row[j - 1]! + 1;
      const substitution = diagonal + cost;
      row[j] = Math.min(deletion, insertion, substitution);
      diagonal = previous;
    }
  }
  return row[width]!;
}

/**
 * Bounded Optimal String Alignment distance (adds adjacent transpositions as cost 1).
 * Bails out early (returning `maxDist + 1`) when the distance cannot stay `<= maxDist`.
 */
function osaDistance(a: string, b: string, maxDist: number): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;

  // Swap so the shorter string drives DP row width.
  const long = a.length >= b.length ? a : b;
  const short = a.length >= b.length ? b : a;
  const alen = long.length;
  const blen = short.length;
  if (blen === 0) return alen;

  let prevPrev = new Array<number>(blen + 1).fill(maxDist + 1);
  let prev = new Array<number>(blen + 1);
  let curr = new Array<number>(blen + 1);
  for (let j = 0; j <= blen; j++) prev[j] = j;

  let prevRowMin = 0;
  for (let i = 1; i <= alen; i++) {
    curr[0] = i;
    let rowMin = i;
    const ca = long.charCodeAt(i - 1);
    for (let j = 1; j <= blen; j++) {
      const cb = short.charCodeAt(j - 1);
      const cost = ca === cb ? 0 : 1;
      let best = Math.min(
        prev[j]! + 1,
        curr[j - 1]! + 1,
        prev[j - 1]! + cost,
      );
      if (i > 1 && j > 1 && ca === short.charCodeAt(j - 2) && long.charCodeAt(i - 2) === cb) {
        best = Math.min(best, prevPrev[j - 2]! + 1);
      }
      curr[j] = best;
      if (best < rowMin) rowMin = best;
    }
    if (rowMin > maxDist && prevRowMin > maxDist) return maxDist + 1;
    prevRowMin = rowMin;
    const tmp = prevPrev;
    prevPrev = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[blen]!;
}

function defaultMaxDistance(inputLen: number, highConfidenceOnly: boolean): number {
  if (highConfidenceOnly) {
    if (inputLen <= 4) return 0;
    if (inputLen <= 6) return 1;
    return 2;
  }
  if (inputLen <= 2) return 0;
  if (inputLen <= 5) return 1;
  if (inputLen <= 9) return 2;
  return 3;
}

function stripSymbolPrefix(value: string): string | undefined {
  const dash = value.indexOf('-');
  if (dash <= 0 || dash >= value.length - 1) return undefined;
  return value.slice(dash + 1);
}

function lookupAliases(
  input: string,
  kind: DidYouMeanKind,
  notation?: string,
): readonly string[] {
  const lower = input.toLowerCase();
  const norm = normalizeKey(input);
  if (kind === 'relation') {
    if (notation) {
      const notationMap = NOTATION_RELATION_ALIASES.get(notation);
      const hit = notationMap?.get(lower) ?? notationMap?.get(norm);
      if (hit) return hit;
    }
    return GENERAL_RELATION_ALIASES.get(lower) ?? GENERAL_RELATION_ALIASES.get(norm) ?? [];
  }
  if (kind === 'node-type' || kind === 'symbol') {
    const hit = NODE_TYPE_ALIASES.get(lower) ?? NODE_TYPE_ALIASES.get(norm);
    if (hit) return hit;
    if (kind === 'symbol') {
      const stripped = stripSymbolPrefix(input);
      if (stripped) {
        const sLower = stripped.toLowerCase();
        const sNorm = normalizeKey(stripped);
        return NODE_TYPE_ALIASES.get(sLower) ?? NODE_TYPE_ALIASES.get(sNorm) ?? [];
      }
    }
    return [];
  }
  if (kind === 'generic') {
    return GENERIC_ALIASES.get(lower) ?? GENERIC_ALIASES.get(norm) ?? [];
  }
  return [];
}

/**
 * Return up to `maxSuggestions` deterministic suggestions from `candidates` for `input`.
 * Never returns values outside `candidates`.
 */
export function suggestCandidates(
  input: string,
  candidates: readonly string[],
  options: DidYouMeanOptions = {},
): string[] {
  const trimmed = input.trim();
  if (!trimmed || candidates.length === 0) return [];

  const kind = options.kind ?? 'generic';
  const maxSuggestions = options.maxSuggestions ?? 3;
  const highConfidenceOnly = options.highConfidenceOnly ?? false;
  if (maxSuggestions <= 0) return [];

  // Deduplicate and sort candidates once so all subsequent logic is order-independent.
  const unique = [...new Set(candidates)].sort(compareCodeUnits);
  const lowerMap = new Map<string, string[]>();
  const normMap = new Map<string, string[]>();
  const suffixNormMap = new Map<string, string[]>();

  for (const cand of unique) {
    const lc = cand.toLowerCase();
    const lcList = lowerMap.get(lc);
    if (lcList) lcList.push(cand);
    else lowerMap.set(lc, [cand]);

    const nc = normalizeKey(cand);
    if (nc.length > 0) {
      const ncList = normMap.get(nc);
      if (ncList) ncList.push(cand);
      else normMap.set(nc, [cand]);
    }

    if (kind === 'symbol') {
      const suffix = stripSymbolPrefix(cand);
      if (suffix) {
        const sn = normalizeKey(suffix);
        if (sn.length > 0) {
          const snList = suffixNormMap.get(sn);
          if (snList) snList.push(cand);
          else suffixNormMap.set(sn, [cand]);
        }
      }
    }
  }

  const inputLower = trimmed.toLowerCase();
  const inputNorm = normalizeKey(trimmed);

  // Tier 1: Exact case-insensitive or separator-normalized match.
  const exactCi = (lowerMap.get(inputLower) ?? []).filter((c) => c !== trimmed);
  if (exactCi.length > 0) return exactCi.slice(0, maxSuggestions);

  if (inputNorm.length > 0) {
    const exactNorm = (normMap.get(inputNorm) ?? []).filter((c) => c !== trimmed);
    if (exactNorm.length > 0) return exactNorm.slice(0, maxSuggestions);
  }

  // Tier 2a (symbol): Match bare or foreign-prefixed symbol stem against candidate suffixes
  // (e.g. "arch-database" in infrastructure -> "infra-database", or "database" -> "arch-database").
  if (kind === 'symbol') {
    const stem = stripSymbolPrefix(trimmed) ?? trimmed;
    const stemNorm = normalizeKey(stem);
    if (stemNorm.length > 0) {
      const stemMatches = (suffixNormMap.get(stemNorm) ?? []).filter((c) => c !== trimmed);
      if (stemMatches.length > 0) return stemMatches.slice(0, maxSuggestions);
    }
  }

  // Tier 2b: Curated semantic alias lookup (strictly filtered to active candidates).
  const aliasTargets = lookupAliases(trimmed, kind, options.notation);
  if (aliasTargets.length > 0) {
    const resolved: string[] = [];
    const seen = new Set<string>();
    const addMatch = (value: string) => {
      if (value !== trimmed && !seen.has(value)) {
        seen.add(value);
        resolved.push(value);
      }
    };
    for (const target of aliasTargets) {
      const tLower = target.toLowerCase();
      const tNorm = normalizeKey(target);
      for (const hit of lowerMap.get(tLower) ?? []) addMatch(hit);
      if (tNorm.length > 0) {
        for (const hit of normMap.get(tNorm) ?? []) addMatch(hit);
        if (kind === 'symbol') {
          for (const hit of suffixNormMap.get(tNorm) ?? []) addMatch(hit);
        }
      }
    }
    if (resolved.length > 0) return resolved.slice(0, maxSuggestions);
  }

  // Tier 3: Bounded OSA (Damerau-Levenshtein) edit distance.
  if (trimmed.length > MAX_EDIT_LENGTH) return [];
  const maxDist = options.maxDistance ?? defaultMaxDistance(trimmed.length, highConfidenceOnly);
  if (!Number.isFinite(maxDist) || maxDist <= 0) return [];

  interface ScoredCandidate {
    value: string;
    distance: number;
    lenDiff: number;
  }

  const scored: ScoredCandidate[] = [];
  for (const cand of unique) {
    if (cand === trimmed || cand.length > MAX_EDIT_LENGTH) continue;
    const candLower = cand.toLowerCase();
    const candNorm = normalizeKey(cand);
    let dist = osaDistance(inputLower, candLower, maxDist);
    if (inputNorm.length > 0 && candNorm.length > 0) {
      const normDist = osaDistance(inputNorm, candNorm, maxDist);
      if (normDist < dist) dist = normDist;
    }
    if (kind === 'symbol') {
      const inputStem = stripSymbolPrefix(trimmed);
      const candStem = stripSymbolPrefix(cand);
      if (candStem) {
        const stemToCompare = inputStem ? normalizeKey(inputStem) : inputNorm;
        const candStemNorm = normalizeKey(candStem);
        if (stemToCompare.length >= 3) {
          const stemDist = osaDistance(stemToCompare, candStemNorm, maxDist);
          if (stemDist < dist) dist = stemDist;
        }
      }
    }
    if (dist > maxDist) continue;
    if (highConfidenceOnly) {
      const relativeCap = Math.floor(Math.max(inputLower.length, candLower.length) / 3);
      if (dist > Math.max(1, relativeCap)) continue;
      if (dist > Math.floor(Math.min(inputLower.length, candLower.length) / 2)) continue;
    }
    scored.push({
      value: cand,
      distance: dist,
      lenDiff: Math.abs(cand.length - trimmed.length),
    });
  }

  if (scored.length === 0) return [];

  scored.sort((a, b) =>
    a.distance - b.distance ||
    a.lenDiff - b.lenDiff ||
    compareCodeUnits(a.value, b.value),
  );

  const bestDistance = scored[0]!.distance;
  const bestMatches = scored.filter((item) => item.distance === bestDistance);
  if (highConfidenceOnly && bestMatches.length > 2) return [];
  return bestMatches.slice(0, maxSuggestions).map((item) => item.value);
}

function formatToken(value: string, quote: DidYouMeanQuoteStyle): string {
  if (quote === 'bracket') return `"[${value}]"`;
  if (quote === 'none') return value;
  return `"${value}"`;
}

/**
 * Format an actionable hint string such as `Did you mean "[sync]"?` or
 * `Valid options: "aws", "azure", "gcp", "generic".`.
 * Returns `undefined` when no close match exists and candidate count exceeds `listValidThreshold`.
 */
export function formatDidYouMeanHint(
  input: string,
  candidates: readonly string[],
  options: DidYouMeanOptions = {},
): string | undefined {
  const quote = options.quote ?? 'double';
  const suggestions = suggestCandidates(input, candidates, options);
  if (suggestions.length === 1) {
    return `Did you mean ${formatToken(suggestions[0]!, quote)}?`;
  }
  if (suggestions.length === 2) {
    return `Did you mean ${formatToken(suggestions[0]!, quote)} or ${formatToken(suggestions[1]!, quote)}?`;
  }
  if (suggestions.length > 2) {
    const head = suggestions.slice(0, -1).map((item) => formatToken(item, quote)).join(', ');
    const tail = formatToken(suggestions[suggestions.length - 1]!, quote);
    return `Did you mean ${head}, or ${tail}?`;
  }

  const threshold = options.highConfidenceOnly ? 0 : (options.listValidThreshold ?? 6);
  if (threshold <= 0) return undefined;
  const unique = [...new Set(candidates)].sort(compareCodeUnits);
  if (unique.length === 0 || unique.length > threshold) return undefined;
  return `Valid options: ${unique.map((item) => formatToken(item, quote)).join(', ')}.`;
}
