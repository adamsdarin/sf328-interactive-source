/* SF328 Interactive — live browser smoke test.
   jsdom is not a browser: it has no real Content Security Policy, no real
   IndexedDB, no Web Crypto of its own and no downloads. This opens the
   release in headless Chrome (or Edge) from a file:// URL, exactly as a user
   would, and checks the things only a real browser can show:
     - the CSP really blocks a network request
     - storage is the browser's IndexedDB and hashing is Web Crypto
     - the Export button produces a real download whose bytes are the PDF
     - the page throws nothing and logs no errors
   It also saves screenshots to .test_out/ for a person to look at.

   Usage: node browser_smoke.js SF328_Interactive_vX.Y.Z.HTM
   SF328_BROWSER_PATH names the browser; SF328_BROWSER_CI=1 drops Chrome's
   sandbox on hosted CI runners, where it cannot start with it. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const WebSocketImpl = globalThis.WebSocket || require('ws');

const buildArg = process.argv[2];
if (!buildArg) { console.error('usage: node browser_smoke.js SF328_Interactive_vX.Y.Z.HTM'); process.exit(2); }
const build = path.resolve(buildArg);
if (!fs.existsSync(build)) throw new Error('build not found: ' + build);
const OUT = path.join(__dirname, '.test_out'); fs.mkdirSync(OUT, { recursive: true });

const chromeCandidates = process.platform === 'win32' ? [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
] : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
const chrome = process.env.SF328_BROWSER_PATH || chromeCandidates.find(fs.existsSync);
if (!chrome) throw new Error('Chrome or Edge was not found');

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'sf328-browser-'));
const downloads = path.join(profile, 'downloads'); fs.mkdirSync(downloads);
/* A hosted runner gives Chrome no usable user namespace and a small /dev/shm.
   The sandbox is dropped only where the environment says so; a local run
   keeps it, because there the browser is the operator's own. */
const ciBrowser = process.env.SF328_BROWSER_CI === '1';
const chromeArgs = ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', '--user-data-dir=' + profile, '--window-size=1440,1000'];
if (ciBrowser) chromeArgs.push('--no-sandbox', '--disable-dev-shm-usage');
chromeArgs.push(pathToFileURL(build).href);
const child = cp.spawn(chrome, chromeArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
/* Chrome's own complaint is the only thing that says WHY it would not start;
   without it a failed launch reports only a timeout. */
let chromeStderr = '';
let chromeExit = null;
child.stderr.on('data', buf => { chromeStderr += String(buf); });
child.on('error', err => { chromeStderr += 'spawn failed: ' + err.message; chromeExit = chromeExit || 'spawn error'; });
child.on('exit', (code, signal) => { chromeExit = signal ? 'signal ' + signal : 'code ' + code; });
/* Called when a wait gives up, not when it starts: built any earlier, it
   reports what Chrome had said before it had a chance to say anything. */
const diagnostics = () => '\n  browser: ' + chrome + '\n  sandbox dropped for CI: ' + (ciBrowser ? 'yes' : 'no')
  + '\n  chrome process: ' + (chromeExit ? 'exited, ' + chromeExit : 'still running')
  + (chromeStderr.trim() ? '\n  chrome said:\n    ' + chromeStderr.trim().split(/\r?\n/).slice(-12).join('\n    ') : '\n  chrome said nothing');

const pause = ms => new Promise(r => setTimeout(r, ms));
/* label may be a function, so a failure message can describe the state at
   the moment of failure. An error marked fatal ends the wait at once:
   there is no point waiting out the clock for a browser that has exited. */
async function waitFor(fn, ms, label) {
  const stop = Date.now() + ms; let last;
  const name = () => (typeof label === 'function' ? label() : label);
  while (Date.now() < stop) {
    try { const v = await fn(); if (v) return v; } catch (e) { if (e && e.fatal) throw new Error(e.message + ' while waiting for ' + name()); last = e; }
    await pause(100);
  }
  throw new Error('timeout after ' + (ms / 1000) + 's waiting for ' + name() + (last ? ': ' + last.message : ''));
}
const fatal = msg => Object.assign(new Error(msg), { fatal: true });

class CDP {
  constructor(url) {
    this.next = 1; this.pending = new Map(); this.events = [];
    this.opened = new Promise((resolve, reject) => {
      this.ws = new WebSocketImpl(url);
      this.ws.onopen = resolve;
      this.ws.onerror = () => reject(new Error('DevTools WebSocket failed'));
      this.ws.onmessage = ev => {
        const msg = JSON.parse(ev.data);
        if (msg.id) { const p = this.pending.get(msg.id); if (!p) return; this.pending.delete(msg.id); if (msg.error) p.reject(new Error(msg.error.message)); else p.resolve(msg.result); }
        else this.events.push(msg);
      };
    });
  }
  async send(method, params = {}) { await this.opened; const id = this.next++; const a = new Promise((resolve, reject) => this.pending.set(id, { resolve, reject })); this.ws.send(JSON.stringify({ id, method, params })); return a; }
  close() { if (this.ws) this.ws.close(); }
}

(async () => {
  let cdp;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    /* A cold start on a shared CI runner can take well over 15 seconds
       (one verify run timed out at 15 with Chrome still silent), so the
       first wait is generous; an exit ends it at once. */
    const port = await waitFor(() => {
      if (fs.existsSync(portFile)) return Number(fs.readFileSync(portFile, 'utf8').split(/\r?\n/)[0]);
      if (chromeExit) throw fatal('Chrome exited (' + chromeExit + ') before opening DevTools');
      return 0;
    }, 60000, () => 'Chrome DevTools port' + diagnostics());
    const target = await waitFor(async () => (await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()).find(x => x.type === 'page'), 15000, 'page target');
    cdp = new CDP(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    /* Log.enable replays what was logged before we attached, so errors from
       the initial load are counted too. */
    await cdp.send('Log.enable');
    /* Page.setDownloadBehavior is deprecated; newer Chrome builds may only
       accept the Browser-domain form. */
    try { await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads }); }
    catch (e) { await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads }); }
    const evaluate = async expr => {
      const r = await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.exceptionDetails).slice(0, 800));
      return r.result.value;
    };
    const shot = async (name) => {
      const r = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      fs.writeFileSync(path.join(OUT, name), Buffer.from(r.data, 'base64'));
    };
    await waitFor(() => evaluate("document.readyState==='complete'&&!!window.SF328_READY"), 20000, 'SF328 scripts');
    await evaluate('window.SF328_READY');
    const value = {};
    /* The demo is the release plus a seed; the seed has to have run, and
       landed on the dashboard, before anything else is clicked. */
    const isDemo = /_DEMO\.HTM$/i.test(build);
    if (isDemo) {
      value.demoSeeded = await evaluate('window.SF328_DEMO_DONE');
      value.demoCards = await waitFor(() => evaluate("document.querySelectorAll('#dashCards .dcard').length>=4&&document.querySelectorAll('#dashCards .dcard').length"), 8000, 'the seeded dashboard');
      value.demoBanner = await evaluate("!!document.getElementById('demoBanner')");
    }

    Object.assign(value, await evaluate(`(async function(){
      const o={};
      o.release=document.title; o.label=document.getElementById('relLabel').textContent;
      o.idb=DB.ls!==true&&!!DB.db;
      o.subtle=window.isSecureContext===true&&!!(window.crypto&&crypto.subtle);
      o.sha=await sha256Hex(new TextEncoder().encode('abc'));
      return o;
    })()`));
    await shot(isDemo ? 'smoke-demo-1-dashboard.png' : 'smoke-1-dashboard.png');

    /* Fill a record through the UI the way a person would. */
    Object.assign(value, await evaluate(`(async function(){
      const o={}, sleep=ms=>new Promise(r=>setTimeout(r,ms));
      const until=async(fn,ms)=>{const end=Date.now()+(ms||8000);while(Date.now()<end){try{const v=fn();if(v)return v;}catch(e){}await sleep(25);}return null;};
      const fire=(el,t)=>el.dispatchEvent(new Event(t,{bubbles:true}));
      const type=(id,v)=>{const el=document.getElementById(id);el.value=v;fire(el,'input');fire(el,'change');};
      document.getElementById('btnNew').click();
      o.formOpen=!!(await until(()=>!document.getElementById('formView').classList.contains('hidden')&&document.getElementById('f-org-legalName')));
      type('f-org-legalName','Example Systems LLC'); type('f-org-cage','1EXM5'); type('f-org-address','100 Example Way\\nSpringfield, VA 22150');
      type('f-submission-reason','initial');
      document.querySelector('#stepNav [data-step="own"]').click();
      document.getElementById('f-answers-1-no').click();
      document.querySelector('[data-act="addrow"][data-list="owners"]').click();
      const id=CUR.owners[0].id;
      type('l-'+id+'-name','Northwind Holdings GmbH'); type('l-'+id+'-country','Germany'); type('l-'+id+'-pctEquity','12'); type('l-'+id+'-pctVoting','12');
      o.q1Flagged=Array.from(document.querySelectorAll('#checkPanel .find')).some(f=>f.getAttribute('data-rule')==='Q1-01');
      window.scrollTo(0,0);
      return o;
    })()`));
    await pause(300);
    await shot('smoke-2-form-crosscheck.png');

    Object.assign(value, await evaluate(`(async function(){
      const o={};
      document.getElementById('f-answers-1-yes').click();
      o.q1Cleared=!Array.from(document.querySelectorAll('#checkPanel .find')).some(f=>f.getAttribute('data-rule')==='Q1-01');
      document.querySelector('#stepNav [data-step="review"]').click();
      window.scrollTo(0,0);
      return o;
    })()`));
    await pause(300);
    await shot('smoke-3-review.png');

    /* Export through the button. The record still has errors, so the tool
       asks first; answer with the dialog's own button, not a stub. */
    await evaluate(`window.__lastDownload=null; document.querySelector('#reviewStep [data-act="export"]').click(); true`);
    await waitFor(() => evaluate(`!!document.querySelector('.modal .btn.primary')`), 5000, 'the draft question');
    await shot('smoke-4-draft-question.png');
    await evaluate(`document.querySelector('.modal .btn.primary').click(); true`);
    const dl = await waitFor(() => evaluate(`window.__lastDownload&&{name:window.__lastDownload.name,b64:(function(u){var s='';for(var j=0;j<u.length;j+=8192)s+=String.fromCharCode.apply(null,u.subarray(j,j+8192));return btoa(s);})(window.__lastDownload.bytes)}`), 30000, 'export');
    const file = await waitFor(() => { const f = path.join(downloads, dl.name); return fs.existsSync(f) && fs.statSync(f).size > 0 && f; }, 15000, 'the downloaded file ' + dl.name);
    await pause(300);
    const onDisk = fs.readFileSync(file);
    value.download = dl.name;
    value.downloadOk = onDisk.equals(Buffer.from(dl.b64, 'base64')) && onDisk.slice(0, 5).toString() === '%PDF-';
    fs.writeFileSync(path.join(OUT, 'smoke-export.pdf'), onDisk);
    Object.assign(value, await evaluate(`(async function(){
      const xml=await SF328XFA.readXfaDatasets(PDFLib,window.__lastDownload.bytes);
      const d=new DOMParser().parseFromString(xml,'application/xml'), g=n=>{const e=d.getElementsByTagName(n)[0];return e?e.textContent:null;};
      return {pdfAnswersOk:g('yes1a')==='1'&&g('no1a')==='0'&&g('yes2')==='0', pdfNameOk:g('ContractorName')==='Example Systems LLC'};
    })()`));

    /* Last: prove the CSP, not the code, is what stops the network. */
    const before = cdp.events.filter(e => e.method === 'Log.entryAdded' && e.params.entry.level === 'error').map(e => e.params.entry.text);
    Object.assign(value, await evaluate(`(async function(){
      const seen=[]; document.addEventListener('securitypolicyviolation',e=>seen.push(e.violatedDirective));
      let blocked=false; try{ await fetch('https://example.com/'); }catch(e){ blocked=true; }
      await new Promise(r=>setTimeout(r,200));
      return {fetchBlocked:blocked, cspDirective:seen.join(',')};
    })()`));
    value.loadErrors = before;
    const exceptions = cdp.events.filter(x => x.method === 'Runtime.exceptionThrown');
    const consoleErrors = cdp.events.filter(x => x.method === 'Runtime.consoleAPICalled' && x.params.type === 'error');

    const fileRelease = (path.basename(build).match(/_v(\d+\.\d+\.\d+)(?:_DEMO)?\.HTM$/i) || [])[1];
    value.releaseOk = !!fileRelease && value.release === 'SF328 Interactive v' + fileRelease && value.label === 'v' + fileRelease;
    const checks = {
      releaseOk: value.releaseOk, idb: value.idb, subtle: value.subtle,
      sha: value.sha === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
      formOpen: value.formOpen, q1Flagged: value.q1Flagged, q1Cleared: value.q1Cleared,
      downloadOk: value.downloadOk, draftName: /_DRAFT\.pdf$/.test(value.download || ''),
      pdfAnswersOk: value.pdfAnswersOk, pdfNameOk: value.pdfNameOk,
      fetchBlocked: value.fetchBlocked, cspConnect: /connect-src/.test(value.cspDirective || ''),
      noLoadErrors: value.loadErrors.length === 0, noExceptions: exceptions.length === 0, noConsoleErrors: consoleErrors.length === 0
    };
    if (isDemo) Object.assign(checks, { demoSeeded: value.demoSeeded === 4, demoCards: value.demoCards === 4, demoBanner: value.demoBanner === true });
    const bad = Object.keys(checks).filter(k => checks[k] !== true);
    if (bad.length) throw new Error('live assertions failed: ' + bad.join(', ') + '\n' + JSON.stringify({ value, exceptions: exceptions.map(e => e.params.exceptionDetails), consoleErrors: consoleErrors.map(e => e.params.args) }, null, 1).slice(0, 4000));
    console.log('LIVE BROWSER: PASS ' + Object.keys(checks).length + ' checks  ' + JSON.stringify({ release: value.release, download: value.download, sha256: crypto.createHash('sha256').update(onDisk).digest('hex') }));
  } finally {
    if (cdp) cdp.close();
    child.kill();
    await pause(300);
    /* Only ever the exact mkdtemp result above, never a caller-provided path. */
    if (path.dirname(profile) === path.resolve(os.tmpdir()) && path.basename(profile).startsWith('sf328-browser-')) {
      try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); }
      catch (err) { console.warn('Temporary browser profile is still locked: ' + profile); }
    }
  }
})().catch(err => { console.error('LIVE BROWSER: FAIL ' + (err && err.stack || err)); process.exit(1); });
