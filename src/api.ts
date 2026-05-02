/**
 * Thin HTTP client for the MinuteCMS REST API.
 *
 * All requests carry the caller's API key in the `x-api-key` header as
 * required by the MinuteCMS authentication scheme.
 */

import { logDebug, logError } from "./debug.js";
import type {
  DocumentDetail,
  ListDocumentsResponse,
  ServerConfig,
} from "./types.js";

// ---------------------------------------------------------------------------
// Query-parameter shape for list_documents
// ---------------------------------------------------------------------------

export interface ListDocumentsParams {
  /** Filter by ISO 8601 date – only documents created on or after this date. */
  from?: string;
  /** Filter by ISO 8601 date – only documents created on or before this date. */
  to?: string;
  /** Filter by document type (e.g. "blog", "prd", "definition"). */
  type?: string;
  /** Free-text keyword search across title, overview, tags, and content. */
  keywords?: string;
  /** Page number for paginated results (1-based). */
  page?: number;
  /** Number of results per page (max 100). */
  perPage?: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Build query-string from a params object, omitting undefined / null values.
 */
function buildQueryString(params: Record<string, unknown>): string {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null && v !== ""
  );
  if (entries.length === 0) return "";
  const qs = entries
    .map(
      ([k, v]) =>
        `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`
    )
    .join("&");
  return `?${qs}`;
}

/**
 * Execute a fetch call with timeout and consistent error handling.
 * Throws an `Error` with a descriptive message on any non-2xx response or
 * network failure.
 */
async function apiFetch<T>(
  url: string,
  apiKey: string,
  timeoutMs = 15_000
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  logDebug("API request", { url });

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "x-api-key": apiKey,
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": "minute-cms-mcp/1.0.0",
      },
      signal: controller.signal,
    });

    clearTimeout(timer);

    logDebug("API response", {
      url,
      status: response.status,
      ok: response.ok,
    });

    if (!response.ok) {
      let detail = "";
      try {
        const body = await response.text();
        detail = body ? ` – ${body}` : "";
      } catch {
        // ignore body-read errors
      }

      if (response.status === 401 || response.status === 403) {
        throw new Error(
          `MinuteCMS API authentication failed (HTTP ${response.status}). ` +
            `Check that your MINUTE_API_KEY is correct and has not expired.${detail}`
        );
      }

      if (response.status === 404) {
        throw new Error(
          `MinuteCMS API returned 404 – resource not found.${detail}`
        );
      }

      if (response.status >= 500) {
        throw new Error(
          `MinuteCMS API server error (HTTP ${response.status}). ` +
            `Please try again later.${detail}`
        );
      }

      throw new Error(
        `MinuteCMS API request failed with HTTP ${response.status}.${detail}`
      );
    }

    const json = (await response.json()) as T;
    return json;
  } catch (err) {
    clearTimeout(timer);

    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(
        `MinuteCMS API request timed out after ${timeoutMs / 1000}s. ` +
          `Check your network connection and try again.`
      );
    }

    // Re-throw errors we already formatted above
    if (err instanceof Error) {
      logError("API request failed", err, { url });
      throw err;
    }

    throw new Error(`Unexpected error calling MinuteCMS API: ${String(err)}`);
  }
}

// ---------------------------------------------------------------------------
// Public API client functions
// ---------------------------------------------------------------------------

/**
 * Fetch an overview list of documents from the MinuteCMS API.
 *
 * Endpoint: GET https://api.minutecms.com/mcp/documents
 */
export async function fetchDocumentList(
  config: ServerConfig,
  params: ListDocumentsParams
): Promise<ListDocumentsResponse> {
  const qs = buildQueryString(params as Record<string, unknown>);
  const url = `${config.apiBaseUrl}/mcp/documents${qs}`;
  return apiFetch<ListDocumentsResponse>(url, config.apiKey);
}

/**
 * Fetch the full detail of a single document from the MinuteCMS API.
 *
 * Endpoint: GET https://api.minutecms.com/mcp/document/:id
 */
export async function fetchDocumentDetail(
  config: ServerConfig,
  id: string
): Promise<DocumentDetail> {
  const url = `${config.apiBaseUrl}/mcp/document/${encodeURIComponent(id)}`;
  return apiFetch<DocumentDetail>(url, config.apiKey);
}
