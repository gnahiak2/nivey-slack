import type { App } from "@slack/bolt";

export default function startHeartbeat(app: App, intervalMs = 60_000): void {
  const url = process.env.UPPIES_PUSH_URL;
  if (!url) {
    app.logger.info("UPPIES_PUSH_URL not set, heartbeat disabled");
    return;
  }
  setInterval(() => {
    void (async () => {
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
        await response.arrayBuffer();
        if (!response.ok) app.logger.warn(`heartbeat failed with status ${response.status}`);
      } catch (e) {
        const message = e instanceof Error ? e.message.replaceAll(url, "[redacted]") : "unknown error";
        app.logger.warn(`heartbeat failed: ${message}`);
      }
    })();
  }, intervalMs).unref();
}
