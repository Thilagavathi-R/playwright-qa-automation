import { LaunchOptions, webkit, chromium, firefox, Browser } from "@playwright/test";
export interface BrowserConfig {
    headless?: boolean;
    args?: string[];
    downloadsPath?: string;
}

export const BROWSER_TYPES = ['chromium','webkit', 'firefox'] as const;
export type BrowserType = typeof BROWSER_TYPES[number];

export async function launchBrowserWithFallback(config?: BrowserConfig, attemptedBrowsers: BrowserType[] = []): Promise<{ browser: Browser; browserType: BrowserType }> {
    console.log("Starting launchBrowserWithFallback function... [browser.ts version: 2025-05-05]");
    console.log(`Environment variables: CI=${process.env.CI}, HEADLESS=${process.env.HEADLESS}`);

    const headless = process.env.CI === 'true' || process.env.HEADLESS === 'true'
        ? true
        : process.env.HEADLESS === 'true'
        ? false
        : true;

    console.log(`Launching browser in ${headless ? 'headless' : 'non-headless'} mode`);

    const options: LaunchOptions = {
        headless,
        args: [
            ...(config?.args || []),
            '--no-sandbox',
            '--disable-gpu',
            '--disable-dev-shm-usage',
            "--start-maximized",
        ],
        timeout: 120000,
    };

    const browserType = BROWSER_TYPES.find(type => !attemptedBrowsers.includes(type));
    if (!browserType) {
        throw new Error('All browser types failed: ' + attemptedBrowsers.join(', '));
    }

    console.log(`Attempting to launch ${browserType} browser...`);

    const browserLauncher = () => {
        switch (browserType) {          
            case 'chromium': return chromium;
            case 'webkit': return webkit;
            case 'firefox': return firefox;
            default: throw new Error(`Unsupported browser: ${browserType}`);
        }
    };

    try {
        const browser = await browserLauncher().launch(options);
        console.log(`${browserType} browser launched successfully.`);
        return { browser, browserType };
    } catch (error) {
        console.error(`Failed to launch ${browserType} browser:`, error);
        attemptedBrowsers.push(browserType);
        console.log(`Retrying with next browser. Attempted browsers: ${attemptedBrowsers.join(', ')}`);
        return launchBrowserWithFallback(config, attemptedBrowsers);
    }
}

export async function closeBrowser(browser: Browser): Promise<void> {
    try {
        if (browser) {
            console.log("Closing browser...");
            await browser.close();
        }
    } catch (error) {
        console.error("Error during browser cleanup:", error);
    }
}