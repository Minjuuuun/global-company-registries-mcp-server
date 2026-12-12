#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const APIFY_BASE = "https://api.apify.com/v2";

const ACTOR_TOOLS = [
  {
    "name": "search_uk_companies",
    "actor": "kdata-works~uk-companies-house-search-scraper",
    "description": "Search Companies House by SIC code, incorporation date, status, type, company name or registered office location.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "sicCodes": {
          "title": "SIC codes",
          "description": "5-digit SIC 2007 codes, e.g. 71111 (architecture), 41100 (property development), 62012 (software), 56101 (restaurants). Any of them matches.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "lastDays": {
          "title": "Incorporated in the last N days",
          "description": "Newly incorporated companies only. Ignored when 'Incorporated from' is set.",
          "type": "integer",
          "minimum": 1
        },
        "incorporatedFrom": {
          "title": "Incorporated from",
          "description": "YYYY-MM-DD",
          "type": "string"
        },
        "incorporatedTo": {
          "title": "Incorporated to",
          "description": "YYYY-MM-DD",
          "type": "string"
        },
        "statuses": {
          "title": "Company status",
          "description": "active, dissolved, open, closed, converted-closed, removed, receivership, liquidation, administration, insolvency-proceedings, voluntary-arrangement.",
          "type": "array",
          "default": [
            "active"
          ],
          "items": {
            "type": "string"
          }
        },
        "companyTypes": {
          "title": "Company types",
          "description": "Empty = all. e.g. ltd, plc, llp, limited-partnership, community-interest-company.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "companyNameIncludes": {
          "title": "Company name includes",
          "description": "e.g. architects",
          "type": "string"
        },
        "companyNameExcludes": {
          "title": "Company name excludes",
          "type": "string",
          "description": "Company name excludes"
        },
        "location": {
          "title": "Registered office location",
          "description": "Town, county or postcode, e.g. Manchester or EC2A.",
          "type": "string"
        },
        "maxItems": {
          "title": "Max companies",
          "description": "Stop after this many companies (you pay per company).",
          "type": "integer",
          "default": 1000,
          "minimum": 1,
          "maximum": 1000000
        }
      }
    }
  },
  {
    "name": "search_us_dissolved_companies",
    "actor": "kdata-works~us-dissolved-companies-llc-scraper",
    "description": "Search Colorado and Connecticut public registers for dissolved companies by date, entity type, name or city.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "states": {
          "title": "States",
          "description": "CO (Colorado) and/or CT (Connecticut). More states will be added when they publish open registers.",
          "type": "array",
          "default": [
            "CO",
            "CT"
          ],
          "items": {
            "type": "string"
          }
        },
        "lastDays": {
          "title": "Dissolved in the last N days",
          "description": "Ignored when 'Dissolved from' is set.",
          "type": "integer",
          "minimum": 1
        },
        "dissolvedFrom": {
          "title": "Dissolved from",
          "description": "YYYY-MM-DD",
          "type": "string"
        },
        "dissolvedTo": {
          "title": "Dissolved to",
          "description": "YYYY-MM-DD (default today)",
          "type": "string"
        },
        "entityTypes": {
          "title": "Entity types",
          "description": "Empty = all. llc, corporation, nonprofit, partnership, other.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "naicsCodes": {
          "title": "NAICS codes (Connecticut only)",
          "description": "2-6 digit prefixes, e.g. 5413 (architecture & engineering), 7225 (restaurants), 531 (real estate). Colorado publishes no NAICS, so CO is skipped when this is set.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "nameIncludes": {
          "title": "Name includes",
          "description": "e.g. construction",
          "type": "string"
        },
        "city": {
          "title": "City",
          "description": "Exact city name, e.g. Denver or Hartford.",
          "type": "string"
        },
        "maxItems": {
          "title": "Max companies",
          "description": "Stop after this many companies (you pay per company).",
          "type": "integer",
          "default": 1000,
          "minimum": 1,
          "maximum": 1000000
        }
      }
    }
  }
];
const TOOL_MAP = new Map(ACTOR_TOOLS.map((t) => [t.name, t]));
const PAUSED = new Set([
  "search_france_companies",
  "search_us_sec_form_d"
]);
const PUBLIC_LINKS = {
  "search_france_companies": {
    "name": "France company registry",
    "url": "https://annuaire-entreprises.data.gouv.fr/"
  },
  "search_us_sec_form_d": {
    "name": "US SEC Form D",
    "url": "https://minjuuuun.github.io/us-startup-funding-formd-directory/"
  }
};
const NOTICE = "French SIRENE and US SEC Form D searches are paused. Use only the searches in this catalog.";

const server = new Server(
  {
    name: "global-company-registries-mcp-server",
    version: "1.0.2",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "list_registry_tools",
        description:
          "Show this release’s available data tools and service status. " + NOTICE,
        inputSchema: { type: "object", properties: {} },
      },
      ...ACTOR_TOOLS.map(({ name, description, inputSchema }) => ({
        name,
        description,
        inputSchema,
      })),
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;

  if (name === "list_registry_tools") {
    const catalog = ACTOR_TOOLS.map((t) => ({
      tool: t.name,
      actor: t.actor.replace("~", "/"),
      storeUrl: `https://apify.com/${t.actor.replace("~", "/")}`,
      description: t.description,
    }));
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              provider: "kdata-works",
              storefront: "https://apify.com/kdata-works",
              status: "partial",
              notice: NOTICE,
              publicReferences: PUBLIC_LINKS,
              requiresEnv: "APIFY_TOKEN for data queries only",
              tools: catalog,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  if (PAUSED.has(name)) {
    return {
      isError: true,
      content: [{ type: "text", text: `This search is paused. Public reference for manual lookup (coverage may vary): ${PUBLIC_LINKS[name].url} . Refresh your tool list or call list_registry_tools.` }],
    };
  }

  const def = TOOL_MAP.get(name);
  if (!def) {
    return {
      isError: true,
      content: [{ type: "text", text: `Unknown tool: ${name}` }],
    };
  }

  const token = process.env.APIFY_TOKEN;
  if (!token) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text:
            `Missing APIFY_TOKEN environment variable.\n` +
            `1. Get an Apify API token at https://console.apify.com/settings/integrations\n` +
            `2. Set APIFY_TOKEN in your MCP client config.\n` +
            `Actor page: https://apify.com/${def.actor.replace("~", "/")}`,
        },
      ],
    };
  }

  const endpoint = `${APIFY_BASE}/acts/${def.actor}/run-sync-get-dataset-items?format=json&clean=true`;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(120000),
    });

    const text = await res.text();
    if (!res.ok) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Apify API error (${res.status}): ${text.slice(0, 1000)}`,
          },
        ],
      };
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }

    const summary = Array.isArray(parsed)
      ? { count: parsed.length, items: parsed.slice(0, 100) }
      : parsed;

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(summary, null, 2),
        },
      ],
    };
  } catch (err) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `Request failed for ${def.actor}: ${err instanceof Error ? err.message : String(err)}`,
        },
      ],
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Fatal MCP server error:", err);
  process.exit(1);
});
