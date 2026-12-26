import { Page, Request, Response } from "@playwright/test";

export interface CapturedApiStat {
  url: string;
  method: string;
  statusCode: number;
  responseTimeMs: number;
  responseSizeBytes: number | null;
  timestamp: string;
  scenarioName: string;
}

export interface ApiTelemetrySession {
  getStats(): CapturedApiStat[];
}

function getIgnoredHosts(): string[] {
  const fromEnv = String(process.env.API_STATS_IGNORE_HOSTS || "")
    .split(/[;,]/)
    .map(value => value.trim().toLowerCase())
    .filter(Boolean);

  return [
    "dc.services.visualstudio.com",
    "browser.events.data.microsoft.com",
    "js.monitor.azure.com",
    ...fromEnv
  ];
}

function shouldCaptureUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith("data:") || url.startsWith("blob:")) return false;

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    return !getIgnoredHosts().includes(host);
  } catch {
    return true;
  }
}

export function startApiTelemetry(page: Page, scenarioName: string): ApiTelemetrySession {
  const stats: CapturedApiStat[] = [];
  const requestStartTimes = new WeakMap<Request, number>();

  page.on("request", (request: Request) => {
    const resourceType = request.resourceType();
    if (resourceType !== "fetch" && resourceType !== "xhr") {
      return;
    }

    requestStartTimes.set(request, Date.now());
  });

  page.on("response", (response: Response) => {
    const request = response.request();
    const resourceType = request.resourceType();
    if (resourceType !== "fetch" && resourceType !== "xhr") {
      return;
    }

    if (!shouldCaptureUrl(response.url())) {
      return;
    }

    const startedAt = requestStartTimes.get(request) || Date.now();
    const finishedAt = Date.now();
    const contentLength = response.headers()["content-length"];

    stats.push({
      url: response.url(),
      method: request.method(),
      statusCode: response.status(),
      responseTimeMs: Math.max(0, finishedAt - startedAt),
      responseSizeBytes: contentLength ? Number(contentLength) : null,
      timestamp: new Date(finishedAt).toISOString(),
      scenarioName
    });
  });

  return {
    getStats(): CapturedApiStat[] {
      return stats.slice();
    }
  };
}
