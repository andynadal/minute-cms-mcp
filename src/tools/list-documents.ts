/**
 * MCP tool: list_documents
 *
 * Returns an overview list of documents available to the authenticated user
 * through their MinuteCMS account.  Results can be narrowed with optional
 * filters (date range, document type, keyword search).
 *
 * ⚠️  The overviews returned here are **summaries only**.  To read the full
 * content of a document the model must call `show_document` with the document
 * ID obtained here.
 */

import { z } from "zod";
import { fetchDocumentList } from "../api.js";
import { logDebug, logInfo } from "../debug.js";
import type { ServerConfig } from "../types.js";

// ---------------------------------------------------------------------------
// Input schema (Zod)
// ---------------------------------------------------------------------------

export const ListDocumentsInputSchema = z.object({
  from: z
    .string()
    .optional()
    .describe(
      "ISO 8601 date (YYYY-MM-DD or full datetime). " +
        "When provided, only documents created on or after this date are returned."
    ),

  to: z
    .string()
    .optional()
    .describe(
      "ISO 8601 date (YYYY-MM-DD or full datetime). " +
        "When provided, only documents created on or before this date are returned."
    ),

  type: z
    .string()
    .optional()
    .describe(
      "Filter results by document type. " +
        'Common values: "blog", "prd", "definition", "changelog", "guide". ' +
        "Consult your MinuteCMS workspace for the full list of types in use."
    ),

  keywords: z
    .string()
    .optional()
    .describe(
      "Free-text keyword search. Matches against document titles, " +
        "overviews, tags, and content snippets. " +
        "Use this to find documents about a specific topic."
    ),

  page: z
    .number()
    .int()
    .min(1)
    .optional()
    .default(1)
    .describe("Page number for paginated results (1-based, default: 1)."),

  perPage: z
    .number()
    .int()
    .min(1)
    .max(100)
    .optional()
    .default(20)
    .describe(
      "Number of results to return per page (default: 20, max: 100). " +
        "Increase this value to retrieve more documents in a single call."
    ),
});

export type ListDocumentsInput = z.infer<typeof ListDocumentsInputSchema>;

// ---------------------------------------------------------------------------
// Tool description (visible to the model)
// ---------------------------------------------------------------------------

export const LIST_DOCUMENTS_DESCRIPTION = `
List the documents available in the MinuteCMS workspace that belongs to the authenticated user.

For each document this tool returns:
  • id       – unique identifier (use this with show_document to get the full content)
  • title    – human-readable document title
  • type     – document category (e.g. blog, prd, definition, changelog, guide)
  • overview – a short summary of what the document covers
  • tags     – keywords / labels associated with the document
  • createdAt / updatedAt – timestamps (ISO 8601)

⚠️  IMPORTANT – these are overviews only.  The full document content is NOT
included in the response.  If you need the complete text of a document (e.g.
to answer a detailed question, write code, or generate a report), call
show_document with the document's id.

Use this tool first to discover what content is available, then use
show_document to retrieve the full text of the relevant documents.

Optional filters:
  • from / to   – limit results to a date range
  • type        – restrict to a single document category
  • keywords    – keyword search (title, overview, tags, content snippets)
  • page / perPage – pagination controls
`.trim();

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

export async function handleListDocuments(
  input: ListDocumentsInput,
  config: ServerConfig
): Promise<string> {
  logInfo("Tool invoked: list_documents", {
    from: input.from,
    to: input.to,
    type: input.type,
    keywords: input.keywords,
    page: input.page,
    perPage: input.perPage,
  });

  const response = await fetchDocumentList(config, {
    from: input.from,
    to: input.to,
    type: input.type,
    keywords: input.keywords,
    page: input.page,
    perPage: input.perPage,
  });

  logDebug("list_documents API response", {
    total: response.total,
    returned: response.documents.length,
  });

  if (response.documents.length === 0) {
    return (
      "No documents found matching the specified criteria.\n\n" +
      "Try broadening your search by removing filters, changing the keywords, " +
      "or adjusting the date range."
    );
  }

  // ---------------------------------------------------------------------------
  // Format the result as a readable text block for the model
  // ---------------------------------------------------------------------------

  const lines: string[] = [];

  lines.push(
    `Found ${response.total} document(s) in total. ` +
      `Showing ${response.documents.length} result(s) ` +
      `(page ${input.page ?? 1}).`
  );
  lines.push(
    "\n⚠️  These are document overviews only.  " +
      "Call show_document with a document id to retrieve the full content.\n"
  );

  for (const doc of response.documents) {
    lines.push("─".repeat(60));
    lines.push(`ID:         ${doc.id}`);
    lines.push(`Title:      ${doc.title}`);
    lines.push(`Type:       ${doc.type}`);
    lines.push(`Created:    ${doc.createdAt}`);
    lines.push(`Updated:    ${doc.updatedAt}`);
    if (doc.tags && doc.tags.length > 0) {
      lines.push(`Tags:       ${doc.tags.join(", ")}`);
    }
    lines.push(`Overview:   ${doc.overview}`);
  }

  lines.push("─".repeat(60));

  if (response.total > (input.page ?? 1) * (input.perPage ?? 20)) {
    lines.push(
      `\nThere are more results. Call list_documents again with page=${(input.page ?? 1) + 1} to see the next page.`
    );
  }

  const result = lines.join("\n");
  logDebug("list_documents formatted result", { length: result.length });
  return result;
}
