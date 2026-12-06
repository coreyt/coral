// Authentic 0.2.17 tool payloads & error envelopes captured directly from @coral-viz/mcp-server

export const MCP_TOOLS = {
  coral_validate: {
    name: 'coral_validate',
    summary: 'Validates saved Coral source (0.2.8, 0.2.9, 0.2.14, 0.2.17) or GraphIR JSON using the shared ID-first source reader.',
    note: 'Supports optional strict mode. Malformed source stays saveable in the editor while diagnostics locate exact lines and columns.',
    request: {
      tool: 'coral_validate',
      arguments: {
        strict: true,
        content: `@diagram architecture
client service as "Web App" @ (24, 96) pinned
api service as "Orders API" @ (220, 96) pinned
orders database as "Orders DB" @ (460, 16) pinned
worker service as "Order Worker"
idempotency database as "Idempotency Cache"
client -> api [sync] as "POST /orders"
api -> orders [data] as "writes"
api -> worker as "enqueues"
worker -> orders [data] as "updates"
api -> idempotency [data] as "check key"
worker -> idempotency [data] as "record"`,
      },
    },
    response: {
      content: [
        {
          type: 'text',
          text: 'Validation: valid coral-dsl\nSummary: 5 nodes, 6 edges',
        },
      ],
      structuredContent: {
        diagnostics: [],
        schemaIssues: [],
      },
    },
  },

  coral_check_conformance: {
    name: 'coral_check_conformance',
    summary: 'Runs an explicit, read-only U2 profile check across Coral bounded rulesets without mutating saved source.',
    note: 'Reports claimStatus, evaluatedLevel, full findings, notificationLevel-filtered notices, and unverified obligations.',
    request: {
      tool: 'coral_check_conformance',
      arguments: {
        level: 'strict',
        notificationLevel: 'warning',
        content: `@diagram architecture
client service as "Web App" @ (24, 96) pinned
api service as "Orders API" @ (220, 96) pinned
orders database as "Orders DB" @ (460, 16) pinned
worker service as "Order Worker"
idempotency database as "Idempotency Cache"
client -> api [sync] as "POST /orders"
api -> orders [data] as "writes"`,
      },
    },
    response: {
      content: [
        {
          type: 'text',
          text: 'Conformance check: conformant\nEvaluated level: strict\nCoral bounded profile; full external-standard conformance is not claimed.\nFindings: 0; notices: 0; unverified obligations: 0',
        },
      ],
      structuredContent: {
        conformance: {
          evaluatedLevel: 'strict',
          findings: [],
          notices: [],
          exceptions: [],
          unverifiedObligations: [],
          claimStatus: 'conformant',
          ruleset: {
            id: 'coral-architecture',
            profileId: 'architecture',
            version: '0.2.8-bounded.1',
            scope: 'coral-bounded-profile',
          },
          catalog: {
            id: 'architecture',
            version: '1.0.0',
            digest: 'sha256-79f8605c47f88f7b39d988a2e6e7ab5666b0523962db2a6f7aab5c336b5c6ea5',
          },
        },
        source: `@diagram architecture
client service as "Web App" @ (24, 96) pinned
api service as "Orders API" @ (220, 96) pinned
orders database as "Orders DB" @ (460, 16) pinned
worker service as "Order Worker"
idempotency database as "Idempotency Cache"
client -> api [sync] as "POST /orders"
api -> orders [data] as "writes"`,
      },
    },
  },

  coral_layout: {
    name: 'coral_layout',
    summary: 'Computes ELK node and orthogonal edge geometry while keeping human @ (x, y) pinned coordinates fixed.',
    note: 'MCP exposes layered, mrtree, force, and box inside options.algorithm (nodeSpacing, layerSpacing, direction).',
    request: {
      tool: 'coral_layout',
      arguments: {
        content: '@diagram architecture\nclient service as "Web App" @ (24, 96) pinned\napi service as "Orders API" @ (220, 96) pinned\nworker service as "Order Worker"\nclient -> api\napi -> worker',
        options: {
          algorithm: 'layered',
          direction: 'RIGHT',
          nodeSpacing: 48,
          layerSpacing: 72,
        },
      },
    },
    response: {
      content: [
        {
          type: 'text',
          text: `Layout computed with ELK for 3 nodes.

{
  "options": {
    "direction": "RIGHT",
    "nodeSpacing": 48,
    "layerSpacing": 72,
    "algorithm": "layered"
  },
  "layout": {
    "nodes": [
      {
        "id": "api",
        "x": 220,
        "y": 96,
        "width": 150,
        "height": 60
      },
      {
        "id": "client",
        "x": 24,
        "y": 96,
        "width": 150,
        "height": 60
      },
      {
        "id": "worker",
        "x": 456,
        "y": 12,
        "width": 150,
        "height": 60
      }
    ],
    "edges": [
      {
        "id": "edge-1",
        "sections": [
          {
            "startPoint": {
              "x": 149,
              "y": 126
            },
            "bendPoints": [],
            "endPoint": {
              "x": 245,
              "y": 126
            }
          }
        ],
        "waypointIds": []
      },
      {
        "id": "edge-2",
        "sections": [
          {
            "startPoint": {
              "x": 295,
              "y": 96
            },
            "bendPoints": [
              {
                "x": 295,
                "y": 84
              },
              {
                "x": 531,
                "y": 84
              }
            ],
            "endPoint": {
              "x": 531,
              "y": 72
            }
          }
        ],
        "waypointIds": []
      }
    ],
    "width": 618,
    "height": 156
  }
}`,
        },
      ],
    },
  },

  coral_render: {
    name: 'coral_render',
    summary: 'Renders deterministic SVG, standalone HTML, or plain-text ASCII (document or code-comment profile).',
    note: 'Supports styles lowfi, hifi, anemone (ane), and parrotfish (pf); text output supports all 13 Coral notations.',
    request: {
      tool: 'coral_render',
      arguments: {
        content: '@diagram architecture\nclient service as "Web App"\napi service as "Orders API"\nclient -> api as "POST /orders"',
        options: {
          format: 'ascii',
          profile: 'comment',
          commentStyle: 'slash',
        },
      },
    },
    response: {
      content: [
        {
          type: 'text',
          text: '// +---------+ POST /orders  +------------+\n// | Web App |-------------->| Orders API |\n// +---------+               +------------+',
        },
      ],
      structuredContent: {
        pages: [
          '// +---------+ POST /orders  +------------+\n// | Web App |-------------->| Orders API |\n// +---------+               +------------+',
        ],
        text: '// +---------+ POST /orders  +------------+\n// | Web App |-------------->| Orders API |\n// +---------+               +------------+',
        width: 43,
        height: 3,
        profile: 'comment',
        charset: 'ascii',
        pageCount: 1,
        continuationLinks: [],
        diagnostics: [],
      },
    },
  },

  coral_convert: {
    name: 'coral_convert',
    summary: 'Deterministic Top-5 Mermaid-to-Coral transpilation and verified GraphIR 4 export; refuses unsupported writers explicitly.',
    note: 'Refuses DOT/PlantUML -> Coral with mcp.coral028.writer.unavailable and unsupported Mermaid types with mermaid.diagram.unsupported (isError: true).',
    request: {
      tool: 'coral_convert',
      arguments: {
        from: 'dot',
        to: 'coral',
        strict: false,
        content: 'digraph G { api -> orders; }',
      },
    },
    response: {
      content: [
        {
          type: 'text',
          text: 'Could not convert to Coral: ✗ PARSE_ERROR mcp.coral028.writer.unavailable: Imported graphs cannot yet be printed as Coral 0.2.8 source without losing unsupported fields.',
        },
      ],
      structuredContent: {
        from: 'dot',
        to: 'coral',
        nodeCount: 2,
        edgeCount: 1,
        diagnostics: [
          {
            severity: 'error',
            code: 'mcp.coral028.writer.unavailable',
            message: 'Imported graphs cannot yet be printed as Coral 0.2.8 source without losing unsupported fields.',
          },
        ],
      },
      isError: true,
    },
  },

  coral_explain: {
    name: 'coral_explain',
    summary: 'Generates structured natural-language summaries of diagram nodes, connections, and spatial intent.',
    note: 'Supports level: brief, standard, or detailed (detailed currently follows the standard form) and optional node focus.',
    request: {
      tool: 'coral_explain',
      arguments: {
        level: 'standard',
        focus: 'api',
        content: '@diagram architecture\nclient service as "Web App" @ (24, 96) pinned\napi service as "Orders API" @ (220, 96) pinned\norders database as "Orders DB" @ (460, 16) pinned\nclient -> api as "POST /orders"\napi -> orders as "writes"',
      },
    },
    response: {
      content: [
        {
          type: 'text',
          text: '# Orders API Analysis\n\n## Role\nService component.\n\n## Incoming Connections\n- Web App (connects from; label "POST /orders"; second end at api: arrow)\n\n## Outgoing Connections\n- Orders DB (connects to; label "writes"; second end at orders: arrow)\n\n## Observations',
        },
      ],
    },
  },

  coral_generate: {
    name: 'coral_generate',
    summary: 'Heuristically extracts a basic Coral architecture scaffold from a plain-English description.',
    note: 'Uses deterministic keyword heuristics — not an LLM. Emits reparse-verified architecture source; unsupported node kinds return a named error.',
    request: {
      tool: 'coral_generate',
      arguments: {
        format: 'dsl',
        style: 'minimal',
        description: 'System with Web App, Orders API, Orders database',
      },
    },
    response: {
      content: [
        {
          type: 'text',
          text: 'Generated diagram with 3 nodes and 2 edges.\n\n@diagram architecture\nwebApp service as "Web App"\nordersApi service as "Orders API"\nordersDatabase database as "Orders database"\n\nedge0 = webApp -> ordersDatabase [data_flow]\nedge1 = ordersApi -> ordersDatabase [data_flow]',
        },
      ],
      structuredContent: {
        format: 'dsl',
        nodeCount: 3,
        edgeCount: 2,
        diagnostics: [],
      },
    },
  },
};
