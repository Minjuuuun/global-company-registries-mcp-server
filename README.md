# global-company-registries-mcp-server

An open-source **Model Context Protocol (MCP)** server with **4 data tools** powered by [kdata-works on Apify](https://apify.com/kdata-works).

MCP server for UK Companies House and French SIRENE records, SEC Form D filings, and dissolved US companies via Apify.

The Apify free plan includes **$5/month in platform credits**. Actor pricing varies by run. [Apify pricing](https://apify.com/pricing)

## Included MCP Tools

| MCP Tool | Apify Actor | What It Does |
|---|---|---|
| `search_uk_companies` | `kdata-works/uk-companies-house-search-scraper` | Search Companies House by SIC code, incorporation date, status, type, company name or registered office location. |
| `search_france_companies` | `kdata-works/france-companies-sirene-scraper` | Search French SIRENE companies by NAF code, location, company size, legal form or status. |
| `search_us_sec_form_d` | `kdata-works/sec-form-d-funding-leads-scraper` | Search US SEC Form D private fundraising filings by date, industry, offering amount or issuer business state. |
| `search_us_dissolved_companies` | `kdata-works/us-dissolved-companies-llc-scraper` | Search Colorado and Connecticut public registers for dissolved companies by date, entity type, name or city. |
| `list_registry_tools` | — | Lists tools, Actor store URLs and setup instructions without an API token. |

The Actor's `maxItems` sets the run's result limit. The MCP response includes the returned record count and up to the first 100 records.

For a quick trial, pass the following arguments to `search_uk_companies`.

```json
{
  "sicCodes": [
    "71111"
  ],
  "lastDays": 30,
  "maxItems": 5
}
```

## Quick Start

### 1. Get a free Apify API token
Sign up or log in at [Apify Console → Integrations](https://console.apify.com/settings/integrations) (**$5/month free credit included**).

### 2. Add to Claude Desktop / Cursor / Claude Code

Use a local copy by setting the server command to `node` and its first argument to the absolute path to `index.js`. Run `npm install` in that copy first and set `APIFY_TOKEN` in the client configuration.

Once the GitHub repository is published, you can use this configuration.

```json
{
  "mcpServers": {
    "global-company-registries": {
      "command": "npx",
      "args": ["-y", "github:Minjuuuun/global-company-registries-mcp-server"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

After publication, you can also clone the repository and run it locally.

```bash
git clone https://github.com/Minjuuuun/global-company-registries-mcp-server.git
cd global-company-registries-mcp-server
npm install
APIFY_TOKEN=your_token npm start
```

### Alternative using Apify's remote MCP

```json
{
  "mcpServers": {
    "global-company-registries-remote": {
      "url": "https://mcp.apify.com?actors=kdata-works/uk-companies-house-search-scraper,kdata-works/france-companies-sirene-scraper,kdata-works/sec-form-d-funding-leads-scraper,kdata-works/us-dissolved-companies-llc-scraper",
      "headers": {
        "Authorization": "Bearer ${APIFY_TOKEN}"
      }
    }
  }
}
```

## Glama MCP Server Listing

The badge links to the server's Glama listing when it becomes available. Use [MCP Inspector](https://glama.ai/mcp/inspector) to inspect the exposed tools.

<a href="https://glama.ai/mcp/servers/@Minjuuuun/global-company-registries-mcp-server">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/@Minjuuuun/global-company-registries-mcp-server/badge" alt="global-company-registries-mcp-server MCP server" />
</a>

## Related Free & Pro Developer Resources
- Free MIT Claude Code Guard Hooks & Skills: [Minjuuuun/claude-code-starter-kit](https://github.com/Minjuuuun/claude-code-starter-kit)
- Free Zip Download ($0+): [Claude Code Starter Sampler on Gumroad](https://kdataworks.gumroad.com/l/ijjug)
- More downloads on [Gumroad](https://kdataworks.gumroad.com)
- Full Apify Storefront: [apify.com/kdata-works](https://apify.com/kdata-works)

## Smoke test

Run `npm install` and `node test_smoke.js`. The test starts a local MCP process over stdio and checks initialization, tool schemas, the catalog, and request forwarding with a simulated Apify response. It uses no Apify credentials or credits.

## License
MIT
