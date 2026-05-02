/**
 * Shared TypeScript types for the MinuteCMS MCP server.
 */

// ---------------------------------------------------------------------------
// API response shapes
// ---------------------------------------------------------------------------

/** A single document overview returned by the list endpoint. */
export interface DocumentOverview {
  /** Unique identifier for the document. */
  id: string;
  /** Human-readable title of the document. */
  title: string;
  /** Short description / overview of the document's content. */
  overview: string;
  /** Document type (e.g. "blog", "prd", "definition", "changelog", …). */
  type: string;
  /** ISO 8601 date string when the document was created. */
  createdAt: string;
  /** ISO 8601 date string when the document was last updated. */
  updatedAt: string;
  /** Optional tags / keywords associated with the document. */
  tags?: string[];
}

/** The full document returned by the show endpoint. */
export interface DocumentDetail {
  /** Unique identifier for the document. */
  id: string;
  /** Human-readable title. */
  title: string;
  /** Short description / overview. */
  overview: string;
  /** Document type. */
  type: string;
  /** Author name or identifier. */
  author?: string;
  /** ISO 8601 creation date. */
  createdAt: string;
  /** ISO 8601 last-updated date. */
  updatedAt: string;
  /** Optional tags / keywords. */
  tags?: string[];
  /** The full text / markdown content of the document. */
  content: string;
  /** Optional URL to the original document in the MinuteCMS web UI. */
  url?: string;
}

/** Envelope that the list endpoint wraps its results in. */
export interface ListDocumentsResponse {
  documents: DocumentOverview[];
  total: number;
  page?: number;
  perPage?: number;
}

// ---------------------------------------------------------------------------
// Internal config
// ---------------------------------------------------------------------------

/** Runtime configuration resolved from environment variables. */
export interface ServerConfig {
  /** MinuteCMS API key taken from MINUTE_API_KEY env var. */
  apiKey: string;
  /** Base URL for the MinuteCMS API (default: https://api.minutecms.com). */
  apiBaseUrl: string;
}
