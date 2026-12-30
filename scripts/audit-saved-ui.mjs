/** Browser check for the saved-homes interactions without an authenticated backend. */
import assert from 'node:assert/strict';
import { writeFile, rm } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const name = `.saved-ui-audit-${process.pid}`;
const html = `${name}.html`;
const entry = `${name}.tsx`;
let server;
let browser;
try {
  await writeFile(html, `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="/${entry}"></script></body></html>`);
  await writeFile(entry, `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { SavedApartmentsPage } from './src/pages/SavedApartmentsPage';
    import './src/index.css';
    const listing = { id: 'room-1', title: 'Private room in Lublin', city: 'Lublin', roomType: 'Private room', address: 'Puławska 27', images: [], monthlyRentPLN: 800, depositPLN: 800, meldunekAllowed: false };
    function Harness() {
      const [items, setItems] = useState([listing]);
      const [fail, setFail] = useState(true);
      return <div className="r8-motion-app"><SavedApartmentsPage savedListings={items} onSelectListing={() => {}} onRemoveSaved={() => setItems([])} onClearAll={async () => { if (fail) { setFail(false); throw new Error('Try again'); } setItems([]); }} onBrowseListings={() => {}} locale="en" /></div>;
    }
    createRoot(document.getElementById('root')).render(<Harness />);
  `);
  server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } });
  await server.listen();
  const port = server.httpServer.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${port}/${html}`);
  await page.getByRole('heading', { name: 'Saved apartments' }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Open listing: Private room in Lublin' }).count(), 1);
  assert.equal(await page.getByRole('button', { name: 'Remove from saved: Private room in Lublin' }).count(), 1);
  await page.getByRole('button', { name: 'Clear all saved' }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Clear all saved homes?' });
  await dialog.waitFor();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  assert.equal(await page.getByRole('button', { name: 'Open listing: Private room in Lublin' }).count(), 1);
  await page.getByRole('button', { name: 'Clear all saved' }).click();
  await dialog.getByRole('button', { name: 'Clear all', exact: true }).click();
  await dialog.getByRole('alert').getByText('Try again').waitFor();
  assert.equal(await page.getByRole('button', { name: 'Open listing: Private room in Lublin' }).count(), 1);
  await dialog.getByRole('button', { name: 'Clear all', exact: true }).click();
  await page.getByRole('heading', { name: 'No saved apartments yet' }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2), false);
  assert.deepEqual(errors, []);
  console.log('Saved homes: keyboard access, confirmation, failure feedback, retry, and mobile width passed.');
} finally {
  await browser?.close();
  await server?.close();
  await Promise.all([rm(html, { force: true }), rm(entry, { force: true })]);
}
