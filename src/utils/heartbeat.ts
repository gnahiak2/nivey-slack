import type { App } from "@slack/bolt";

export default function startHeartbeat(app: App, isConnected: () => boolean, intervalMs = 60_000): void {
  const url = process.env.UPPIES_PUSH_URL?.trim();
  if (!url) {
    app.logger.info("UPPIES_PUSH_URL not set, heartbeat disabled");
    return;
  }
  if (!isHttpUrl(url)) {
    app.logger.error("UPPIES_PUSH_URL is invalid, heartbeat disabled");
    return;
  }
  const ping = async (): Promise<void> => {
    // Skip the request while Slack is unreachable, so the uptime monitor reports the bot as down.
    if (!isConnected()) return;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      await response.arrayBuffer();
      if (!response.ok) app.logger.warn(`heartbeat failed with status ${response.status}`);
    } catch (error) {
      // Never log the message: it can contain fragments of the URL, which is a credential.
      const name = error instanceof Error ? error.name : "unknown error";
      const cause = error instanceof Error && "cause" in error ? error.cause : undefined;
      const code = stringCode(error) ?? stringCode(cause);
      app.logger.warn(`heartbeat failed: ${name}${code ? ` (${code})` : ""}`);
    }
  };
  void ping();
  setInterval(() => void ping(), intervalMs).unref();
}

function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

function stringCode(value: unknown): string | undefined {
  if (typeof value !== "object" || value === null || !("code" in value)) return undefined;
  return typeof value.code === "string" ? value.code : undefined;
}
