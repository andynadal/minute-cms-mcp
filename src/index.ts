#!/usr/bin/env node
/**
 * MinuteCMS MCP Server
 *
 * This server connects MinuteCMS content (PRDs, blogs, definitions, etc.)
 * to AI models via the Model Context Protocol (MCP).
 *
 * Authentication
 * --------------
 * Set the MINUTE_API_KEY environment variable to your MinuteCMS API key.
 * The key is forwarded to the MinuteCMS REST API as an `x-api-key` header.
 *
 * Usage (stdio transport – default for most MCP hosts)
 * -----------------------------------------------------
 *   MINUTE_API_KEY=your_key npx @andynadal/minute-cms-server
 *
 * Debug logging
 * -------------
 * Set DEBUG=minute-cms-mcp (or any truthy value) to enable verbose logs on
 * stderr.  All log output goes to stderr so it never interferes with the MCP
 * JSON-RPC stream on stdout.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { logDebug, logError, logInfo, logWarn } from "./debug.js";
import {
  handleListDocuments,
  LIST_DOCUMENTS_DESCRIPTION,
  ListDocumentsInputSchema,
} from "./tools/list-documents.js";
import {
  handleShowDocument,
  SHOW_DOCUMENT_DESCRIPTION,
  ShowDocumentInputSchema,
} from "./tools/show-document.js";
import type { ServerConfig } from "./types.js";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

function resolveConfig(): ServerConfig {
  const apiKey = process.env["MINUTE_API_KEY"];

  if (!apiKey || apiKey.trim() === "") {
    logError(
      "MINUTE_API_KEY environment variable is not set. " +
        "Please provide your MinuteCMS API key via the MINUTE_API_KEY environment variable."
    );
    process.exit(1);
  }

  const apiBaseUrl =
    process.env["MINUTE_API_BASE_URL"] ?? "https://api.minutecms.com";

  logDebug("Server config resolved", {
    apiBaseUrl,
    apiKeyLength: apiKey.length,
  });

  return { apiKey: apiKey.trim(), apiBaseUrl };
}

// ---------------------------------------------------------------------------
// Server bootstrap
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  logInfo("MinuteCMS MCP server starting");

  const config = resolveConfig();

  const server = new McpServer({
    name: "minute-cms-mcp",
    version: "1.0.0",
  });

  logDebug("Registering MCP tools");

  // ── list_documents ──────────────────────────────────────────────────────────

  server.registerTool(
    "list_documents",
    {
      description: LIST_DOCUMENTS_DESCRIPTION,
      inputSchema: ListDocumentsInputSchema,
    },
    async (input) => {
      try {
        const text = await handleListDocuments(input, config);
        return { content: [{ type: "text", text }] };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : `Unexpected error: ${String(err)}`;
        logError("list_documents tool handler failed", err);
        return {
          content: [{ type: "text", text: `Error: ${message}` }],
          isError: true,
        };
      }
    }
  );

  // ── show_document ───────────────────────────────────────────────────────────

  server.registerTool(
    "show_document",
    {
      description: SHOW_DOCUMENT_DESCRIPTION,
      inputSchema: ShowDocumentInputSchema,
    },
    async (input) => {
      try {
        const text = await handleShowDocument(input, config);
        return { content: [{ type: "text", text }] };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : `Unexpected error: ${String(err)}`;
        logError("show_document tool handler failed", err);
        return {
          content: [{ type: "text", text: `Error: ${message}` }],
          isError: true,
        };
      }
    }
  );

  logDebug("All tools registered, connecting transport");

  // ── Start transport ─────────────────────────────────────────────────────────

  const transport = new StdioServerTransport();

  await server.connect(transport);

  logInfo("MinuteCMS MCP server connected and ready");

  // Keep the process alive until the transport closes
  process.on("SIGINT", () => {
    logWarn("Received SIGINT – shutting down");
    process.exit(0);
  });

  process.on("SIGTERM", () => {
    logWarn("Received SIGTERM – shutting down");
    process.exit(0);
  });
}

main().catch((err) => {
  logError("Fatal error during server startup", err);
  process.exit(1);
});
