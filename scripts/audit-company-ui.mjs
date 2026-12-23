/**
 * Isolated corporate UI audit. No auth, backend, or production changes.
 * npm exec playwright install chromium; node scripts/audit-company-ui.mjs
 * Optional --milestone=architecture|products|company|all --widths=390,1440
 * --screenshots=/tmp/relok8-audit; PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH override.
 */
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { writeFile, rm, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const flag = (name, fallback) => process.argv.find(arg => arg.startsWith('--'+name+'='))?.split('=').slice(1).join('=') ?? fallback;
const milestones = {
  architecture: ['company-vision','company-platform','company-property-dna'],
  products: ['company-tenant-os','company-landlord-os','company-onlo','company-payments'],
  company: ['company-about','company-contact'],
};
const milestone = flag('milestone','all');
const routes = milestone === 'all' ? ['company', ...Object.values(milestones).flat()] : milestones[milestone];
assert(routes, 'Unknown milestone');
const widths = flag('widths','375,390,768,1024,1440').split(',').map(Number);
const screenshotDir = flag('screenshots','');
const html = resolve('.company-ui-audit-'+process.pid+'.html');
const entry = resolve('.company-ui-audit-'+process.pid+'.tsx');
let server, browser, cases=0, interactions=0;
const failures=[];
try {
  if(screenshotDir) await mkdir(screenshotDir,{recursive:true});
  await writeFile(html,`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="/${entry.split('/').pop()}"></script></body></html>`);
  await writeFile(entry,`import React,{useState} from 'react'; import {createRoot} from 'react-dom/client'; import {CompanySite} from './src/pages/company/CompanySite'; import './src/index.css'; import './src/platform-polish.css'; const q=new URLSearchParams(location.search); function Harness(){const [locale,setLocale]=useState(q.get('locale')==='pl'?'pl':'en'); document.documentElement.lang=locale;return <CompanySite route={q.get('route') as any} locale={locale as any} onSelectLocale={setLocale}/>;}createRoot(document.getElementById('root')!).render(<Harness/>);`);
  server = await createServer({server:{host:'127.0.0.1',port:0,hmr:false}});
  await server.listen();
  const address=server.httpServer.address();
  const base='http://127.0.0.1:'+address.port+'/'+html.split('/').pop();
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  const context=await browser.newContext({reducedMotion:'reduce'});
  const page=await context.newPage();
  let loaded;
  let errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',response=>{if(response.status()>=400 && response.url().startsWith('http://127.0.0.1:')) errors.push(response.status()+' '+response.url());});
  for(const route of routes) for(const locale of ['en','pl']) for(const width of widths) {
    const label=route+' '+locale+' '+width;
    errors=[];
    try {
      await page.setViewportSize({width,height:width<600?844:920});
      if(loaded!==route+' '+locale){
        await page.goto(base+'?route='+route+'&locale='+locale,{waitUntil:'domcontentloaded'});
        loaded=route+' '+locale;
      } else {
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      }
      await page.locator('main h1').waitFor();
      await page.evaluate(async()=>{await document.fonts.ready; await Promise.all([...document.images].filter(i=>i.loading!=='lazy').map(i=>i.decode().catch(()=>{})));});
      assert.equal(await page.locator('main h1').count(),1,'one page heading');
      assert.equal(await page.locator('header').count(),1);
      assert.equal(await page.locator('main').count(),1);
      assert.equal(await page.locator('footer').count(),1);
      assert.equal(await page.locator('html').getAttribute('lang'),locale);
      const metrics=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,badImages:[...document.images].filter(i=>!i.hasAttribute('alt') || (i.complete&&!i.naturalWidth&&i.loading!=='lazy')).map(i=>i.getAttribute('src')),invalidIds:[...document.querySelectorAll('[aria-labelledby]')].flatMap(e=>(e.getAttribute('aria-labelledby')||'').split(' ').filter(id=>!document.getElementById(id))),brokenLinks:[...document.querySelectorAll('a[href]')].filter(a=>!a.textContent.trim()&&!a.getAttribute('aria-label')&&!a.querySelector('img[alt]')).map(a=>a.getAttribute('href'))}));
      assert(metrics.scroll<=metrics.width+1,'horizontal overflow: '+JSON.stringify(metrics));
      assert.deepEqual(metrics.badImages,[],'missing/broken image');
      assert.deepEqual(metrics.invalidIds,[],'invalid accessible name reference');
      assert.deepEqual(metrics.brokenLinks,[],'unnamed links');
      const controls=page.locator('main [data-demo-frame] button[aria-pressed]');
      if(await controls.count()>1){
        const initial=await page.locator('main [data-demo-frame]').innerText();
        await controls.nth(1).focus(); await page.keyboard.press('Enter');
        assert.equal(await controls.nth(1).getAttribute('aria-pressed'),'true');
        assert.notEqual(await page.locator('main [data-demo-frame]').innerText(),initial,'demo content should change');
        interactions++;
        await controls.first().click();
      }
      if(width===390||width===1440){
        if(width<1024){
          const toggle=page.locator('header button[aria-controls]').filter({has:page.locator('svg')}).last();
          await toggle.click(); assert.equal(await toggle.getAttribute('aria-expanded'),'true');
          await page.keyboard.press('Escape');
          assert.equal(await toggle.getAttribute('aria-expanded'),'false');
        }else{
          const toggle=page.locator('header nav button[aria-expanded]');
          await toggle.focus(); await page.keyboard.press('Enter'); assert.equal(await toggle.getAttribute('aria-expanded'),'true');
          assert.equal(await page.locator('.company-platform-menu a').count(),6);
          await page.keyboard.press('Escape'); assert.equal(await toggle.getAttribute('aria-expanded'),'false');
        }
        interactions++;
      }
      if(route==='company-contact'&&width===390){
        await page.locator('main button').first().click(); await page.getByRole('status').last().waitFor({state:'attached'});
        await page.waitForFunction(()=>document.querySelector('main [role=status]')?.textContent?.trim().length>0);
        interactions++;
      }
      if(screenshotDir&&locale==='en'&&(width===390||width===1440)){
        await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0);}); await page.screenshot({path:resolve(screenshotDir,route+'-'+width+'.png'),fullPage:true,animations:'disabled'});
      }
      assert.deepEqual(errors,[],'browser errors');
      cases++;
    }catch(error){failures.push(label+': '+error.message); console.error(failures.at(-1));}
  }
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(const route of routes.filter(r=>['company','company-platform','company-property-dna','company-onlo'].includes(r))){
    await page.setViewportSize({width:1440,height:920});
    await page.goto(base+'?route='+route+'&locale=en',{waitUntil:'domcontentloaded'});
    await page.locator('main h1').waitFor(); await page.waitForTimeout(600);
    assert(await page.locator('main h1').isVisible(),'normal motion heading visible');
    await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight/2));
    await page.waitForTimeout(650);
    assert.equal(await page.locator('main h1').count(),1);
    interactions++;
  }
  console.log(JSON.stringify({milestone,passed:cases,expected:routes.length*2*widths.length,interactionChecks:interactions,failures},null,2));
  if(failures.length) process.exitCode=1;
} finally {
  await browser?.close();
  await server?.close();
  await Promise.all([rm(html,{force:true}),rm(entry,{force:true})]);
}
