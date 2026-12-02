import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const getArgument = (name) => {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
};

const baseUrl = (getArgument('--base-url') ?? 'https://relok8.online').replace(/\/$/, '');
const outputDirectory = getArgument('--output');
const systemChromium = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']
  .find((candidate) => existsSync(candidate));
const executablePath = process.env.CHROMIUM_PATH || systemChromium || undefined;

const routes = [
  { id: 'home-mobile-narrow', path: '/', viewport: { width: 320, height: 700 } },
  { id: 'home-desktop', path: '/', viewport: { width: 1440, height: 1000 } },
  { id: 'home-polish-mobile', path: '/pl', viewport: { width: 390, height: 844 } },
  { id: 'home-tablet', path: '/', viewport: { width: 768, height: 1024 } },
  { id: 'home-small-desktop', path: '/', viewport: { width: 1024, height: 900 } },
  { id: 'how-it-works-desktop', path: '/how-it-works', viewport: { width: 1440, height: 1000 } },
  { id: 'list-place-mobile', path: '/list', viewport: { width: 390, height: 844 } },
  { id: 'messages-signed-out-mobile', path: '/messages', viewport: { width: 390, height: 844 } },
  { id: 'notifications-signed-out-mobile', path: '/notifications', viewport: { width: 390, height: 844 } },
  { id: 'account-signed-out-mobile', path: '/account', viewport: { width: 390, height: 844 } },
  { id: 'saved-signed-out-mobile', path: '/saved', viewport: { width: 390, height: 844 } },
  { id: 'my-place-signed-out-mobile', path: '/place', viewport: { width: 390, height: 844 } },
  { id: 'landlord-dashboard-signed-out-mobile', path: '/dashboard', viewport: { width: 390, height: 844 } },
  { id: 'approvals-signed-out-mobile', path: '/approvals', viewport: { width: 390, height: 844 } },
  { id: 'help-mobile', path: '/help', viewport: { width: 390, height: 844 } },
  { id: 'help-polish-mobile', path: '/pl/help', viewport: { width: 390, height: 844 } },
  { id: 'help-desktop', path: '/help', viewport: { width: 1440, height: 1000 } },
  { id: 'services-mobile', path: '/services', viewport: { width: 390, height: 844 } },
  { id: 'rewards-mobile', path: '/rewards', viewport: { width: 390, height: 844 } },
  { id: 'leave-lease-mobile', path: '/leave-your-lease', viewport: { width: 390, height: 844 } },
  { id: 'savings-mobile', path: '/savings-calculator', viewport: { width: 390, height: 844 } },
  { id: 'meldunek-mobile', path: '/meldunek-guide', viewport: { width: 390, height: 844 } },
  { id: 'safety-mobile', path: '/safety-guide', viewport: { width: 390, height: 844 } },
  { id: 'template-mobile', path: '/cesja-template', viewport: { width: 390, height: 844 } },
  { id: 'terms-mobile', path: '/legal/terms', viewport: { width: 390, height: 844 } },
  { id: 'privacy-mobile', path: '/legal/privacy', viewport: { width: 390, height: 844 } },
  { id: 'cookies-mobile', path: '/legal/cookies', viewport: { width: 390, height: 844 }, expectedHeading: 'Cookie & Browser Storage Policy' },
  { id: 'sign-in-mobile', path: '/sign-in', viewport: { width: 390, height: 844 } },
  { id: 'sign-up-mobile', path: '/sign-up', viewport: { width: 390, height: 844 } },
];

if (outputDirectory) {
  await mkdir(outputDirectory, { recursive: true });
}

const browser = await chromium.launch({ headless: true, executablePath });
const failures = [];

try {
  for (const route of routes) {
    const context = await browser.newContext({ viewport: route.viewport });
    const page = await context.newPage();
    const routeFailures = [];

    page.on('console', (message) => {
      if (message.type() === 'error') {
        routeFailures.push(`console: ${message.text()}`);
      }
    });
    page.on('pageerror', (error) => routeFailures.push(`page: ${error.message}`));
    page.on('response', (response) => {
      if (response.status() >= 500) {
        routeFailures.push(`HTTP ${response.status()}: ${response.url()}`);
      }
    });

    const response = await page.goto(`${baseUrl}${route.path}`, {
      waitUntil: 'domcontentloaded',
      timeout: 45_000,
    });
    await page.waitForLoadState('load', { timeout: 10_000 }).catch(() => {});
    await page.waitForTimeout(600);

    if (!response || response.status() >= 400) {
      routeFailures.push(`navigation: ${response?.status() ?? 'no response'}`);
    }
    if (route.expectedHeading) {
      const heading = (await page.locator('h1').first().textContent().catch(() => ''))?.trim();
      if (heading !== route.expectedHeading) routeFailures.push(`heading: expected "${route.expectedHeading}", received "${heading || 'none'}"`);
    }

    if (outputDirectory) {
      await page.screenshot({
        path: `${outputDirectory}/${route.id}.png`,
        fullPage: true,
      });
    }

    if (routeFailures.length === 0) {
      console.log(`PASS ${route.path} (${route.id})`);
    } else {
      failures.push({ route: route.path, failures: [...new Set(routeFailures)] });
      console.error(`FAIL ${route.path} (${route.id})`);
    }

    await context.close();
  }
} finally {
  await browser.close();
}

if (failures.length > 0) {
  for (const failure of failures) {
    console.error(`\n${failure.route}`);
    for (const detail of failure.failures) console.error(`  - ${detail}`);
  }
  process.exitCode = 1;
} else {
  console.log(`\nAll ${routes.length} public-route smoke checks passed.`);
}
