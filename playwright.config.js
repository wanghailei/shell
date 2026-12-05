import { defineConfig } from "@playwright/test"

// The browser tests run in Google Chrome, or in the Chrome or Chromium that SHELL_CHROME names, such as a Linux machine's
// /usr/bin/chromium; Playwright downloads no browser.
export default defineConfig( {
	testDir: "test",
	testMatch: "*.spec.js",
	use: {
		...( process.env.SHELL_CHROME ? { launchOptions: { executablePath: process.env.SHELL_CHROME } } : { channel: "chrome" } ),
		viewport: { width: 1728, height: 1117 },      // a 16-inch MacBook Pro at its default resolution
	},
} )
