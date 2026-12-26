import {
  BeforeAll,
  AfterAll,
  Before,
  After,
  Status,
  formatterHelpers,
  ITestCaseHookParameter,
} from "@cucumber/cucumber";
import { Browser, BrowserContext, Page } from "@playwright/test";
import { fixture } from "../hooks/Pagefixture";
import {
  launchBrowserWithFallback,
  closeBrowser,
  BrowserType,
} from "../../../src/main/browser/browser";
import Log from "../hooks/until/logger";
import { ApiTelemetrySession, startApiTelemetry } from "../../../src/main/report/apiTelemetry";
import { closeDatabaseConnections } from "../../main/database/database";
const fs = require("fs-extra");
import * as path from "path";

let browser: Browser;
let context: BrowserContext;
let page: Page;
let apiTelemetrySession: ApiTelemetrySession | null = null;

const HEADLESS_MODE = process.env.HEADLESS === "true";
const SCREENSHOT_DIR = path.join(process.cwd(), "src/reports/screenshots");

BeforeAll(async function () {
  console.log("Starting BeforeAll hook... [hooks.ts version: 2025-05-05]");
  await fs.ensureDir(SCREENSHOT_DIR);
});

Before(async function ({ pickle, gherkinDocument }: ITestCaseHookParameter) {
  if (pickle.tags.some(tag => tag.name === "@api")) {
    Log.testBegin(`${pickle.name}: API scenario`);
    return;
  }

  const { line } = formatterHelpers.PickleParser.getPickleLocation({
    gherkinDocument,
    pickle,
  });
  const scenarioName = `${pickle.name}_${pickle.id}`;
  let attemptedBrowsers: BrowserType[] = [];
  let currentBrowserType: BrowserType = "chromium";

  const setupBrowser = async (): Promise<void> => {
    try {
      const { browser: newBrowser, browserType } = await launchBrowserWithFallback(
        {
          headless: HEADLESS_MODE,
          args: HEADLESS_MODE
            ? ["--no-sandbox", "--disable-dev-shm-usage"]
            : ["--start-maximized"],
        },
        attemptedBrowsers
      );
      browser = newBrowser;
      currentBrowserType = browserType;

      context = await browser.newContext(
        currentBrowserType === "chromium" ? { viewport: null } : {}
      );
      page = await context.newPage();
      fixture.page = page;
      apiTelemetrySession = startApiTelemetry(page, pickle.name);

      // ✅ Log non-200 responses
      page.on("response", async (response) => {
        const status = response.status();
        const url = response.url();
        const method = response.request().method();

        if (status !== 200) {
          console.log(`❌ [${method}] ${status} - ${url}`);
        }
      });

      // ✅ Log failed requests (e.g., DNS failure, blocked, aborted, etc.)
      page.on("requestfailed", (request) => {
        const failure = request.failure();
        console.log(
          `❌ [${request.method()}] REQUEST FAILED - ${request.url()} - Reason: ${failure?.errorText || "Unknown error"}`
        );
      });

      await page.waitForLoadState("networkidle", {
        timeout: HEADLESS_MODE ? 120000 : 60000,
      });

      Log.testBegin(`${pickle.name}: ${line}`);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes("Target page, context or browser has been closed") &&
        attemptedBrowsers.length < 2
      ) {
        console.warn(`Retrying with fallback browser...`);
        attemptedBrowsers.push(currentBrowserType);
        await page?.close().catch(() => {});
        await context?.close().catch(() => {});
        await closeBrowser(browser).catch(() => {});
        return setupBrowser();
      }

      console.error("Failed to set up browser:", error);
      throw error;
    }
  };

  await setupBrowser();
});

After(async function ({ result, pickle, gherkinDocument }: ITestCaseHookParameter) {
  console.log("Starting After hook... [hooks.ts version: 2025-05-05]");
  const { line } = formatterHelpers.PickleParser.getPickleLocation({
    gherkinDocument,
    pickle,
  });
  const scenarioName = `${pickle.name}_${pickle.id}`;
  const screenshotPath = path.join(SCREENSHOT_DIR, `${scenarioName}.png`);

  Log.testEnd(scenarioName, `${result?.status}`);

  try {
    if (result?.status === Status.FAILED && page) {
      // const img = await page.screenshot({
      //   path: screenshotPath,
      //   type: "png",
      //   fullPage: true,
      //   timeout: 15000,
      // });
      // await this.attach(img, "image/png");
    }
  } catch (err) {
    console.warn("Failed to capture screenshot:", err);
  }

  try {
    const apiStats = apiTelemetrySession ? apiTelemetrySession.getStats() : [];
    if (apiStats.length) {
      Log.info(`📊 API Telemetry captured: ${apiStats.length} request(s)`);
      await (this as any).attach(`API_STATS::${JSON.stringify(apiStats)}`, "text/plain");
    } else {
      Log.info("📊 API Telemetry: no requests captured for scenario");
    }
  } catch (err) {
    console.warn("Failed to attach API telemetry stats:", err);
  } finally {
    apiTelemetrySession = null;
  }

  try {
    // if (page) await page.close();
    // if (context) await context.close();
    // if (browser) await closeBrowser(browser);
  } catch (err) {
    console.warn("Failed to close page/context/browser:", err);
  }
});

AfterAll(async function () {
  console.log("Starting AfterAll hook... [hooks.ts version: 2025-05-05]");
  await closeDatabaseConnections();
  try {
    // if (fixture.logger) {
    //   fixture.logger.close();
    // }
  } catch (error) {
    console.error(`Cleanup failed: ${error}`);
  }
});
