// npm run smoke:handover — Chromium + a production-mode Vite build + Convex's test database.
// Only identity, network transport, file storage HTTP and third-party integrations are simulated.
// No live accounts, outgoing emails, marketplace submissions or payment providers are used.
import { build, createServer } from 'vite';
import { chromium } from 'playwright';
import { makeFunctionReference } from 'convex/server';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
const host = 'https://relok8.test';
const clients = { owner: 'Alex Novak', applicant: 'Sam Baker', landlord: 'Kim Lee', nativeLandlord: 'Casey Lee', nativeTenant: 'Mara Novak', guest: 'Guest' };
const fixture = `
import {createElement,useEffect,useMemo,useState} from 'react';
import {getFunctionName} from 'convex/server';
export const ClerkProvider=({children})=>children,ConvexProviderWithClerk=ClerkProvider;
export const SignIn=()=>createElement('div',{'data-testid':'clerk-sign-in'},'Secure sign in'),SignUp=()=>createElement('div',{'data-testid':'clerk-sign-up'},'Create account'),useClerk=()=>({});
const user=window.fixtureUser;
const signedIn=user.id!=='guest';
export const useUser=()=>({isLoaded:true,isSignedIn:signedIn,user:signedIn?user:null}),useAuth=()=>({isLoaded:true,isSignedIn:signedIn,userId:signedIn?user.id:null});
export const useConvexAuth=()=>({isLoading:false,isAuthenticated:signedIn});
const call=(type,ref,args)=>window.testRPC(type,getFunctionName(ref),JSON.parse(JSON.stringify(args||{})));
export class ConvexReactClient {
 query=(r,a)=>call('query',r,a);
 action=(r,a)=>call('action',r,a);
 mutation=(r,a)=>call('mutation',r,a);
}
const client=new ConvexReactClient();
export const useConvex=()=>client;
function useCall(kind,ref){
 const name=getFunctionName(ref);
 return useMemo(()=>args=>call(kind,ref,args),[kind,name]);
}
export const useAction=r=>useCall('action',r),useMutation=r=>useCall('mutation',r);
export function useQuery(r,a){
 const key=a==='skip'?'skip':getFunctionName(r)+JSON.stringify(a);
 const [value,setValue]=useState(null);
 useEffect(()=>{
   if(key==='skip')return;
   let current=true,revision=0;
   async function load(){
     const version=++revision;
     const data=await client.query(r,a);
     if(current && version===revision)setValue(prev=>prev?.key===key&&JSON.stringify(data)===JSON.stringify(prev.data)?prev:{key,data});
   }
   load();window.addEventListener('revision',load);
   return ()=>{current=false;window.removeEventListener('revision',load)}
 },[key]);
 return value?.key===key?value.data:undefined;
}
export function useQueries(request){return {q:useQuery(request.q?.query,request.q?request.q.args:'skip')}}
`;
const { output } = await build({
  logLevel: 'error',
  define: {
    'import.meta.env.VITE_CONVEX_URL': '"https://fixture.test"',
    'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': '"local-fixture"',
  },
  plugins: [
    {
      name: 'journey-isolation',
      enforce: 'pre',
      resolveId(id) {
        if (['@clerk/react', 'convex/react', 'convex/react-clerk'].includes(id)) return '\0journey.js';
      },
      load(id) {
        if (id === '\0journey.js') return fixture;
      },
    },
  ],
  build: { write: false },
});
const ssr = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
  logLevel: 'error',
});
const { t } = await ssr.ssrLoadModule('/scripts/fixtures/handover.ts');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
});
const photos = new Map();
const pages = [],
  failures = [];
process.env.CLERK_SECRET_KEY = 'local-test-only';
globalThis.fetch = async (url) => {
  const user = String(url).split('/').pop();
  if (String(url) !== 'https://api.clerk.com/v1/users/' + user || !Object.hasOwn(clients, user))
    throw Error('Network disabled');
  return Response.json({
    id: user,
    primary_email_address_id: 'primary',
    email_addresses: [
      { id: 'primary', email_address: user + '@example.test', verification: { status: 'verified' } },
    ],
  });
};
const sync = () =>
  Promise.all(pages.map((page) => page.evaluate(() => dispatchEvent(new Event('revision'))).catch(() => {})));
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' }).first();
const click = async (page, name) => button(page, name).click();
const text = (page, str) =>
  page
    .getByText(str, { exact: typeof str === 'string' })
    .filter({ visible: true })
    .first()
    .waitFor();
const mail = async (template, recipient) => {
  const rows = await t.run((ctx) => ctx.db.query('emailDeliveries').collect());
  const row = rows.find((r) => r.template === template && r.recipient === recipient + '@example.test');
  assert(row?.templateData?.ctaUrl, template + ' missing for ' + recipient);
  const url = new URL(row.templateData.ctaUrl);
  return host + url.pathname + url.search;
};
async function actor(id, width) {
  const page = await browser.newPage({ viewport: { width, height: 840 } });
  pages.push(page);
  page.setDefaultTimeout(12000);
  page.on('pageerror', (err) => {
    console.error(id, err.message.slice(0, 250));
    failures.push(err.message);
  });
  const fullName = clients[id],
    email = id + '@example.test';
  const client = id === 'guest' ? t : t.withIdentity({
    subject: id,
    issuer: 'https://clerk.example.test',
    email,
    emailVerified: true,
    name: fullName,
  });
  await page.addInitScript(
    (user) => {
      window.fixtureUser = user;
    },
    { id, fullName, primaryEmailAddress: { emailAddress: email } },
  );
  await page.exposeFunction('testRPC', async (kind, name, args) => {
    try {
      if (kind === 'action' && name.startsWith('services:translate')) return {};
      const result = await client[kind](makeFunctionReference(name), args);
      if (kind !== 'query' && !['markRoomRead', 'markThreadRead'].includes(args.operation)) {
        console.log(id, kind, name, args.operation || '');
        await sync();
      }
      return name === 'uploads:generateUploadUrl' || name === 'propertiesV2:generatePrivateDocumentUploadUrl' ? host + '/upload' : result;
    } catch (e) {
      console.error(id, name, args.operation, e.message.slice(0, 270));
      throw e;
    }
  });
  await page.route('**/*', async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (photos.has(req.url())) return route.fulfill(photos.get(req.url()));
    if (url.origin !== host) return route.abort();
    if (url.pathname === '/upload') {
      const storageId = await t.run((ctx) =>
        ctx.storage.store(new Blob([req.postDataBuffer()], { type: req.headers()['content-type'] })),
      );
      // convex-test omits the MIME metadata set by the Convex HTTP upload endpoint.
      await t.run((ctx) => ctx.db.patch(storageId, { contentType: req.headers()['content-type'] }));
      const photoUrl = await t.run((ctx) => ctx.storage.getUrl(storageId));
      photos.set(photoUrl, { contentType: req.headers()['content-type'], body: req.postDataBuffer() });
      return route.fulfill({ json: { storageId } });
    }
    const asset = output.find(
      (i) => i.fileName === (req.isNavigationRequest() ? 'index.html' : url.pathname.slice(1)),
    );
    if (!asset) return route.abort();
    return route.fulfill({
      contentType: asset.fileName.endsWith('.html')
        ? 'text/html'
        : asset.fileName.endsWith('.css')
          ? 'text/css'
          : 'text/javascript',
      body: asset.code || asset.source,
    });
  });
  return page;
}
try {
  const guest = await actor('guest', 390);
  await guest.goto(host + '/landlord');
  await click(guest, 'Essential only');
  await guest.getByRole('heading', { name: 'Start with your properties', exact: true }).waitFor();
  assert.equal(await button(guest, 'Manage portfolio').count(), 0);
  await click(guest, 'Sign in');
  await guest.getByTestId('clerk-sign-in').waitFor();
  assert.equal(new URL(guest.url()).pathname, '/landlord/sign-in');
  await guest.goto(host + '/pl/landlord/sign-up');
  await guest.getByTestId('clerk-sign-up').waitFor();
  assert(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), 'Landlord auth overflow');
  await guest.screenshot({ path: '/workspace/landlord-sign-in-mobile.png', fullPage: true });
  pages.splice(pages.indexOf(guest), 1);
  await guest.close();
  console.log('PASS dedicated landlord sign-in and signup routes, including mobile Polish route');
  const owner = await actor('owner', 390);
  await owner.goto(host + '/list');
  await click(owner, 'Essential only');
  const field = (name) => owner.locator('#listing-' + name);
  const fill = async (values) => {
    for (const [k, v] of Object.entries(values)) await field(k).fill(v);
  };
  await field('city').selectOption('Lublin');
  await fill({ district: 'Centrum', address: 'Puławska 27/15', distanceToCampus: '30' });
  await click(owner, 'Continue');
  await field('roomType').selectOption('Private room');
  await fill({ squareMeters: '14', flatmatesCount: '1' });
  await click(owner, 'Continue');
  await fill({ monthlyRentPLN: '1600', czynszAdminPLN: '100', depositPLN: '1800' });
  await field('billsMode').selectOption('included');
  // Reproduce a tenant who accidentally published their current home as vacant.
  await field('occupancyStatus').selectOption('vacant');
  await fill({ availableDate: '2031-09-01', leaseEndDate: '2032-05-01' });
  await click(owner, 'Continue');
  const image = await owner.evaluate(() => document.createElement('canvas').toDataURL().split(',')[1]);
  await owner
    .locator('input[accept^="image/jpeg"]')
    .setInputFiles({ name: 'room.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') });
  await click(owner, 'Draft from details');
  await fill({ landlordEmail: 'landlord@example.test', landlordPhone: '123456789' });
  await click(owner, 'Review listing');
  await owner.getByLabel(/I confirm I rent/).check();
  await click(owner, 'Publish and invite');
  await text(owner, /Your listing is live/);
  const [lease] = await t.run((ctx) => ctx.db.query('leases').collect());
  assert.equal(lease.address, 'Puławska 27');
  assert.equal(lease.images.length, 1);
  await owner.goto(host + '/list');
  await text(owner, 'Manage my home');
  console.log('PASS published and second listing blocked');
  const landlord = await actor('landlord', 1280);
  const late = process.argv.includes('--late-landlord');
  const accept = async () => {
    await landlord.goto(await mail('landlord_invitation', 'landlord'));
    await click(landlord, 'Essential only');
    await click(landlord, 'Accept invitation');
  };
  if (!late) {
    await accept();
    await owner.goto(host + '/place');
    await text(owner, 'This home is marked as vacant. Confirm if you still live here.');
    await click(owner, 'Essential only');
    await click(owner, 'I still live here');
    await button(owner, 'Manage my place').waitFor();
    await text(owner, 'Proposed takeover date');
    const corrected = await t.run(ctx => ctx.db.get(lease._id));
    assert.equal(corrected.occupancyStatus, 'occupied');
    assert.equal(corrected.moveInDate, lease.moveInDate);
    assert.equal(corrected.leaseEndDate, lease.leaseEndDate);
    await click(owner, 'Manage my place');
    await owner.getByRole('heading', { name: lease.title, exact: true }).first().waitFor();
    assert(await owner.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), 'Workspace overflow');
    console.log('PASS current occupant correction and workspace access before takeover date');
    // The tenant OS is isolated from marketplace navigation and supports operational writes.
    assert.equal(await owner.getByRole('navigation').filter({ hasText: 'Explore' }).count(), 0);
    await owner.getByRole('tab', { name: /Maintenance/ }).click();
    await owner.getByText('New maintenance request', { exact: true }).click();
    await owner.locator('#ticket-title').fill('Kitchen tap leak');
    await owner.locator('#ticket-desc').fill('The tap is dripping overnight.');
    await click(owner, 'Submit Ticket');
    await text(owner, 'Maintenance request recorded.');
    await owner.getByRole('tab', { name: /Documents/ }).click();
    await owner.getByText('Add a document', { exact: true }).click();
    await owner.locator('#doc-title').fill('Private tenant note');
    await owner.locator('#doc-visibility').selectOption('tenant_only');
    await owner.locator('#doc-file').setInputFiles({ name: 'tenant-note.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 private test') });
    await click(owner, 'Save Document Record');
    await text(owner, 'Privacy-scoped document added.');
    assert.equal((await t.run(ctx => ctx.db.query('domainRecords').collect())).filter(r => r.kind === 'notification' && r.data.body?.includes('Private tenant note')).length, 0);
    await click(owner, 'My Place');
    await text(owner, 'Manage my place');
    await landlord.goto(host + '/landlord');
    await landlord.setViewportSize({ width: 390, height: 840 });
    await button(landlord, 'Manage portfolio').waitFor();
    await text(landlord, 'Private room in Centrum');
    await landlord.waitForTimeout(550);
    await landlord.screenshot({ path: '/workspace/landlord-gateway-mobile.png', fullPage: true });
    await click(landlord, 'Manage portfolio');
    await landlord.getByRole('heading', { name: 'Manage your properties' }).waitFor();
    assert.equal(await landlord.getByRole('navigation').filter({ hasText: 'Explore' }).count(), 0);
    await landlord.getByRole('tab', { name: /Maintenance/ }).click();
    await text(landlord, 'Kitchen tap leak');
    await landlord.getByLabel('Status for Kitchen tap leak').selectOption('resolved');
    await text(landlord, 'Ticket updated.');
    await landlord.getByRole('tab', { name: /Documents/ }).click();
    assert.equal(await landlord.getByText('Private tenant note', { exact: true }).count(), 0);
    await landlord.getByRole('tab', { name: /Rent records/ }).click();
    await landlord.getByText('Add a rent record', { exact: true }).click();
    await landlord.locator('#ledger-amount').fill('800.25');
    await landlord.locator('#ledger-desc').fill('Test rent schedule');
    await click(landlord, 'Record Ledger Entry');
    await text(landlord, 'Entry saved. No payment has been collected.');
    const entries = await t.run(ctx => ctx.db.query('paymentLedgerEntries').collect());
    assert.equal(entries.filter(e => e.description === 'Test rent schedule').length, 1);
    assert.equal(entries.find(e => e.description === 'Test rent schedule').payerUserId, 'owner');
    await landlord.setViewportSize({ width: 390, height: 840 });
    assert(await landlord.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), 'Landlord workspace overflow');
    await landlord.screenshot({ path: '/workspace/landlord-workspace-mobile.png', fullPage: true });
    await click(landlord, 'Properties');
    assert.equal(new URL(landlord.url()).pathname, '/landlord');
    await landlord.setViewportSize({ width: 1280, height: 840 });
    console.log('PASS scoped OS, maintenance, private documents, ledger, mobile layout and return navigation');

    await click(landlord, 'Confirm permission to advertise');
    await text(landlord, 'Advertising permission confirmed');
    assert.equal(new URL(landlord.url()).searchParams.get('listing'), lease._id);
    await click(landlord, 'Open home chat');
    await landlord.locator('#conversation-message').fill('Before handover');
    await landlord.keyboard.press('Enter');
    await text(landlord, 'Before handover');
    console.log('PASS landlord and original home chat');
  }
  const applicant = await actor('applicant', 375);
  await applicant.goto(host);
  await click(applicant, 'Essential only');
  await applicant
    .getByLabel('Open listing: ' + lease.title, { exact: true })
    .first()
    .click();
  const photo = applicant.getByAltText(lease.title, { exact: true }).first();
  await photo.waitFor();
  if (late) {
    // A broken photo must not be replaced with a different apartment.
    await photo.evaluate((img) => img.dispatchEvent(new Event('error')));
    await text(applicant, 'Photo unavailable');
  } else {
    assert.equal(
      await photo.evaluate(async (img) => {
        await img.decode();
        return img.currentSrc;
      }),
      lease.images[0],
    );
  }
  await click(applicant, 'Request takeover in Messages');
  await click(applicant, 'Request landlord approval');
  const dialog = applicant.getByRole('dialog');
  await dialog.locator('textarea').fill('Can I take over your lease in September?');
  await dialog.getByRole('checkbox', { name: 'I have reviewed the advertised housing terms.' }).check();
  await click(dialog, 'Request landlord approval');
  if (late) {
    await text(applicant, /Waiting for landlord connection/);
    await accept();
    await text(landlord, /Landlord review requested/);
    const destination = new URL(landlord.url());
    assert.equal(destination.searchParams.get('place'), lease._id);
    assert.ok(destination.searchParams.has('request'));
    console.log('PASS pending request found on joining');
  } else {
    await text(applicant, /Landlord review requested/);
    await landlord.goto(await mail('takeover_request', 'landlord'));
  }
  await owner.goto(await mail('takeover_request', 'owner'));
  await click(landlord, /Lease takeover.*Review/);
  await text(landlord, 'Can I take over your lease in September?');
  await text(landlord, 'Next: Review this request');
  await landlord.getByText('History · 1').click();
  await text(landlord, 'Request sent');
  await click(landlord, 'Approve applicant');
  await click(landlord, 'Confirm decision');
  await text(landlord, /Approved · arrange handover/);
  await text(landlord, 'Next: Confirm the signed agreement');
  console.log('PASS approval');
  for (const p of [owner, applicant]) await click(p, /Lease takeover.*Review/);
  await applicant.setViewportSize({ width: 390, height: 844 });
  const applicationDialog = await applicant.getByRole('dialog').boundingBox();
  assert.ok(applicationDialog && applicationDialog.x >= 0 && applicationDialog.x + applicationDialog.width <= 391,
    'Application history and next action should fit a 390px mobile viewport');
  for (const label of [
    /I confirm the required agreement/,
    /I confirm our agreed deposit/,
    /I confirm inspection/,
  ]) {
    for (const p of [landlord, owner, applicant]) {
      await p.getByRole('checkbox', { name: label }).click();
      await p.getByRole('dialog').getByText('Saved.', { exact: true }).waitFor();
    }
  }
  for (const p of pages) await text(p, /All handover stages confirmed/);
  console.log('PASS handover');
  await applicant.goto(host + '/place');
  await text(applicant, 'Current home');
  // The tenancy workspace has its own consent scope, separate from discovery.
  await click(applicant, 'Essential only');
  await owner.goto(host + '/place');
  await text(owner, /List the place you rent/);
  await landlord.goto(host + '/landlord');
  await text(landlord, clients.applicant);
  await click(applicant, 'Open home chat');
  await click(landlord, 'Open home chat');
  await applicant
    .locator('textarea:visible,input[placeholder="Message..."]:visible')
    .first()
    .fill('New tenancy test');
  await applicant.keyboard.press('Enter');
  await text(landlord, 'New tenancy test');
  for (const p of [landlord, applicant])
    assert.equal(await p.getByText('Before handover', { exact: true }).count(), 0);
  await applicant.goto(host + '/place');
  await click(applicant, 'Manage my place');
  await applicant.getByRole('heading', { name: lease.title, exact: true }).first().waitFor();
  assert.equal(new URL(applicant.url()).searchParams.get('listing'), lease._id);
  await landlord.goto(host + '/landlord');
  await click(landlord, 'Manage my place');
  await landlord.getByRole('heading', { name: lease.title, exact: true }).first().waitFor();
  for (const p of [applicant, landlord]) {
    assert(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
      'Workspace overflow',
    );
  }
  const nativeLandlord = await actor('nativeLandlord', 390);
  const nativeTenant = await actor('nativeTenant', 390);
  const nativeLandlordClient = t.withIdentity({ subject: 'nativeLandlord', issuer: 'https://clerk.example.test', email: 'nativeLandlord@example.test', emailVerified: true });
  await nativeLandlordClient.mutation(makeFunctionReference('profiles:startLandlordWorkspace'), {});
  const nativeId = await nativeLandlordClient.mutation(makeFunctionReference('propertiesV2:createProperty'), { kind: 'apartment', title: 'Market Street flat', city: 'Lublin', addressLine1: 'Market Street 6/2' });
  await nativeLandlord.goto(host + '/os?role=landlord&from=place&property=' + nativeId);
  await click(nativeLandlord, 'Essential only');
  await nativeLandlord.getByRole('heading', { name: 'Market Street flat' }).waitFor();
  await click(nativeLandlord, 'Invite tenant');
  await nativeLandlord.getByLabel('Tenant email').fill('nativetenant@example.test');
  await nativeLandlord.getByLabel('Move-in date').fill('2031-02-01');
  await nativeLandlord.getByLabel('Lease ends').fill('2032-02-01');
  await nativeLandlord.getByLabel('Monthly rent (PLN)').fill('850.25');
  await nativeLandlord.getByLabel('Deposit (PLN)').fill('900');
  await click(nativeLandlord, 'Create invitation');
  await text(nativeLandlord, 'Awaiting acceptance');
  await nativeTenant.goto(host + '/place');
  await click(nativeTenant, 'Essential only');
  await text(nativeTenant, 'Tenancy invitation');
  await nativeTenant.getByRole('checkbox', { name: /I have reviewed these terms/ }).check();
  await click(nativeTenant, 'Accept invitation');
  await text(nativeTenant, 'Current home');
  await nativeTenant.getByRole('heading', { name: 'Market Street flat' }).waitFor();
  await nativeTenant.waitForTimeout(550);
  await nativeTenant.screenshot({ path: '/workspace/native-tenant-place-mobile.png', fullPage: true });
  await click(nativeTenant, 'Manage my place');
  await nativeTenant.getByRole('heading', { name: 'Market Street flat' }).waitFor();
  assert(await nativeTenant.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), 'Native tenant mobile overflow');
  await nativeTenant.screenshot({ path: '/workspace/native-tenant-workspace-mobile.png', fullPage: true });
  await nativeLandlord.screenshot({ path: '/workspace/native-landlord-workspace-mobile.png', fullPage: true });
  assert.deepEqual(failures, []);
  console.log('PASS home, private chat, workspace and landlord-led tenancy');
} catch (err) {
  for (const p of pages)
    console.error(
      new URL(p.url()).pathname,
      (
        await p
          .locator('body')
          .innerText()
          .catch(() => '')
      ).slice(0, 700),
    );
  console.error(err);
  process.exitCode = 1;
} finally {
  await browser.close();
  await ssr.close();
}

// convex-test leaves delayed notification timers alive after Vite's modules are disposed.
process.exit(process.exitCode ?? 0);
