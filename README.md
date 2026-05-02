# MinuteCMS MCP Server

[![npm version](https://img.shields.io/npm/v/@andynadal/minute-cms-server)](https://www.npmjs.com/package/@andynadal/minute-cms-server)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

An [MCP (Model Context Protocol)](https://modelcontextprotocol.io) server that connects your [MinuteCMS](https://minutecms.com) content — PRDs, blog posts, definitions, changelogs, guides, and more — directly to your AI models and coding assistants.

## Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Tools](#tools)
  - [list_documents](#list_documents)
  - [show_document](#show_document)
- [Authentication](#authentication)
- [Integration Guides](#integration-guides)
  - [GitHub Copilot (VS Code)](#github-copilot-vs-code)
  - [GitHub Copilot Agent Mode](#github-copilot-agent-mode)
  - [Claude Desktop](#claude-desktop)
  - [Claude Code (CLI)](#claude-code-cli)
  - [Cursor](#cursor)
  - [Windsurf](#windsurf)
  - [OpenAI Codex CLI](#openai-codex-cli)
  - [Custom / Other MCP Hosts](#custom--other-mcp-hosts)
- [Environment Variables](#environment-variables)
- [Debug Logging](#debug-logging)
- [Local Development](#local-development)
- [Publishing to npm](#publishing-to-npm)

---

## Overview

The MinuteCMS MCP server exposes two tools to any MCP-compatible AI host:

| Tool | Purpose |
|---|---|
| `list_documents` | Discover available documents (returns summaries + IDs) |
| `show_document` | Retrieve the full content of a document by ID |

The server authenticates every request to the MinuteCMS API using your **API key**, so models only ever see documents your account has access to.

---

## Prerequisites

- **Node.js ≥ 18** (LTS recommended)
- A **MinuteCMS API key** – obtain one from your [MinuteCMS dashboard](https://app.minutecms.com/settings/api-keys)

---

## Tools

### `list_documents`

Returns a list of document overviews available in your MinuteCMS workspace.

Each result contains:

| Field | Description |
|---|---|
| `id` | Unique document identifier (pass to `show_document`) |
| `title` | Document title |
| `type` | Category — e.g. `blog`, `prd`, `definition`, `changelog`, `guide` |
| `overview` | Short summary of the document's content |
| `tags` | Keywords / labels |
| `createdAt` | ISO 8601 creation timestamp |
| `updatedAt` | ISO 8601 last-updated timestamp |

> ⚠️ **Overviews only** — The full document body is not included.  
> Call `show_document` with the document's `id` to retrieve the complete content.

#### Parameters

| Parameter | Type | Required | Description |
|---|---|---|---|
| `from` | string | No | ISO 8601 date — only return documents created on or after this date |
| `to` | string | No | ISO 8601 date — only return documents created on or before this date |
| `type` | string | No | Filter by document type (e.g. `"blog"`, `"prd"`) |
| `keywords` | string | No | Free-text keyword search across titles, overviews, tags, and content snippets |
| `page` | number | No | Page number for pagination (default: `1`) |
| `perPage` | number | No | Results per page — max `100` (default: `20`) |

---

### `show_document`

Returns the complete content of a single document, prefixed by a rich metadata header.

#### Parameters

| Parameter | Type | Required | Description |
|---|---|---|---|
| `id` | string | **Yes** | The document ID obtained from `list_documents` |

#### Response format

```
════════════════════════════════════════════════════════════
DOCUMENT METADATA
════════════════════════════════════════════════════════════
ID:          abc123
Title:       My Product Requirements Document
Type:        prd
Author:      Jane Smith
Created:     2024-01-15T10:00:00Z
Updated:     2024-03-20T14:30:00Z
Tags:        product, roadmap, Q1-2024
URL:         https://app.minutecms.com/docs/abc123
Overview:    Defines the requirements for the new dashboard feature.
════════════════════════════════════════════════════════════
DOCUMENT CONTENT
════════════════════════════════════════════════════════════
# My Product Requirements Document

...full markdown content...
```

---

## Authentication

The server reads your API key from the `MINUTE_API_KEY` environment variable and forwards it as an `x-api-key` header on every request to `https://api.minutecms.com`.

```bash
export MINUTE_API_KEY="your-minutecms-api-key"
```

You can obtain an API key from your [MinuteCMS dashboard → Settings → API Keys](https://app.minutecms.com/settings/api-keys).

---

## Integration Guides

### GitHub Copilot (VS Code)

Add the following to your VS Code user settings (`settings.json`) or workspace settings (`.vscode/mcp.json`):

```json
{
  "mcp": {
    "servers": {
      "minute-cms-mcp": {
        "type": "stdio",
        "command": "npx",
        "args": ["-y", "@andynadal/minute-cms-server"],
        "env": {
          "MINUTE_API_KEY": "your-minutecms-api-key"
        }
      }
    }
  }
}
```

Then open the GitHub Copilot Chat panel, switch to **Agent** mode, and the `list_documents` and `show_document` tools will be available.

---

### GitHub Copilot Agent Mode

For the GitHub Copilot coding agent (`.github/copilot-instructions.md` or repository-level agent config), add an MCP server entry to your agent configuration:

```json
{
  "mcpServers": {
    "minute-cms-mcp": {
      "type": "local",
      "command": "npx",
      "args": ["-y", "@andynadal/minute-cms-server"],
      "tools": ["list_documents", "show_document"],
      "env": {
        "MINUTE_API_KEY": "COPILOT_MCP_API_KEY"
      }
    }
  }
}
```

Replace `COPILOT_MCP_API_KEY` with your actual API key, or store it as an environment secret and reference it here.

---

### Claude Desktop

Edit `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "minute-cms-mcp": {
      "command": "npx",
      "args": ["-y", "@andynadal/minute-cms-server"],
      "env": {
        "MINUTE_API_KEY": "your-minutecms-api-key"
      }
    }
  }
}
```

Restart Claude Desktop for the changes to take effect.

---

### Claude Code (CLI)

```bash
claude mcp add minute-cms-mcp \
  --command "npx" \
  --args "-y,@andynadal/minute-cms-server" \
  --env "MINUTE_API_KEY=your-minutecms-api-key"
```

Or add it to your `~/.claude/claude_code_config.json` manually:

```json
{
  "mcpServers": {
    "minute-cms-mcp": {
      "command": "npx",
      "args": ["-y", "@andynadal/minute-cms-server"],
      "env": {
        "MINUTE_API_KEY": "your-minutecms-api-key"
      }
    }
  }
}
```

---

### Cursor

Open **Cursor Settings → MCP** and add a new server, or edit `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "minute-cms-mcp": {
      "command": "npx",
      "args": ["-y", "@andynadal/minute-cms-server"],
      "env": {
        "MINUTE_API_KEY": "your-minutecms-api-key"
      }
    }
  }
}
```

---

### Windsurf

Edit `~/.codeium/windsurf/mcp_config.json`:

```json
{
  "mcpServers": {
    "minute-cms-mcp": {
      "command": "npx",
      "args": ["-y", "@andynadal/minute-cms-server"],
      "env": {
        "MINUTE_API_KEY": "your-minutecms-api-key"
      }
    }
  }
}
```

---

### OpenAI Codex CLI

Add to your `~/.codex/config.json` or the project-level `.codex/config.json`:

```json
{
  "mcpServers": {
    "minute-cms-mcp": {
      "command": "npx",
      "args": ["-y", "@andynadal/minute-cms-server"],
      "env": {
        "MINUTE_API_KEY": "your-minutecms-api-key"
      }
    }
  }
}
```

---

### Custom / Other MCP Hosts

Any MCP-compatible host that supports the **stdio transport** can use this server.  The general pattern is:

```json
{
  "command": "npx",
  "args": ["-y", "@andynadal/minute-cms-server"],
  "env": {
    "MINUTE_API_KEY": "your-minutecms-api-key"
  }
}
```

Consult your host's documentation for the exact configuration file location and key names.

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `MINUTE_API_KEY` | **Yes** | — | Your MinuteCMS API key |
| `MINUTE_API_BASE_URL` | No | `https://api.minutecms.com` | Override the MinuteCMS API base URL (useful for on-premise or staging) |
| `DEBUG` | No | — | Set to any truthy value (e.g. `minute-cms-mcp`) to enable verbose debug logging on stderr |

---

## Debug Logging

All log output is written to **stderr** and never interferes with the MCP JSON-RPC stream (stdout).

To enable verbose debug logs, set the `DEBUG` environment variable:

```bash
DEBUG=minute-cms-mcp MINUTE_API_KEY=your-key npx @andynadal/minute-cms-server
```

Log levels:

| Level | When shown |
|---|---|
| `INFO` | Always — server lifecycle events, tool invocations |
| `WARN` | Always — non-fatal issues |
| `ERROR` | Always — failures and exceptions |
| `DEBUG` | Only when `DEBUG` env var is set |

---

## Local Development

```bash
# Clone the repository
git clone https://github.com/andynadal/minute-cms-mcp.git
cd minute-cms-mcp

# Install dependencies
npm install

# Build TypeScript
npm run build

# Run the server locally
MINUTE_API_KEY=your-key node dist/index.js

# Watch mode (rebuilds on change)
npm run dev
```

To test with an MCP host locally, point its config to the absolute path of the built file:

```json
{
  "command": "node",
  "args": ["/absolute/path/to/minute-cms-mcp/dist/index.js"],
  "env": {
    "MINUTE_API_KEY": "your-minutecms-api-key"
  }
}
```

---

## Publishing to npm

```bash
# Ensure you are logged in to npm
npm login

# Build and publish
npm publish --access public
```

The `prepublishOnly` script automatically runs `npm run build` before publishing, ensuring the `dist/` directory is always up to date.

---

## License

[MIT](LICENSE)
