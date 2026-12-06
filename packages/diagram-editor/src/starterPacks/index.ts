import { readIconBundle029, type MyIcon029 } from '../myIcons029';

export type StarterPackId = 'k8s-cncf' | 'cloud-generic' | 'platform-primitives';

export interface StarterPackMetadata {
  readonly id: StarterPackId;
  readonly name: string;
  readonly description: string;
  readonly count: number;
  readonly license: 'Apache-2.0' | 'CC0-1.0';
  readonly notice: string;
  readonly tags: readonly string[];
}

export const STARTER_PACK_PREFIXES: Readonly<Record<StarterPackId, string>> = Object.freeze({
  'k8s-cncf': 'k8s_',
  'cloud-generic': 'cloud_',
  'platform-primitives': 'plat_',
});

export const STARTER_PACK_CATALOG: readonly StarterPackMetadata[] = Object.freeze([
  {
    id: 'k8s-cncf',
    name: 'Kubernetes & Cloud Native',
    description: 'Vendor-neutral geometric icons for workloads, networking, storage, and cluster governance.',
    count: 26,
    license: 'Apache-2.0',
    notice: 'Original Apache-2.0 primitives; not affiliated with or endorsed by CNCF or the Linux Foundation.',
    tags: ['kubernetes', 'k8s', 'cloud-native'],
  },
  {
    id: 'cloud-generic',
    name: 'Generic Cloud Topology',
    description: 'Vendor-neutral cloud architecture primitives for networking, storage, compute, security, and observability.',
    count: 24,
    license: 'CC0-1.0',
    notice: 'Original CC0-1.0 vendor-neutral cloud topology primitives; proprietary vendor cloud brand marks are not bundled.',
    tags: ['cloud', 'infrastructure', 'topology'],
  },
  {
    id: 'platform-primitives',
    name: 'Platform & DevOps Primitives',
    description: 'Platform engineering symbols for CI/CD pipelines, Git workflows, security, and observability.',
    count: 24,
    license: 'Apache-2.0',
    notice: 'Original Apache-2.0 geometric primitives for platform engineering and DevOps workflows.',
    tags: ['platform', 'devops', 'cicd'],
  },
]);

const STARTER_PACK_ICON_SUFFIXES: Readonly<Record<StarterPackId, ReadonlySet<string>>> = Object.freeze({
  'k8s-cncf': new Set([
    'cluster', 'configmap', 'container', 'cronjob', 'daemonset', 'deployment', 'endpoint',
    'gateway', 'helm_chart', 'hpa', 'ingress', 'job', 'namespace', 'networkpolicy', 'node',
    'pod', 'pv', 'pvc', 'rbac_role', 'replicaset', 'secret', 'service', 'serviceaccount',
    'sidecar', 'statefulset', 'storageclass',
  ]),
  'cloud-generic': new Set([
    'api_gateway', 'autoscale_group', 'block_volume', 'cache', 'cdn', 'compute_vm', 'dns',
    'event_bus', 'file_share', 'function', 'iam', 'kms_vault', 'load_balancer',
    'log_collector', 'message_queue', 'metrics', 'monitor_alert', 'nat_gateway',
    'object_storage', 'registry', 'subnet', 'vpc', 'vpn_bastion', 'waf',
  ]),
  'platform-primitives': new Set([
    'api_endpoint', 'commit_tag', 'dashboard', 'distributed_trace', 'feature_flag',
    'git_branch', 'health_check', 'incident_bell', 'merge_pr', 'oauth_lock', 'package',
    'pipeline', 'policy_shield', 'queue_worker', 'rate_limiter', 'release_gate', 'runbook',
    'schedule_cron', 'schema_registry', 'search_index', 'secret_key', 'terminal_cli',
    'tls_cert', 'webhook',
  ]),
});

export function starterPackIdForIcon(icon: Pick<MyIcon029, 'definition'>): StarterPackId | 'custom' {
  const id = icon.definition.id;
  for (const [packId, prefix] of Object.entries(STARTER_PACK_PREFIXES) as [StarterPackId, string][]) {
    if (id.startsWith(prefix) && STARTER_PACK_ICON_SUFFIXES[packId].has(id.slice(prefix.length))) {
      return packId;
    }
  }
  return 'custom';
}

export async function loadStarterPack(id: StarterPackId): Promise<MyIcon029[]> {
  let mod: { default?: unknown };
  switch (id) {
    case 'k8s-cncf':
      mod = await import('./packs/k8s-cncf.json');
      break;
    case 'cloud-generic':
      mod = await import('./packs/cloud-generic.json');
      break;
    case 'platform-primitives':
      mod = await import('./packs/platform-primitives.json');
      break;
    default: {
      const exhaustive: never = id;
      throw new Error(`Unknown starter pack: ${String(exhaustive)}`);
    }
  }
  const payload = mod.default ?? mod;
  return readIconBundle029(JSON.stringify(payload));
}

export interface StarterPackImportPlan029 {
  readonly toAdd: readonly MyIcon029[];
  readonly unchanged: readonly MyIcon029[];
  readonly conflicts: readonly { incoming: MyIcon029; existing: MyIcon029 }[];
}

export function planStarterPackImport029(
  packIcons: readonly MyIcon029[],
  existingIcons: readonly MyIcon029[],
): StarterPackImportPlan029 {
  const byId = new Map(existingIcons.map((icon) => [icon.definition.id, icon]));
  const toAdd: MyIcon029[] = [];
  const unchanged: MyIcon029[] = [];
  const conflicts: { incoming: MyIcon029; existing: MyIcon029 }[] = [];

  for (const icon of packIcons) {
    const existing = byId.get(icon.definition.id);
    if (!existing) {
      toAdd.push(icon);
    } else if (existing.digest === icon.digest) {
      unchanged.push(icon);
    } else {
      conflicts.push({ incoming: icon, existing });
    }
  }

  return { toAdd, unchanged, conflicts };
}
