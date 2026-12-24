// Run from the repository root with Node and Playwright Chromium.
// Vite builds a test entry in memory. All requests stay inside Playwright.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { build } from 'vite';
import { chromium } from 'playwright';

const entry = `
import React from 'react';
import {createRoot} from 'react-dom/client';
import {ListPage} from '/src/pages/ListPage';
import {OnloGlobalWidget} from '/src/components/OnloGlobalWidget';
import {configureBackend} from '/src/lib/backend';
import '/src/index.css';
import '/src/platform-polish.css';
window.published = [];
window.questions = [];
configureBackend({
  query: async () => ({}),
  action: async (_, data) => {
    window.questions.push(data);
    throw new Error('Offline');
  },
});
const locale = location.pathname === '/pl/list' ? 'pl' : 'en';
function App() {
  const [open, setOpen] = React.useState(false);
  return (
    <main className="r8-motion-app">
      <ListPage hasHome={false} currentUser={{ id: 'fixture' }} locale={locale}
        onSubmitListing={async data => { window.published.push(data); return data; }} />
      <OnloGlobalWidget inlineLauncher compactMobile locale={locale} isAuthenticated isOpen={open} onOpenChange={setOpen} />
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App/>);
`;

const { output } = await build({
  logLevel: 'error',
  plugins: [{
    name: 'listing-fixture', enforce: 'pre',
    resolveId(id) {
      if (id === 'listing-fixture.jsx' || id === '@clerk/react') return '\0' + id;
    },
    load(id) {
      if (id === '\0listing-fixture.jsx') return entry;
      if (id === '\0@clerk/react') return "export const useAuth = () => ({isLoaded:true,isSignedIn:true,userId:'fixture'})";
    },
  }],
  build: { write: false, rollupOptions: { input: 'listing-fixture.jsx' } },
});
const js = output.find(asset => asset.isEntry).fileName;
const css = output.find(asset => asset.fileName.endsWith('.css')).fileName;
const html = `<!doctype html><html lang="en"><title>Relok8 listing</title><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/${css}"><div id="root"></div><script type="module" src="/${js}"></script></html>`;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
});
try {
  const page = await browser.newPage();
  const errors = [];
  const checked = new Set();
  page.on('pageerror', err => { errors.push(err); console.error(err); });
  page.setDefaultTimeout(5000);
  await page.route('**/*', route => {
    const { pathname, hostname } = new URL(route.request().url());
    if (hostname !== 'localhost') return route.abort();
    if (pathname.endsWith('/list')) return route.fulfill({ contentType: 'text/html', body: html });
    const asset = output.find(item => '/' + item.fileName === pathname);
    if (!asset) return route.abort();
    return route.fulfill({ contentType: pathname.endsWith('.css') ? 'text/css' : 'text/javascript', body: asset.code || asset.source });
  });
  const click = name => page.getByRole('button', { name, exact: true }).click();
  const field = name => page.locator('#listing-' + name);
  const checkLayout = async (label, width) => {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Overflow ' + label + width);
    if (process.env.AXE && !checked.has(label)) {
      if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({path: process.env.AXE});
      const violations = await page.evaluate(async () => {
        const {violations} = await window.axe.run({runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']});
        return violations.map(v => [v.id,v.nodes.map(n => n.target)]);
      });
      if (violations.length) errors.push({label,violations});
      checked.add(label);
    }
    if (process.env.SHOTS) await page.screenshot({path: process.env.SHOTS + '/' + label + width + '.png', fullPage:true});
  };
  await page.goto('http://localhost/list');
  await page.getByText('Draft saved on this device.').waitFor();
  assert.equal(await page.getByRole('radio', { name: 'Manual' }).isChecked(), true);
  assert.equal(await page.locator('form textarea:visible').count(), 0);
  assert.equal(await page.locator('form img, .lucide-sparkles, .lucide-brain').count(), 0);
  for (const width of [1440,1024,768,390,320]) await checkLayout('manual', width);
  await page.getByRole('radio',{name:'Manual'}).focus();
  await page.keyboard.press('ArrowRight');
  await page.getByLabel('Describe the details').waitFor();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('form textarea:visible').count(), 0);
  await click('Continue');
  await page.locator('#listing-city-error').waitFor();
  await page.getByRole('button', { name: /1 Location/ }).click();
  await page.getByText('With Onlo', {exact:true}).click();
  await page.getByLabel('Describe the details').fill('Puławska 27/15 , Lublin');
  await click('Fill fields');
  assert.equal(await field('address').inputValue(), 'Puławska 27/15');
  assert.equal(await field('city').inputValue(), 'Lublin');
  assert.equal(await field('district').inputValue(), '');
  assert.equal(await page.evaluate(() => window.questions.length), 0);
  await checkLayout('assisted', 320);
  await checkLayout('assisted', 390);
  await checkLayout('assisted', 1024);
  await click('Ask a question');
  await page.getByLabel('Question for Onlo').fill('What is a district?');
  await click('Send question');
  await page.getByText(/Onlo is unavailable/).waitFor();
  assert.doesNotMatch(JSON.stringify(await page.evaluate(() => window.questions)), /Puławska|27\/15/);
  await page.getByText('Manual', {exact:true}).click();
  await field('district').fill('Centrum');
  await field('distanceToCampus').fill('30');
  await click('Continue');
  await page.getByRole('heading', { name: 'What are you listing?' }).waitFor();
  await page.reload();
  await page.getByText('Draft saved on this device.').waitFor();
  assert.equal(await field('address').inputValue(), 'Puławska 27/15');
  await click('Continue');
  await field('roomType').selectOption('Private room');
  await field('squareMeters').fill('14,5');
  await field('flatmatesCount').fill('2');
  await checkLayout('room', 390);
  await click('Continue');
  await field('monthlyRentPLN').fill('1000');
  await field('czynszAdminPLN').fill('0');
  await field('depositPLN').fill('0');
  await field('billsMode').selectOption('fixed');
  await field('fixedBillsPLN').fill('100.50');
  await field('occupancyStatus').selectOption('occupied');
  await field('availableDate').fill('2031-09-01');
  await field('leaseEndDate').fill('2031-08-31');
  await click('Continue');
  await page.locator('#listing-leaseEndDate-error').waitFor();
  await field('leaseEndDate').fill('2032-05-01');
  await checkLayout('costs', 320);
  await click('Continue');
  await click('Review listing');
  await page.getByText('Add at least one photo.').waitFor();
  const image = await page.evaluate(() => document.createElement('canvas').toDataURL().split(',')[1]);
  const file = { name:'room.png', mimeType:'image/png', buffer:Buffer.from(image,'base64') };
  await page.locator('input[accept^="image/jpeg"]').setInputFiles([file, file]);
  await click('Move photo 2 earlier');
  await click('Remove photo 2');
  await click('Draft from details');
  await field('landlordPhone').fill('123456789');
  await field('landlordEmail').fill('invalid');
  await click('Review listing');
  await page.locator('#listing-landlordEmail-error').waitFor();
  await page.getByText('I’ll add the email later').click();
  await checkLayout('photos', 320);
  await click('Review listing');
  await page.getByRole('button',{name:'Publish listing'}).waitFor();
  assert.doesNotMatch(await page.locator('form').innerText(),/27\/15|invalid/);
  await click('Edit');
  await page.getByText('I’ll add the email later').click();
  await field('landlordEmail').fill('owner@example.com');
  await click('Review listing');
  await checkLayout('review', 390);
  assert.equal(await page.evaluate(() => window.published.length), 0);
  await page.locator('form').evaluate(form => form.requestSubmit());
  assert.equal(await page.evaluate(() => window.published.length), 0);
  assert(await page.getByRole('button', {name:'Publish and invite'}).isDisabled());
  await page.getByLabel(/I confirm I rent/).check();
  await click('Publish and invite');
  await page.getByText('Your listing is live on Relok8!').waitFor();
  const published = await page.evaluate(() => window.published);
  assert.equal(published.length, 1);
  assert.equal(published[0].address, 'Puławska 27');
  assert.equal(published[0].squareMeters, 14.5);
  assert.equal(published[0].landlordContactEmail, 'owner@example.com');
  assert.equal(published[0].images.length, 1);
  await page.goto('http://localhost/pl/list');
  await page.getByText('Szkic zapisany na tym urządzeniu.').waitFor();
  assert.equal(await field('address').inputValue(), '');
  await page.getByText('Z Onlo',{exact:true}).click();
  const source = await browser.newPage();
  await source.setContent('<p>Warsaw, Mokotow, ul. Pulawska 42</p>');
  const pdf = await source.pdf();
  await source.close();
  await page.locator('input[accept*=".txt"]').setInputFiles({
    name: 'lease.pdf', mimeType:'application/pdf', buffer:pdf,
  });
  await page.waitForFunction(() => document.querySelector('#listing-address').value.includes('Pulawska'));
  await page.locator('input[accept*=".txt"]').setInputFiles({
    name: 'lease.txt', mimeType:'text/plain', buffer:Buffer.from('Warszawa, Mokotów, ul. Puławska 42\nKawalerka 23 m²\nKaucja 2500 zł'),
  });
  await page.waitForFunction(() => document.querySelector('#listing-address').value.includes('Puławska'));
  await checkLayout('polish', 320);
  await click('Dalej');
  assert.equal(await field('squareMeters').inputValue(), '23');
  assert.equal(await page.getByRole('radio', { name: 'Z Onlo' }).isChecked(), true);
  assert.deepEqual(errors, []);
  console.log('Listing workflow passed in Chromium.');
} finally {
  await browser.close();
}
