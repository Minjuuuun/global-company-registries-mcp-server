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
    "name": "search_france_companies",
    "actor": "kdata-works~france-companies-sirene-scraper",
    "description": "Search French SIRENE companies by NAF code, location, company size, legal form or status.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "nafCodes": {
          "title": "NAF codes (rev. 2)",
          "description": "Activity codes, e.g. 71.11Z (architecture), 41.10A (residential construction), 62.01Z (software). Any of them matches.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "departments": {
          "title": "Departments",
          "description": "Two- or three-digit codes, e.g. 75 (Paris), 69 (Rhone), 2A (Corse-du-Sud), 971 (Guadeloupe).",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "regions": {
          "title": "Regions",
          "description": "2-digit INSEE codes, e.g. 11 (Ile-de-France), 84 (Auvergne-Rhone-Alpes), 93 (Provence-Alpes-Cote d'Azur).",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "postalCodes": {
          "title": "Postal codes",
          "description": "5-digit codes, e.g. 75008.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "keywords": {
          "title": "Name or address text",
          "description": "Free text searched in company names and addresses, e.g. architecte.",
          "type": "string"
        },
        "employeeBands": {
          "title": "Employee bands",
          "description": "INSEE band codes. 00 = 0 employee at year end, 01 = 1-2, 02 = 3-5, 03 = 6-9, 11 = 10-19, 12 = 20-49, 21 = 50-99, 22 = 100-199, 31 = 200-249, 32 = 250-499, 41 = 500-999, 42 = 1000-1999, 51 = 2000-4999, 52 = 5000-9999, 53 = 10000+, NN = non-employer.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "legalForms": {
          "title": "Legal form codes",
          "description": "INSEE category codes, e.g. 5710 (SAS), 5499 (SARL), 5720 (SASU), 5202 (SNC), 9220 (association).",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "categories": {
          "title": "Company category",
          "description": "PME (small or medium), ETI (intermediate), GE (large).",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "companyStatus": {
          "title": "Company status",
          "description": "active (default), closed, or all.",
          "type": "string",
          "default": "active",
          "enum": [
            "active",
            "closed",
            "all"
          ]
        },
        "includeSoleProprietors": {
          "title": "Include sole proprietors",
          "description": "Off by default. Sole proprietors (entrepreneurs individuels) are people, so their names are personal data.",
          "type": "boolean",
          "default": false
        },
        "includeProspectingOptOuts": {
          "title": "Include companies that opted out of prospecting",
          "description": "Off by default. The record is always flagged optedOutOfProspecting, so filter it in your own tool if you use it.",
          "type": "boolean",
          "default": false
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
    "name": "search_us_sec_form_d",
    "actor": "kdata-works~sec-form-d-funding-leads-scraper",
    "description": "Search US SEC Form D private fundraising filings by date, industry, offering amount or issuer business state.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "lastDays": {
          "title": "Filed in the last N days",
          "description": "Form D filings from the last N days up to today. Ignored when 'Filed from' is set. Default 7.",
          "type": "integer",
          "minimum": 1
        },
        "dateFrom": {
          "title": "Filed from",
          "description": "YYYY-MM-DD",
          "type": "string"
        },
        "dateTo": {
          "title": "Filed to",
          "description": "YYYY-MM-DD, default today",
          "type": "string"
        },
        "industryGroups": {
          "title": "Industry group contains",
          "description": "Matched against the industry group written in the filing (case-insensitive, any of them). Empty = all industries. e.g. Commercial, Residential, Construction, Technology.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "excludeFunds": {
          "title": "Exclude pooled investment funds",
          "description": "Hedge funds, VC funds, private equity funds and other pooled investment vehicles. On by default: they are not operating startups.",
          "type": "boolean",
          "default": true
        },
        "includeAmendments": {
          "title": "Include amendments (Form D/A)",
          "description": "Off by default: amendments repeat an earlier filing. On = also return D/A filings, marked isAmendment.",
          "type": "boolean",
          "default": false
        },
        "minOffering": {
          "title": "Minimum total offering amount (USD)",
          "description": "Filings with an indefinite offering amount are excluded when this is set.",
          "type": "integer",
          "minimum": 0
        },
        "maxOffering": {
          "title": "Maximum total offering amount (USD)",
          "type": "integer",
          "minimum": 0,
          "description": "Maximum total offering amount (USD)"
        },
        "states": {
          "title": "Issuer business state",
          "description": "Two-letter codes, e.g. CA, NY, MA. Empty = all states.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "contactEmail": {
          "title": "Contact e-mail (optional)",
          "description": "Added to the User-Agent header as SEC's fair-access policy asks. Leave empty to send none.",
          "type": "string"
        },
        "maxItems": {
          "title": "Max filings",
          "description": "Stop after this many filings (you pay per filing).",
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

const server = new Server(
  {
    name: "global-company-registries-mcp-server",
    version: "1.0.0",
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
          "List the Apify Actors exposed by this server, their store links, and setup instructions.",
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
              freeTier: "Apify's free plan includes $5/month in platform credits.",
              requiresEnv: "APIFY_TOKEN (get one free at https://console.apify.com/settings/integrations)",
              tools: catalog,
            },
            null,
            2
          ),
        },
      ],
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
            `1. Get a free API token ($5/mo free credit) at https://console.apify.com/settings/integrations\n` +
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
