import { describe, expect, it } from 'vitest';
import { parseStructurizr } from '../src/index.js';

function codes(result: ReturnType<typeof parseStructurizr>): string[] {
  return result.diagnostics.map((d) => d.code);
}

describe('IMP-10: Structurizr DSL architecture importer', () => {
  it('lowers workspace, person, softwareSystem, container, component, groups, and relationships into Coral architecture GraphIR 3', () => {
    const r = parseStructurizr(`
workspace "Internet Banking" "Core retail banking architecture" {
    model {
        customer = person "Customer" "A personal banking customer"
        mail = softwareSystem "E-Mail System" "External SMTP gateway" "External"

        banking = softwareSystem "Internet Banking System" "Allows customers to view accounts" {
            web = container "Web Application" "Delivers UI" "React / TypeScript"
            api = container "API Application" "Provides banking JSON API" "Node.js" {
                auth = component "Auth Controller" "Handles OAuth2" "Express"
                accounts = component "Accounts Service" "Queries balances" "TypeScript"
            }
            db = container "Database" "Stores user credentials" "PostgreSQL" "Database"
            events = container "Event Bus" "Streams ledger updates" "Kafka" "Queue"
        }

        customer -> web "Visits" "HTTPS"
        web -> auth "Calls" "JSON/HTTPS"
        auth -> accounts "Invokes"
        accounts -> db "Reads from and writes to" "SQL/TLS"
        accounts -> events "Publishes" "Kafka" {
            tags "Asynchronous"
        }
        accounts -> mail "Sends notifications" "SMTP"
    }

    views {
        container banking "Containers" "Banking Containers" {
            include *
            autoLayout lr
        }
        styles {
            element "Database" {
                shape Cylinder
            }
        }
    }
}
`);

    expect(r.success).toBe(true);
    expect(r.graph?.name).toBe('Internet Banking');
    expect(r.graph?.metadata).toMatchObject({
      notation: 'architecture',
      custom: expect.objectContaining({
        sourceDialect: 'structurizr-dsl',
        identifiersMode: 'flat',
        description: 'Core retail banking architecture',
      }),
    });
    expect(r.graph?.layoutOptions?.direction).toBe('RIGHT');

    const customer = r.graph?.nodes.find((n) => n.id === 'customer');
    const mail = r.graph?.nodes.find((n) => n.id === 'mail');
    const banking = r.graph?.nodes.find((n) => n.id === 'banking');

    expect(customer).toMatchObject({ type: 'actor', label: 'Customer', description: 'A personal banking customer' });
    expect(mail).toMatchObject({ type: 'external_api', label: 'E-Mail System' });
    expect(banking).toMatchObject({ type: 'group', label: 'Internet Banking System' });

    const web = banking?.children?.find((n) => n.id === 'web');
    const api = banking?.children?.find((n) => n.id === 'api');
    const db = banking?.children?.find((n) => n.id === 'db');
    const events = banking?.children?.find((n) => n.id === 'events');
    const auth = api?.children?.find((n) => n.id === 'auth');

    expect(web).toMatchObject({ type: 'service', properties: expect.objectContaining({ technology: 'React / TypeScript' }) });
    expect(api?.type).toBe('group');
    expect(auth).toMatchObject({ type: 'module', label: 'Auth Controller' });
    expect(db?.type).toBe('database');
    expect(events?.type).toBe('queue');

    expect(r.graph?.edges).toHaveLength(6);
    expect(r.graph?.edges[0]).toMatchObject({
      source: 'customer',
      target: 'web',
      type: 'sync',
      label: 'Visits',
      properties: expect.objectContaining({ technology: 'HTTPS' }),
    });
    expect(r.graph?.edges[4]).toMatchObject({
      source: 'accounts',
      target: 'events',
      type: 'async',
      style: { lineStyle: 'dashed' },
    });
    expect(codes(r)).toContain('structurizr.styling.dropped');
  });

  it('supports hierarchical identifiers, deployment environments/nodes/instances, this references, and -/> suppressions', () => {
    const r = parseStructurizr(`
workspace "Cloud Deployment" {
    !identifiers hierarchical
    model {
        user = person "Engineer"
        app = softwareSystem "Platform" {
            api = container "Gateway API" "Edge proxy" "Go" {
                user -> this "Configures"
            }
            db = container "Primary DB" "Relational store" "PostgreSQL"
            api -> db "Queries" "TCP"
        }
        prod = deploymentEnvironment "Production" {
            aws = deploymentNode "AWS" {
                elb = infrastructureNode "ELB" "Load balancer" "AWS ELB"
                ec2 = deploymentNode "EC2" {
                    apiInst = containerInstance app.api
                    elb -> apiInst "Routes" "HTTPS"
                }
            }
        }
        app.api -/> app.db {
            description "Suppressed implied link"
        }
    }
    views {
        deployment app "Production" "ProdView" {
            include *
            autoLayout tb
        }
    }
}
`);

    expect(r.success).toBe(true);
    expect(r.graph?.metadata?.custom).toMatchObject({ identifiersMode: 'hierarchical' });
    expect(r.graph?.layoutOptions?.direction).toBe('DOWN');
    expect(r.graph?.edges).toHaveLength(3);
    expect(r.graph?.edges.some((e) => e.label === 'Configures' && e.source === 'user')).toBe(true);
    expect(r.graph?.edges.some((e) => e.label === 'Routes')).toBe(true);
    expect(codes(r)).toContain('structurizr.no-relationship.ignored');
  });

  it('supports dynamic views with explicit ordering and reports missing workspace cleanly', () => {
    const dyn = parseStructurizr(`
workspace {
    model {
        a = softwareSystem "A"
        b = softwareSystem "B"
        c = softwareSystem "C"
    }
    views {
        dynamic * "Flow" {
            1: a -> b "Starts"
            2: b -> c "Finishes"
        }
    }
}
`);
    expect(dyn.success).toBe(true);
    expect(dyn.graph?.edges).toHaveLength(2);
    expect(dyn.graph?.edges[0].label).toBe('1. Starts');
    expect(dyn.graph?.edges[1].label).toBe('2. Finishes');

    const empty = parseStructurizr('// nothing here');
    expect(empty.success).toBe(false);
    expect(codes(empty)).toContain('structurizr.workspace.missing');
  });
});
