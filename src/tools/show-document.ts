/**
 * MCP tool: show_document
 *
 * Returns the complete content of a single MinuteCMS document, prefixed by a
 * metadata header so the model has full context (author, type, dates, tags, …)
 * before reading the body.
 *
 * Requires the document's unique ID, which can be obtained by first calling
 * list_documents.
 */

import { z } from "zod";
import { fetchDocumentDetail } from "../api.js";
import { logDebug, logInfo } from "../debug.js";
import type { ServerConfig } from "../types.js";

// ---------------------------------------------------------------------------
// Input schema (Zod)
// ---------------------------------------------------------------------------

export const ShowDocumentInputSchema = z.object({
  id: z
    .string()
    .min(1)
    .describe(
      "The unique identifier of the document to retrieve. " +
        "Obtain this value by first calling list_documents and noting the " +
        '"id" field of the document you are interested in.'
    ),
});

export type ShowDocumentInput = z.infer<typeof ShowDocumentInputSchema>;

// ---------------------------------------------------------------------------
// Tool description (visible to the model)
// ---------------------------------------------------------------------------

export const SHOW_DOCUMENT_DESCRIPTION = `
Retrieve the full content of a specific MinuteCMS document by its unique ID.

The response includes:
  • A metadata header with id, title, type, author, tags, and timestamps
  • The complete document body (markdown or plain text)

Use list_documents first to discover available documents and their IDs, then
call this tool to read the full content of any document you want to use as
context (e.g. for answering questions, writing code, generating reports, etc.).

If the document does not exist or you do not have permission to view it, an
error will be returned.
`.trim();

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

export async function handleShowDocument(
  input: ShowDocumentInput,
  config: ServerConfig
): Promise<string> {
  logInfo("Tool invoked: show_document", { id: input.id });

  const doc = await fetchDocumentDetail(config, input.id);

  logDebug("show_document API response", {
    id: doc.id,
    title: doc.title,
    type: doc.type,
    contentLength: doc.content?.length ?? 0,
  });

  // ---------------------------------------------------------------------------
  // Build a rich header so the model has full metadata context
  // ---------------------------------------------------------------------------

  const lines: string[] = [];

  lines.push("═".repeat(60));
  lines.push("DOCUMENT METADATA");
  lines.push("═".repeat(60));
  lines.push(`ID:          ${doc.id}`);
  lines.push(`Title:       ${doc.title}`);
  lines.push(`Type:        ${doc.type}`);
  if (doc.author) {
    lines.push(`Author:      ${doc.author}`);
  }
  lines.push(`Created:     ${doc.createdAt}`);
  lines.push(`Updated:     ${doc.updatedAt}`);
  if (doc.tags && doc.tags.length > 0) {
    lines.push(`Tags:        ${doc.tags.join(", ")}`);
  }
  if (doc.url) {
    lines.push(`URL:         ${doc.url}`);
  }
  lines.push(`Overview:    ${doc.overview}`);
  lines.push("═".repeat(60));
  lines.push("DOCUMENT CONTENT");
  lines.push("═".repeat(60));
  lines.push(doc.content);

  const result = lines.join("\n");
  logDebug("show_document formatted result", { length: result.length });
  return result;
}
