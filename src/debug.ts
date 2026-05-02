/**
 * Lightweight debug / structured logger for the MinuteCMS MCP server.
 *
 * All output is written to **stderr** so it never pollutes the MCP
 * JSON-RPC stream that travels over stdout.
 *
 * Enable verbose output by setting the DEBUG environment variable:
 *   DEBUG=minute-cms-mcp  (or any truthy value)
 */

const DEBUG_ENABLED =
  process.env["DEBUG"] !== undefined &&
  process.env["DEBUG"] !== "" &&
  process.env["DEBUG"] !== "0" &&
  process.env["DEBUG"] !== "false";

const PREFIX = "[minute-cms-mcp]";

function timestamp(): string {
  return new Date().toISOString();
}

/** Log an informational message (always shown). */
export function logInfo(message: string, meta?: Record<string, unknown>): void {
  const line = meta
    ? `${PREFIX} INFO  ${timestamp()} ${message} ${JSON.stringify(meta)}`
    : `${PREFIX} INFO  ${timestamp()} ${message}`;
  process.stderr.write(line + "\n");
}

/** Log a warning message (always shown). */
export function logWarn(message: string, meta?: Record<string, unknown>): void {
  const line = meta
    ? `${PREFIX} WARN  ${timestamp()} ${message} ${JSON.stringify(meta)}`
    : `${PREFIX} WARN  ${timestamp()} ${message}`;
  process.stderr.write(line + "\n");
}

/** Log an error message (always shown). */
export function logError(
  message: string,
  error?: unknown,
  meta?: Record<string, unknown>
): void {
  const errStr =
    error instanceof Error
      ? ` | error="${error.message}" stack="${error.stack ?? ""}"`
      : error !== undefined
        ? ` | error=${JSON.stringify(error)}`
        : "";
  const metaStr = meta ? ` | ${JSON.stringify(meta)}` : "";
  process.stderr.write(
    `${PREFIX} ERROR ${timestamp()} ${message}${errStr}${metaStr}\n`
  );
}

/**
 * Log a debug message – only emitted when DEBUG env var is set.
 * Use this for high-verbosity tracing (request/response bodies, timing, etc.).
 */
export function logDebug(
  message: string,
  meta?: Record<string, unknown>
): void {
  if (!DEBUG_ENABLED) return;
  const line = meta
    ? `${PREFIX} DEBUG ${timestamp()} ${message} ${JSON.stringify(meta)}`
    : `${PREFIX} DEBUG ${timestamp()} ${message}`;
  process.stderr.write(line + "\n");
}
