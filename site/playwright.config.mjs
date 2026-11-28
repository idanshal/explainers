import { defineConfig } from '@playwright/test';
import { siteBase } from './scripts/site-config.mjs';

const base = siteBase(process.env.SITE_BASE_PATH);
const basePath = base === '/' ? '/' : `${base}/`;
const origin = 'http://127.0.0.1:4391';

export default defineConfig({
	testDir: './e2e',
	use: {
		baseURL: `${origin}${basePath}`,
		browserName: 'chromium',
		launchOptions: process.env.PLAYWRIGHT_CHROME_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROME_PATH } : {},
	},
	webServer: {
		command: 'npm run preview -- --ignore-lock --host 127.0.0.1 --port 4391',
		url: `${origin}${basePath}`,
		reuseExistingServer: false,
		env: { ASTRO_PREVIEW_BACKGROUND: '0' },
	},
});