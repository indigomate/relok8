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
  { id: 'list-place-mobile', path: '/list', expected: 'Create an account to start your listing', viewport: { width: 390, height: 844 } },
  { id: 'messages-signed-out-mobile', path: '/messages', expected: 'Sign in to Messages', viewport: { width: 390, height: 844 } },
  { id: 'property-inbox-mobile', path: '/landlord', expected: 'Start with your properties', viewport: { width: 390, height: 844 } },
  { id: 'landlord-signin-mobile', path: '/landlord/sign-in', expected: 'Landlord sign in', viewport: { width: 390, height: 844 } },
  { id: 'landlord-signup-polish', path: '/pl/landlord/sign-up', expected: 'Logowanie właściciela', viewport: { width: 390, height: 844 } },
  { id: 'landlord-os-mobile', path: '/os?role=landlord', expected: 'Sign in to access Relok8 OS', viewport: { width: 390, height: 844 } },
  { id: 'tenant-os-mobile', path: '/os?role=tenant', expected: 'Sign in to access Relok8 OS', viewport: { width: 390, height: 844 } },
  { id: 'help-mobile', path: '/help', viewport: { width: 390, height: 844 } },
  { id: 'help-polish-mobile', path: '/pl/help', viewport: { width: 390, height: 844 } },
  { id: 'help-desktop', path: '/help', viewport: { width: 1440, height: 1000 } },
  {"id":"services-mobile","path":"/services","viewport":{"width":390,"height":844}},
  {"id":"saved-mobile","path":"/saved","viewport":{"width":390,"height":844}},
  {"id":"account-mobile","path":"/account","viewport":{"width":390,"height":844}},
  {"id":"place-mobile","path":"/place","viewport":{"width":390,"height":844}},
  {"id":"landlord-mobile","path":"/landlord-dashboard","viewport":{"width":390,"height":844}},
  {"id":"approvals-mobile","path":"/approvals","viewport":{"width":390,"height":844}},
  {"id":"notifications-mobile","path":"/notifications","viewport":{"width":390,"height":844}},
  {"id":"rewards-mobile","path":"/rewards","viewport":{"width":390,"height":844}},
  {"id":"calculator-mobile","path":"/savings-calculator","viewport":{"width":390,"height":844}},
  {"id":"meldunek-mobile","path":"/meldunek-guide","viewport":{"width":390,"height":844}},
  {"id":"safety-mobile","path":"/safety-guide","viewport":{"width":390,"height":844}},
  {"id":"documents-mobile","path":"/cesja-template","viewport":{"width":390,"height":844}},
  {"id":"terms-mobile","path":"/legal/terms","viewport":{"width":390,"height":844},"heading":"Terms of Service"},
  {"id":"privacy-mobile","path":"/legal/privacy","viewport":{"width":390,"height":844},"heading":"Privacy Policy"},
  {"id":"cookies-mobile","path":"/legal/cookies","viewport":{"width":390,"height":844},"heading":"Cookie Policy"},
  {"id":"terms-polish","path":"/pl/legal/terms","viewport":{"width":390,"height":844},"heading":"Regulamin"},
  {"id":"privacy-polish","path":"/pl/legal/privacy","viewport":{"width":390,"height":844},"heading":"Polityka prywatności"},
  {"id":"cookies-polish","path":"/pl/legal/cookies","viewport":{"width":390,"height":844},"heading":"Polityka plików cookies"},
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

    try {
      const response = await page.goto(`${baseUrl}${route.path}`, {
        waitUntil: 'domcontentloaded',
        timeout: 45_000,
      });
      // Clerk and live queries can keep the network busy after the page is usable.
      await page.waitForFunction(() => {
        const root = document.querySelector('#root');
        return root && root.innerText.trim().length > 45 && root.querySelector('main, h1');
      }, undefined, {timeout: 15000});
      if (route.expected) await page.getByText(route.expected).first().waitFor({ timeout: 8000 });
      if (route.heading) await page.getByRole('heading', { name: route.heading }).first().waitFor({timeout: 8000});
      await page.waitForTimeout(1_000);

      if (!response || response.status() >= 400) {
        routeFailures.push(`navigation: ${response?.status() ?? 'no response'}`);
      }

      if (await page.getByRole('heading', { name: /Relok8 setup required|Relok8 is not configured/ }).count()) {
        routeFailures.push('Environment configuration missing: setup screen rendered');
      }
      if (route.heading && !(await page.getByRole('heading', { name: route.heading, exact: false }).first().isVisible())) {
        routeFailures.push('Expected heading missing: ' + route.heading);
      }
      if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2)) {
        routeFailures.push('Horizontal page overflow');
      }

      if (outputDirectory) {
        await page.screenshot({
          path: `${outputDirectory}/${route.id}.png`,
          fullPage: true,
        });
      }

    } catch (error) {
      routeFailures.push('Could not render route: ' + error.message.split('\n')[0]);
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
