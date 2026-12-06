/* SF328 Interactive — regression suite.
   Loads the built single-file release in jsdom with a real IndexedDB
   implementation and drives it the way a user does: clicks, typing,
   radio buttons, the export button. Data-layer calls are used only where
   the UI would add nothing but noise (one rule at a time, hashing).

   Usage:  node sf328_regression.js [path/to/SF328_Interactive_vX.Y.Z.HTM]
   Prints BUILD_SHA256 and a final "PASS n   FAIL n" line; exit code 1 on
   any failure. make_build_facts.py reads both lines from TEST_RESULT.txt.
   Writes .test_out/sf328_full.pdf and sf328_statement2.pdf for
   pdf_content_regression.py, which reads them with a different parser. */
'use strict';
const fs=require('fs'); const path=require('path'); const zlib=require('zlib'); const crypto=require('crypto');
const {JSDOM,VirtualConsole}=require('jsdom');
let _fdb=null; try{ _fdb=require('fake-indexeddb'); }catch(e){}

const HERE=__dirname;
function newestBuild(){
  const ver=n=>n.match(/v(\d+)\.(\d+)\.(\d+)\.HTM$/).slice(1).map(Number);
  const all=fs.readdirSync(HERE).filter(n=>/^SF328_Interactive_v\d+\.\d+\.\d+\.HTM$/.test(n))
    .sort((a,b)=>{const x=ver(a),y=ver(b);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2];});
  if(!all.length) throw new Error('no SF328_Interactive_v*.HTM next to this script; run build_release.py');
  return path.join(HERE,all[all.length-1]);
}
const FILE=process.argv[2]?path.resolve(process.argv[2]):newestBuild();
const HTML=fs.readFileSync(FILE,'utf8');
const OUT=path.join(HERE,'.test_out'); fs.mkdirSync(OUT,{recursive:true});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
console.log('BUILD '+path.basename(FILE));
console.log('BUILD_SHA256 '+sha(fs.readFileSync(FILE)));

/* jsdom ships no IndexedDB and only stubs of Web Crypto. Both have to be in
   place BEFORE the page scripts run: the store picks its backend at load, and
   injecting afterwards would leave the real path untested. */
function makeDom(){
  return new JSDOM(HTML,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',virtualConsole:new VirtualConsole(),
    beforeParse(win){
      try{ Object.defineProperty(win,'crypto',{value:crypto.webcrypto,configurable:true}); }catch(e){}
      win.TextEncoder=TextEncoder; win.TextDecoder=TextDecoder;
      if(win.Blob&&!win.Blob.prototype.text) win.Blob.prototype.text=function(){ const b=this; return new Promise((res,rej)=>{ const r=new win.FileReader(); r.onload=()=>res(r.result); r.onerror=()=>rej(r.error); r.readAsText(b); }); };
      if(!_fdb){ console.log('  NOTE  fake-indexeddb unavailable — running on the localStorage fallback'); return; }
      win.indexedDB=_fdb.indexedDB; win.IDBKeyRange=_fdb.IDBKeyRange;
    }});
}
const dom=makeDom(); const w=dom.window; const D=w.document;
const E=s=>w.eval(s);
const J=s=>JSON.parse(E('JSON.stringify('+s+')'));
let pass=0,fail=0; const failures=[];
const ok=(n,r)=>{ if(r===true){pass++;console.log('  PASS  '+n);} else {fail++;failures.push(n);console.log('  FAIL  '+n+'  -> '+JSON.stringify(r));} };
const t=(n,f)=>{ try{ ok(n,f()); }catch(e){ fail++; failures.push(n); console.log('  THROW '+n+'  -> '+(e&&e.stack||e)); } };
const ta=async(n,f,limit)=>{ let timer; try{ const r=await Promise.race([f(),new Promise((_,rej)=>{timer=setTimeout(()=>rej(new Error('exceeded '+((limit||30000)/1000)+'s')),limit||30000);})]); ok(n,r); }
  catch(e){ fail++; failures.push(n); console.log('  THROW '+n+'  -> '+(e&&e.stack||e)); } finally{ clearTimeout(timer); } };
const H=n=>console.log('\n### '+n);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const waitFor=async(fn,label,ms=8000)=>{ const end=Date.now()+ms; while(Date.now()<end){ const v=fn(); if(v) return v; await sleep(20); } throw new Error('timed out waiting for '+label); };

/* ── UI helpers: real events, so the app's own listeners do the work ── */
const $=s=>D.querySelector(s);
const byId=id=>{ const e=D.getElementById(id); if(!e) throw new Error('no #'+id); return e; };
const fire=(el,type)=>el.dispatchEvent(new w.Event(type,{bubbles:true}));
const typeIn=(id,v)=>{ const el=byId(id); el.value=v; fire(el,'input'); fire(el,'change'); };
const pick=(id,v)=>{ const el=byId(id); el.value=v; fire(el,'change'); };
const panelRules=()=>Array.from(D.querySelectorAll('#checkPanel .find')).map(f=>f.getAttribute('data-rule'));
const cur=()=>J('CUR');
const lastId=list=>E('CUR.'+list+'[CUR.'+list+'.length-1].id');

/* Local calendar dates, the same way the page computes "today". */
const iso=off=>{ const d=new Date(); d.setDate(d.getDate()+(off||0)); const p=n=>(n<10?'0':'')+n; return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); };
const ymd=s=>s.replace(/-/g,'');

/* A record that passes every error-level check. Each rule case below breaks
   exactly the thing its rule is about, so a rule that fires on the clean
   record shows up as a failure here rather than as noise in every case. */
const full=()=>({
  id:'full1',status:'draft',
  org:{legalName:'Example Systems LLC',cage:'1EXM5',address:'100 Example Way\nSpringfield, VA 22150',orgType:'Limited liability company',publiclyTraded:'No',fyEnd:'31 December',natureOfBusiness:'Engineering and software services',csa:'DCSA'},
  submission:{reason:'initial',consolidated:false,covered:[],priorDate:'',changeExplanation:'',annualUnchanged:false},
  answers:{'1':'yes','2':'no','3':'no','4':'yes','5':'yes','6':'no','7a':'no','7b':'no','8':'yes','9':'no'},
  explain:{'1':'Northwind Holdings GmbH acquired a minority stake in 2024.'},addressed:{},
  docs:[{id:'doc1',q:'4',title:'Operating Agreement of Example Systems LLC',date:iso(-600),covers:['4-a','4-c']}],
  owners:[{id:'own1',name:'Northwind Holdings GmbH',kind:'Company',country:'Germany',pctEquity:'12',pctVoting:'12',indirect:false,rights:true}],
  holdings:[],mgmtForeign:[],
  controls:[{id:'ctl1',person:'Northwind Holdings GmbH',title:'Class B member',citizenship:'Germany',authority:'Appoints one of five managers',basis:'Contract, side letter or investor rights',consent:'Alone'}],
  arrangements:[{id:'arr1',party:'Northwind Holdings GmbH',country:'Germany',address:'1 Hafenstrasse, Hamburg',nature:'Investor rights agreement, since 2024',pctIncome:'0',tech:'None'}],
  debts:[],
  financials:{years:[{id:'fy1',fy:'',assets:'',liabilities:''},{id:'fy2',fy:'',assets:'',liabilities:''},{id:'fy3',fy:'',assets:'',liabilities:''}],fewerYears:false,bankruptcy5y:''},
  revenue:{fiscalYear:'FY2025',totalForeignPct:'3',sources:[{id:'rev1',name:'Contoso Pty Ltd',country:'Australia',address:'5 George St, Sydney',pct:'3',nature:'Software licences'}]},
  individuals:[{id:'ind1',name:'Alex Doe',title:'Chief Technology Officer',citizenship:'United States',immigration:'',status:'Cleared (personnel security clearance)',
    foreignInterest:'Northwind Holdings GmbH',foreignAddress:'1 Hafenstrasse\nHamburg, Germany',business:'Investment holding company',details:'Board observer since 2024',
    relationship:'Minority investor',pctTime:'5',visits:'2',jobForeign:'Board observer; attends quarterly meetings',dutiesUS:'Leads engineering',natureUS:'',agent219:'No',agent219Detail:'',statementDate:iso(-5)}],
  remarks:{general:'Prepared for the initial facility clearance.',includeGenerated:true,includeTables:true},
  cert:{repName:'Jordan Smith',repTitle:'President',authority:true,address:'',dateCertified:iso(-5),witnessName:'Casey Lee',witnessDate:iso(-5),govRepName:'Morgan Gray'}
});
const person2={id:'ind2',name:'Sam Roe',title:'Director',citizenship:'United States',immigration:'',status:'Cleared (personnel security clearance)',foreignInterest:'Fabrikam KK',
  foreignAddress:'2-1 Marunouchi, Tokyo',business:'Precision optics',details:'Paid adviser since 2023',relationship:'Supplier of lenses',pctTime:'10',visits:'1',jobForeign:'Technical adviser',dutiesUS:'Board director',agent219:'No',statementDate:iso(-5)};
const findings=r=>J('validate(normalizeRecord('+JSON.stringify(r)+'))');
const errorsOf=r=>findings(r).filter(f=>f.sev==='error').map(f=>f.rule+': '+f.msg);
const mut=fn=>{ const r=full(); fn(r); return r; };

/* Page-side helpers for reading a PDF back. They run inside the page so
   pdf-lib sees its own realm's Uint8Array. */
function installHelpers(){
  E(`window.__b64=function(u8){ var s=''; for(var j=0;j<u8.length;j+=8192) s+=String.fromCharCode.apply(null,u8.subarray(j,j+8192)); return btoa(s); };
  window.__packets=async function(bytes){
    var P=PDFLib, d=await P.PDFDocument.load(bytes,{updateMetadata:false});
    var acro=d.catalog.lookup(P.PDFName.of('AcroForm'),P.PDFDict), xfa=acro.lookup(P.PDFName.of('XFA'),P.PDFArray), out=[];
    for(var i=0;i+1<xfa.size();i+=2){ var s=d.context.lookup(xfa.get(i+1)), f=s.dict.get(P.PDFName.of('Filter'));
      out.push({name:String(xfa.get(i)),filter:f?String(f):'',b64:__b64(s.getContents?s.getContents():s.contents)}); }
    return {packets:out,perms:!!d.catalog.get(P.PDFName.of('Perms')),needsRendering:String(acro.get(P.PDFName.of('NeedsRendering'))||''),
      encrypted:!!d.context.trailerInfo.Encrypt,pages:d.getPageCount()};
  };`);
}
const decodePacket=p=>{ let b=Buffer.from(p.b64,'base64'); if(/FlateDecode/.test(p.filter)) b=zlib.inflateSync(b); return b; };
const xmlDoc=xml=>new w.DOMParser().parseFromString(xml,'application/xml');
const xv=(xml,tag)=>{ const e=xmlDoc(xml).getElementsByTagName(tag)[0]; return e?e.textContent:null; };
const shape=xml=>{ const doc=xmlDoc(xml); if(doc.getElementsByTagName('parsererror').length) return null; const out=[];
  (function walk(n,d){ Array.from(n.children).forEach(c=>{ out.push(d+':'+c.nodeName+(c.getAttribute('xfa:dataNode')?'['+c.getAttribute('xfa:dataNode')+']':'')); walk(c,d+1); }); })(doc,0); return out; };
async function packets(bytesExpr){ const p=await E('__packets('+bytesExpr+')'); return JSON.parse(JSON.stringify(p)); }
async function exportViaButton(selector){
  E('window.__lastDownload=null');
  const b=$(selector); if(!b) throw new Error('no button '+selector); b.click();
  return await waitFor(()=>E('window.__lastDownload'),'the download',30000);
}
async function openFull(r){ await E('storePut(normalizeRecord('+JSON.stringify(r)+'))'); await E('openRecord('+JSON.stringify(r.id)+')'); }

(async()=>{
try{
await E('window.SF328_READY');
installHelpers();
const realConfirm=E('window.uiConfirm'), realPrompt=E('window.uiPrompt');
E("window.__CONFIRM=true;window.__CONFIRM_LOG=[];window.uiConfirm=async function(m){window.__CONFIRM_LOG.push(String(m));return window.__CONFIRM;};");
E("window.__PROMPT=null;window.uiPrompt=async function(m,o){return window.__PROMPT;};");

H('1. The shipped file');
const blocks=[...HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const appJs=blocks.slice(1).join('\n');
t('three script blocks: pdf-lib, XFA core, application', ()=>blocks.length===3||blocks.length);
t('pdf-lib block is byte-identical to the pinned vendored copy', ()=>sha(Buffer.from(blocks[0],'utf8'))==='1cd7d1f51f15de482b8e9cb7712539632a0ddefc289aa93fea9f2b145f78c9fb');
t('CSP blocks every network channel and allows no eval', ()=>{ const m=HTML.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/); if(!m) return 'no CSP';
  const c=m[1]; return ["default-src 'none'","connect-src 'none'","form-action 'none'","base-uri 'none'","object-src 'none'","frame-src 'none'"].every(x=>c.includes(x))&&!c.includes('unsafe-eval')||c; });
t('application code has no network API', ()=>{ const hit=appJs.match(/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|importScripts|navigator\.serviceWorker/); return !hit||hit[0]; });
t('application code has no eval or Function constructor', ()=>{ const hit=appJs.match(/\beval\s*\(|new\s+Function\s*\(/); return !hit||hit[0]; });
t('the only URL in application code is the XFA data namespace', ()=>{ const u=[...new Set(appJs.match(/https?:\/\/[^\s'"<>]+/g)||[])]; return (u.length===1&&u[0]==='http://www.xfa.org/schema/xfa-data/1.0/')||u; });
t('markers were all replaced', ()=>!/@@[A-Z0-9_]+@@/.test(HTML)||HTML.match(/@@[A-Z0-9_]+@@/)[0]);
t('RELEASE_VERSION agrees with the file name, title and header', ()=>{ const v=E('RELEASE_VERSION'); return path.basename(FILE)===('SF328_Interactive_v'+v+'.HTM')&&D.title==='SF328 Interactive v'+v&&byId('relLabel').textContent==='v'+v||v; });
t('embedded official form decodes to the pinned unlocked base', ()=>{ const b=Buffer.from(E('SF328_XFA_B64'),'base64');
  return sha(b)==='6d32c58fdcaf0d9ae857a6621d84ec8a2aa107bc8a5ac1d82c1df385779b9c9e'&&b.slice(0,8).toString()==='%PDF-1.7'||sha(b); });
t('storage is the real IndexedDB path, not the fallback', ()=>E('DB.ls')===false&&!!E('DB.db'));

H('2. Rule table');
const RULES=J('RULES.map(function(r){return {id:r.id,sev:r.sev,area:r.area,title:r.title,why:r.why,ref:r.ref};})');
t('rule ids are unique', ()=>new Set(RULES.map(r=>r.id)).size===RULES.length||RULES.length);
t('every rule has a severity, title, reason and authority', ()=>{ const bad=RULES.filter(r=>['error','warn','info'].indexOf(r.sev)<0||!r.title||!r.why||!r.ref); return !bad.length||bad.map(r=>r.id); });
t('no rule throws on a blank record', ()=>{ const f=J('validate(blankRecord())'); const x=f.filter(z=>/exception/.test(z.key)); return !x.length||x.map(z=>z.rule+': '+z.msg); });
t('the clean fixture has no errors', ()=>{ const e=errorsOf(full()); return !e.length||e; });
t('a blank record shows every question unanswered', ()=>J('validate(blankRecord())').filter(f=>f.rule==='ANS-01').length===10);

/* One case per rule: a minimal change to the clean record that the rule
   exists to catch. The coverage test derives its list from RULES, so a new
   rule without a case fails here instead of going untested. */
const CASES={
 'ORG-01':r=>{r.org.legalName='';},
 'ORG-02':r=>{r.org.address='';r.cert.address='';},
 'ORG-03':r=>{r.org.cage='';},
 'ORG-04':r=>{r.org.cage='12AB';},
 'ORG-05':r=>{r.org.orgType='';},
 'ORG-06':r=>{r.org.natureOfBusiness='';},
 'SUB-01':r=>{r.submission.reason='';},
 'SUB-02':r=>{r.submission.reason='material';r.submission.priorDate=iso(-300);},
 'SUB-03':r=>{r.submission.reason='material';r.submission.changeExplanation='New investor.';},
 'SUB-04':r=>{r.submission.consolidated=true;},
 'SUB-05':r=>{r.submission.reason='annual';r.submission.priorDate=iso(-360);},
 'ANS-01':r=>{delete r.answers['9'];},
 'ANS-02':r=>{r.answers['9']='unsure';},
 'ANS-03':r=>{r.answers['9']='yes';},
 'ANS-04':r=>{},
 'ANS-05':r=>{r.docs=[];},
 'DOC-01':r=>{r.docs[0].date='';},
 'DOC-02':r=>{r.docs.push({id:'doc2',q:'1',title:'Cap table',date:iso(-30),covers:[]});},
 'DATA-01':r=>{r.owners[0].pctEquity='twelve';},
 'DATE-01':r=>{r.cert.dateCertified=iso(2);r.cert.witnessDate=iso(2);},
 'FIT-01':r=>{r.cert.repTitle='Chief Executive Officer and Managing Member of the Board of Managers of Example Systems LLC and of each of its subsidiaries';},
 'Q1-01':r=>{r.answers['1']='no';},
 'Q1-02':r=>{r.answers['1']='no';r.owners=[{id:'g1',name:'A GmbH',kind:'Company',country:'Germany',pctEquity:'3',pctVoting:'3'},{id:'g2',name:'B AG',kind:'Company',country:' germany ',pctEquity:'3',pctVoting:'3'}];},
 'Q1-03':r=>{r.owners=[];},
 'Q1-04':r=>{r.owners.push({id:'own2',name:'Other Ltd',kind:'Company',country:'Japan',pctEquity:'95',pctVoting:'95'});},
 'Q1-05':r=>{r.owners.push({id:'own3',name:'Domestic Inc',kind:'Company',country:'United States',pctEquity:'5',pctVoting:'5'});},
 'Q1-06':r=>{r.owners[0].kind='Fund';},
 'Q2-01':r=>{r.holdings=[{id:'h1',name:'Lux Sub SARL',country:'Luxembourg',pct:'15'}];},
 'Q2-02':r=>{r.holdings=[{id:'h1',name:'JV GmbH',country:'Germany',pct:'5',jv:true,techShare:true}];r.answers['5']='no';},
 'Q2-03':r=>{r.answers['2']='yes';},
 'Q2-04':r=>{r.holdings=[{id:'h1',name:'Lux Sub SARL',country:'Luxembourg',pct:'15'}];r.answers['2']='yes';r.answers['5']='no';},
 'Q2-05':r=>{r.holdings=[{id:'h1',name:'JV GmbH',country:'Germany',pct:'50',jv:true}];r.answers['2']='yes';},
 'Q3-01':r=>{r.mgmtForeign=[{id:'m1',name:'Pat Roe',citizenship:'Canada',status:'Excluded from classified access'}];},
 'Q3-02':r=>{r.answers['3']='yes';r.mgmtForeign=[{id:'m1',name:'Pat Roe',citizenship:'Canada'}];},
 'Q3-03':r=>{r.answers['3']='yes';r.explain['3']='See board minutes.';},
 'Q3-04':r=>{r.answers['3']='yes';r.answers['4']='no';r.mgmtForeign=[{id:'m1',name:'Pat Roe',citizenship:'Canada',status:'Excluded from classified access'}];},
 'Q3-05':r=>{r.individuals[0].citizenship='France';r.individuals[0].immigration='Permanent resident';},
 'Q3-06':r=>{r.answers['3']='yes';r.mgmtForeign=[{id:'m1',name:'Pat Roe',citizenship:'US',status:'Cleared (personnel security clearance)'}];},
 'Q4-01':r=>{r.answers['4']='no';},
 'Q4-02':r=>{r.answers['4']='no';r.controls=[];},
 'Q4-03':r=>{r.answers['4']='no';r.controls=[];r.owners[0].rights=false;r.owners[0].pctVoting='51';},
 'Q4-04':r=>{r.answers['4']='no';r.controls=[];r.owners[0].rights=false;r.answers['6']='yes';r.debts=[{id:'d1',creditor:'Bank AG',country:'Germany',kind:'Financial institution',amount:'1000',collateral:'None',controlCovenant:true}];},
 'Q4-05':r=>{r.controls=[];},
 'Q5-01':r=>{r.answers['5']='no';},
 'Q5-02':r=>{r.arrangements[0].usgSupplier=true;r.arrangements[0].address='';},
 'Q5-03':r=>{r.answers['5']='no';r.arrangements=[];},
 'Q5-04':r=>{r.answers['5']='no';r.arrangements=[];r.revenue.sources=[];r.revenue.totalForeignPct='0';r.answers['6']='yes';r.debts=[{id:'d1',creditor:'Bank AG',country:'Germany',kind:'Financial institution',amount:'1000',collateral:'None'}];},
 'Q5-05':r=>{r.arrangements=[];},
 'Q5-06':r=>{r.arrangements[0].exportCtl=true;},
 'Q5-07':r=>{r.arrangements=Array.from({length:10},(_,i)=>({id:'s'+i,party:'Vendor '+i,country:'Canada',address:'x',nature:'Office supplies',pctIncome:'1',tech:'None'}));},
 'Q6-01':r=>{r.debts=[{id:'d1',creditor:'Bank AG',country:'Germany',kind:'Financial institution',amount:'1000',collateral:'None'}];},
 'Q6-02':r=>{r.answers['6']='yes';r.debts=[{id:'d1',creditor:'Bank AG',country:'Germany',kind:'Financial institution',amount:'1000',collateral:'None'}];r.financials.bankruptcy5y='No';},
 'Q6-03':r=>{r.answers['6']='yes';r.debts=[{id:'d1',creditor:'Bank AG',country:'Germany',kind:'Financial institution',amount:'1000',collateral:'None'}];},
 'Q6-04':r=>{r.answers['6']='yes';r.debts=[{id:'d1',creditor:'Bank AG',country:'Germany',kind:'Financial institution',amount:'1000',collateral:'None',convertible:true}];},
 'Q6-05':r=>{r.answers['6']='yes';r.debts=[{id:'d1',creditor:'Bank AG',country:'Germany',kind:'Financial institution',amount:'1000',collateral:'None',inDefault:true}];},
 'Q6-06':r=>{r.answers['6']='yes';},
 'Q6-07':r=>{},
 'Q7-01':r=>{r.revenue.sources[0].pct='6';r.revenue.totalForeignPct='6';},
 'Q7-02':r=>{r.answers['7a']='yes';},
 'Q7-03':r=>{r.revenue.totalForeignPct='20';},
 'Q7-04':r=>{r.answers['7b']='yes';r.revenue.totalForeignPct='10';},
 'Q7-05':r=>{r.revenue.totalForeignPct='2';},
 'Q7-06':r=>{r.revenue.fiscalYear='';},
 'Q8-01':r=>{r.answers['8']='no';},
 'Q8-02':r=>{r.individuals=[];},
 'Q8-03':r=>{r.individuals[0].business='';},
 'Q8-04':r=>{r.individuals[0].status='';},
 'Q8-05':r=>{r.individuals.push(person2);},
 'Q9-01':r=>{r.answers['9']='yes';},
 'Q9-02':r=>{r.individuals[0].agent219='Yes';r.individuals[0].agent219Detail='Registered 2019.';},
 'Q9-03':r=>{r.answers['9']='yes';r.explain['9']='Registered agent.';r.individuals[0].agent219='Yes';},
 'CERT-01':r=>{r.cert.repName='';},
 'CERT-02':r=>{r.cert.authority=false;},
 'CERT-03':r=>{r.cert.witnessName='';},
 'CERT-04':r=>{r.cert.witnessName=' jordan  SMITH ';},
 'CERT-05':r=>{r.cert.govRepName='Casey Lee';},
 'CERT-06':r=>{r.cert.witnessDate=iso(-6);}
};
H('3. Every rule fires on the case it exists for');
t('every rule has a case, and every case names a rule', ()=>{ const ids=RULES.map(r=>r.id); const missing=ids.filter(i=>!CASES[i]); const extra=Object.keys(CASES).filter(i=>ids.indexOf(i)<0);
  return (!missing.length&&!extra.length)||{missing,extra}; });
for(const id of Object.keys(CASES)){
  t(id+' fires', ()=>{ const f=findings(mut(CASES[id])); return f.some(x=>x.rule===id)||f.map(x=>x.rule).join(','); });
}

H('4. Boundaries and false-positive traps');
t('4.99% foreign owner does not force Question 1', ()=>!findings(mut(r=>{r.answers['1']='no';r.owners[0].pctEquity='4.99';r.owners[0].pctVoting='4.99';})).some(f=>f.rule==='Q1-01'));
t('exactly 5% foreign owner forces Question 1', ()=>findings(mut(r=>{r.answers['1']='no';r.owners[0].pctEquity='5';r.owners[0].pctVoting='0';})).some(f=>f.rule==='Q1-01'));
t('a percent sign and spaces still read as a number', ()=>findings(mut(r=>{r.answers['1']='no';r.owners[0].pctEquity=' 7.5 % ';r.owners[0].pctVoting='';})).some(f=>f.rule==='Q1-01'&&/7\.5%/.test(f.msg)));
t('owners from different countries are not added together', ()=>!findings(mut(r=>{r.answers['1']='no';r.owners=[{id:'a',name:'A',country:'Germany',pctEquity:'3'},{id:'b',name:'B',country:'France',pctEquity:'3'}];})).some(f=>f.rule==='Q1-02'));
t('a dual national with U.S. citizenship is not a foreign manager', ()=>!findings(mut(r=>{r.mgmtForeign=[{id:'m',name:'Dual',citizenship:'US/UK',status:'Cleared (personnel security clearance)'}];})).some(f=>f.rule==='Q3-01'));
t('citizenship reading', ()=>E("isUS('')")===false&&E("isUS('United States')")===true&&E("isUS('U.S.A.')")===true&&E("isUS('Russia')")===false&&E("isUS('Australia')")===false&&E("isUS('Canada and US')")===true);
t('exactly 50% of the vote is not a majority', ()=>!findings(mut(r=>{r.answers['4']='no';r.controls=[];r.owners[0].rights=false;r.owners[0].pctVoting='50';})).some(f=>f.rule==='Q4-03'));
t('a 10% holding forces Question 2', ()=>findings(mut(r=>{r.holdings=[{id:'h',name:'X',pct:'10'}];})).some(f=>f.rule==='Q2-01'));
t('a single source of exactly 5% forces 7a', ()=>findings(mut(r=>{r.revenue.sources[0].pct='5';r.revenue.totalForeignPct='5';})).some(f=>f.rule==='Q7-01'));
t('15% in aggregate forces 7b even with no total typed', ()=>findings(mut(r=>{r.revenue.totalForeignPct='';r.revenue.sources=[1,2,3,4].map(i=>({id:'s'+i,name:'S'+i,country:'Canada',address:'x',pct:'4',nature:'x'}));})).some(f=>f.rule==='Q7-03'));
t('a reviewed warning stops counting but stays listed', ()=>{ const r=mut(x=>{x.cert.witnessName='';}); r.dismissed={'CERT-03|':{note:'Witness named at signing'}};
  const f=findings(r).find(x=>x.rule==='CERT-03'); const tl=J('tally(validate(normalizeRecord('+JSON.stringify(r)+')))'); return !!f&&f.reviewed===true&&tl.reviewed>=1||{f,tl}; });
t('errors cannot be marked reviewed', ()=>{ const r=mut(x=>{x.org.legalName='';}); r.dismissed={'ORG-01|':{note:'no'}}; const f=findings(r).find(x=>x.rule==='ORG-01'); return f.reviewed===false; });

H('5. Remarks');
const R=r=>E('composeRemarks(normalizeRecord('+JSON.stringify(r)+'))');
t('preparer text comes first, unchanged', ()=>R(full()).indexOf('Prepared for the initial facility clearance.')===0);
t('a Yes prints its explanation and its table', ()=>{ const s=R(full()); return s.includes('QUESTION 1 – YES.\nNorthwind Holdings GmbH acquired a minority stake in 2024.\nForeign owners:\n(1) Northwind Holdings GmbH; Company; Germany – 12% equity; 12% voting; has board, veto or appointment rights.')||s; });
t('a No with nothing to say is left out', ()=>{ const s=R(full()); return !s.includes('QUESTION 2')&&!s.includes('QUESTION 6')&&!s.includes('QUESTION 9')||s; });
t('Question 4 prints on a No (any response)', ()=>R(mut(r=>{r.answers['4']='no';r.controls=[];})).includes('QUESTION 4 – NO.'));
t('Question 7 prints both parts and the overall share', ()=>{ const s=R(full()); return s.includes('QUESTION 7 – (a) NO; (b) NO.\nFiscal year: FY2025; share of revenue and net income from foreign sources: 3%.')&&s.includes('No single foreign source provided 5% or more.')||s; });
t('supporting documents print with name and date', ()=>R(full()).includes('Supporting documents: 1. Operating Agreement of Example Systems LLC, dated '+iso(-600)+'.'));
t('questions print in form order', ()=>{ const s=R(full()); const p=['QUESTION 1','QUESTION 4','QUESTION 5','QUESTION 7','QUESTION 8'].map(x=>s.indexOf(x)); return p.every((v,i)=>v>=0&&(i===0||v>p[i-1]))||p; });
t('a material change is stated before the questions', ()=>{ const s=R(mut(r=>{r.submission.reason='material';r.submission.priorDate='2025-05-01';r.submission.changeExplanation='A German investor bought 12%.';}));
  return s.indexOf('MATERIAL CHANGE since the SF 328 dated 2025-05-01: A German investor bought 12%.')>0&&s.indexOf('MATERIAL CHANGE')<s.indexOf('QUESTION 1')||s; });
t('a consolidated form names what it covers', ()=>R(mut(r=>{r.submission.consolidated=true;r.submission.covered=[{id:'c',name:'Example Labs',cage:'2exm6',relation:'Subsidiary'}];})).includes('CONSOLIDATED SF 328 covering: Example Labs (CAGE 2EXM6), subsidiary.'));
t('turning statements off leaves only the preparer text', ()=>R(mut(r=>{r.remarks.includeGenerated=false;}))==='Prepared for the initial facility clearance.');
t('turning tables off keeps explanations but drops rows', ()=>{ const s=R(mut(r=>{r.remarks.includeTables=false;})); return s.includes('Northwind Holdings GmbH acquired')&&!s.includes('Foreign owners:')||s; });

H('6. The form, driven through the UI');
await ta('New SF 328 opens a form and stores a record', async()=>{ byId('btnNew').click(); await waitFor(()=>!byId('formView').classList.contains('hidden'),'form view');
  const all=await E('storeAll()'); return all.length===1&&E('CUR.id')===all[0].id||all.length; });
await ta('typing the legal name updates the record, the title and storage', async()=>{ typeIn('f-org-legalName','Acme Widgets Inc'); await E('flushSave()');
  const s=await E('storeGet(CUR.id)'); return byId('recTitle').textContent==='Acme Widgets Inc'&&s.org.legalName==='Acme Widgets Inc'||byId('recTitle').textContent; });
t('the step buttons switch sections', ()=>{ $('#stepNav [data-step="own"]').click(); return byId('step-own').classList.contains('active')&&!byId('step-org').classList.contains('active'); });
t('a blank form flags all ten answers', ()=>panelRules().filter(r=>r==='ANS-01').length===10);
t('choosing No for Question 1 records it', ()=>{ byId('f-answers-1-no').click(); return E("CUR.answers['1']")==='no'&&byId('q-1').classList.contains('st-no'); });
let ownId;
t('adding a foreign owner of 6% raises Q1-01 in the panel', ()=>{ $('[data-act="addrow"][data-list="owners"]').click(); ownId=lastId('owners');
  typeIn('l-'+ownId+'-name','Northwind Holdings GmbH'); typeIn('l-'+ownId+'-country','Germany'); typeIn('l-'+ownId+'-pctEquity','6');
  return panelRules().includes('Q1-01')||panelRules(); });
t('Go to it opens the right step and focuses the row', ()=>{ $('#stepNav [data-step="org"]').click(); const b=$('#checkPanel [data-go="row-'+ownId+'"]'); if(!b) return 'no go button';
  b.click(); return byId('step-own').classList.contains('active')&&!!D.activeElement&&D.activeElement.id.indexOf('l-'+ownId)===0||(D.activeElement&&D.activeElement.id); });
t('the step badge counts errors where they live', ()=>{ const b=byId('nb-own').textContent; return +b>=1||b; });
t('answering Yes clears Q1-01', ()=>{ byId('f-answers-1-yes').click(); return !panelRules().includes('Q1-01')&&E("CUR.answers['1']")==='yes'; });
t('the Question 1 explanation reaches the Remarks preview', ()=>{ typeIn('f-explain-1','Minority investor since 2024.'); return byId('remarksPreview').textContent.includes('QUESTION 1 – YES.\nMinority investor since 2024.'); });
t('ticking Addressed marks a supporting item covered', ()=>{ const before=byId('item-1-a').classList.contains('todo'); $('#item-1-a input[type=checkbox]').click();
  return before&&byId('item-1-a').classList.contains('ok')&&E("CUR.addressed['1-a']")===true; });
t('a joint venture reveals its own fields', ()=>{ $('[data-act="addrow"][data-list="holdings"]').click(); const id=lastId('holdings'); const had=!!D.getElementById('l-'+id+'-purpose');
  byId('l-'+id+'-jv').click(); return !had&&!!D.getElementById('l-'+id+'-purpose')&&!!D.getElementById('l-'+id+'-techShare')&&E('CUR.holdings[0].jv')===true; });
t('technology sharing with Question 5 No raises Q2-02', ()=>{ const id=E('CUR.holdings[0].id'); byId('l-'+id+'-techShare').click(); byId('f-answers-5-no').click(); return panelRules().includes('Q2-02'); });
t('the material-change box shows only for a material change', ()=>{ const box=()=>byId('f-submission-changeExplanation').closest('.field').classList.contains('hidden');
  pick('f-submission-reason','initial'); const a=box(); pick('f-submission-reason','material'); const b=box(); return a===true&&b===false&&E('CUR.submission.reason')==='material'; });
t('a supporting document for Question 4 clears the any-response error', ()=>{ byId('f-answers-4-no').click(); const has=()=>J('validate(CUR)').some(f=>f.rule==='ANS-05'&&/Governance excerpts/.test(f.msg)); const before=has();
  $('[data-act="adddoc"][data-q="4"]').click(); const id=E('CUR.docs[CUR.docs.length-1].id');
  typeIn('d-'+id+'-t','Bylaws'); typeIn('d-'+id+'-d',iso(-100)); $('[data-doccover="'+id+'"][value="4-a"]').click();
  return before&&!has()&&E('CUR.docs[0].covers[0]')==='4-a'; });
await ta('Mark reviewed keeps the note and writes the audit trail', async()=>{ const b=$('#checkPanel [data-act="review"]'); if(!b) return 'no warning to review'; const key=b.getAttribute('data-key');
  E("window.__PROMPT='Checked with counsel'"); b.click(); await waitFor(()=>E('CUR.dismissed['+JSON.stringify(key)+']'),'dismissal');
  return E('CUR.dismissed['+JSON.stringify(key)+'].note')==='Checked with counsel'&&E('CUR.audit[CUR.audit.length-1].action')==='Warning reviewed'; });
await ta('removing a filled row asks first, and Keep keeps it', async()=>{ const n=E('CUR.owners.length'); E('window.__CONFIRM=false'); $('[data-act="rmrow"][data-list="owners"]').click(); await sleep(50);
  const kept=E('CUR.owners.length')===n; E('window.__CONFIRM=true'); $('[data-act="rmrow"][data-list="owners"]').click(); await waitFor(()=>E('CUR.owners.length')===n-1,'row removal'); return kept; });
await ta('edits survive a fresh page load on the same database', async()=>{ await E('flushSave()'); const id=E('CUR.id'); const d2=makeDom(); try{ await d2.window.eval('window.SF328_READY');
  const r=await d2.window.eval('storeGet('+JSON.stringify(id)+')'); return r.org.legalName==='Acme Widgets Inc'&&r.answers['1']==='yes'&&r.explain['1']==='Minority investor since 2024.'||r.org.legalName; } finally{ d2.window.close(); } });

H('7. Official export');
await openFull(Object.assign(full(),{individuals:[full().individuals[0],person2]}));
const base=await packets('b64ToBytes(SF328_XFA_B64)');
let fullBytesB64='', fullXml='', outP={packets:[]};
await ta('Export button downloads the official SF 328 with no draft mark', async()=>{ const dl=await exportViaButton('#reviewStep [data-act="export"]');
  fullBytesB64=E('__b64(window.__lastDownload.bytes)'); fs.writeFileSync(path.join(OUT,'sf328_full.pdf'),Buffer.from(fullBytesB64,'base64'));
  outP=await packets('window.__lastDownload.bytes'); fullXml=decodePacket(outP.packets.find(p=>p.name==='(datasets)')).toString('utf8');
  return /^SF328_Example_Systems_LLC_1EXM5_\d{8}\.pdf$/.test(dl.name)&&dl.type==='application/pdf'||dl.name; });
t('the base form carries the usage-rights seal and the export does not', ()=>base.perms===true&&outP.perms===false);
t('the export asks Acrobat to lay the form out from the data', ()=>outP.needsRendering==='true'||outP.needsRendering);
t('the export is not encrypted', ()=>outP.encrypted===false);
t('the same XFA packets in the same order', ()=>JSON.stringify(outP.packets.map(p=>p.name))===JSON.stringify(base.packets.map(p=>p.name))||outP.packets.map(p=>p.name));
t('every packet except datasets is byte-identical to the official form', ()=>{ const diff=base.packets.filter(p=>p.name!=='(datasets)').filter(p=>{ const o=outP.packets.find(q=>q.name===p.name); return !o||!decodePacket(p).equals(decodePacket(o)); }).map(p=>p.name); return !diff.length||diff; });
t('the datasets packet is written uncompressed', ()=>outP.packets.find(p=>p.name==='(datasets)').filter==='');
t('the data has exactly the shape of the blank form’s own datasets packet', ()=>{ const want=shape(decodePacket(base.packets.find(p=>p.name==='(datasets)')).toString('utf8')), got=shape(fullXml);
  return !!got&&JSON.stringify(got)===JSON.stringify(want)||{want:want&&want.length,got:got&&got.length}; });
t('Yes and No land in the right boxes', ()=>{ const a=full().answers, map={'1':'1a','2':'2','3':'3','4':'4','5':'5','6':'6','7a':'7a','7b':'7b','8':'8','9':'9'};
  const bad=Object.keys(map).filter(k=>xv(fullXml,'yes'+map[k])!==(a[k]==='yes'?'1':'0')||xv(fullXml,'no'+map[k])!==(a[k]==='no'?'1':'0')); return !bad.length||bad; });
t('Remarks in the PDF are exactly what the preview showed', ()=>xv(fullXml,'SECTION23')===E('composeRemarks(CUR)')&&byId('remarksPreview').textContent===E('composeRemarks(CUR)'));
t('certification block', ()=>{ const c=['DateCertified','signedDate','ContractorName','NameTitleAuthContRep','Address'].map(k=>xv(fullXml,k));
  return JSON.stringify(c)===JSON.stringify([ymd(iso(-5)),ymd(iso(-5)),'Example Systems LLC','Jordan Smith, President','100 Example Way\nSpringfield, VA 22150'])||c; });
t('the first person’s statement fills pages 7 and 8', ()=>{ const v=['name','foreign','addressfor','percentage','average','registered','signed','legal','cage','nature'].map(k=>xv(fullXml,k));
  return JSON.stringify(v)===JSON.stringify(['Alex Doe','Northwind Holdings GmbH','1 Hafenstrasse\nHamburg, Germany','5%','2','No.',ymd(iso(-5)),'Example Systems LLC','1EXM5','Engineering and software services'])||v; });
t('the export is recorded with its SHA-256', ()=>{ const a=J('CUR.audit').filter(x=>x.action==='Exported official SF 328').pop(); return !!a&&a.detail.endsWith('SHA-256 '+sha(Buffer.from(fullBytesB64,'base64')))||a; });
await ta('the same record exports to the same bytes', async()=>E('(async function(){var a=await buildOfficialPdf(CUR),b=await buildOfficialPdf(CUR);return a.length===b.length&&a.every(function(v,i){return v===b[i];});})()'));
let stXml='';
await ta('a second person’s statement exports on its own', async()=>{ const dl=await exportViaButton('#reviewStep [data-act="stmt"][data-row="ind2"]');
  fs.writeFileSync(path.join(OUT,'sf328_statement2.pdf'),Buffer.from(E('__b64(window.__lastDownload.bytes)'),'base64'));
  stXml=decodePacket((await packets('window.__lastDownload.bytes')).packets.find(p=>p.name==='(datasets)')).toString('utf8');
  return /^SF328_Statement_Sam_Roe_Example_Systems_LLC_\d{8}\.pdf$/.test(dl.name)||dl.name; });
t('the statement export carries that person and nothing of the certificate', ()=>xv(stXml,'name')==='Sam Roe'&&xv(stXml,'foreign')==='Fabrikam KK'&&xv(stXml,'SECTION23')===''&&xv(stXml,'ContractorName')===''&&xv(stXml,'yes1a')==='0'&&xv(stXml,'no1a')==='0'&&xv(stXml,'legal')==='Example Systems LLC');
await ta('Not sure leaves both boxes empty', async()=>{ E("CUR.answers['9']='unsure'"); const xml=await E('(async function(){return SF328XFA.readXfaDatasets(PDFLib,await buildOfficialPdf(CUR));})()'); E("CUR.answers['9']='no'");
  return xv(xml,'yes9')==='0'&&xv(xml,'no9')==='0'; });
await ta('markup characters survive the round trip', async()=>{ const xml=await E("(async function(){var r=normalizeRecord(CUR);r.org.legalName='A&B <Holdings> \"Co\"';return SF328XFA.readXfaDatasets(PDFLib,await buildOfficialPdf(r));})()");
  return xml.includes('A&amp;B &lt;Holdings&gt; "Co"')&&xv(xml,'ContractorName')==='A&B <Holdings> "Co"'; });
t('control characters are dropped and line breaks kept', ()=>{ const xml=E("SF328XFA.buildXfaDatasets({remarks:'a\\u0001b\\r\\nc\\u000bd'})"); return xv(xml,'SECTION23')==='ab\ncd'&&shape(xml)!==null; });
await ta('an export with errors asks first, and Go back exports nothing', async()=>{ E("CUR.org.legalName=''"); E('window.__CONFIRM=false;window.__CONFIRM_LOG=[];window.__lastDownload=null');
  $('#reviewStep [data-act="export"]').click(); await waitFor(()=>E('window.__CONFIRM_LOG.length'),'the draft question'); await sleep(50);
  return E('window.__lastDownload')===null&&/error/.test(E('window.__CONFIRM_LOG[0]')); });
await ta('Export as draft marks the file name DRAFT', async()=>{ E('window.__CONFIRM=true'); const dl=await exportViaButton('#reviewStep [data-act="export"]'); E("CUR.org.legalName='Example Systems LLC'"); return /_DRAFT\.pdf$/.test(dl.name)||dl.name; });
t('every jump target in the panel exists in the form', ()=>{ const r=mut(x=>{x.org.legalName='';x.answers['9']='unsure';x.docs[0].date='';x.individuals[0].business='';x.cert.authority=false;x.submission.reason='material';x.answers['6']='yes';x.submission.consolidated=true;});
  const gos=[...new Set(findings(r).map(f=>f.go).filter(Boolean))]; E('CUR=normalizeRecord('+JSON.stringify(r)+');renderForm();'); const missing=gos.filter(g=>!D.getElementById(g)); return gos.length>10&&!missing.length||{n:gos.length,missing}; });
await openFull(full());

H('8. Signing, submitting and the next submission');
await ta('Mark signed is refused while errors are open', async()=>{ E("CUR.cert.repName=''"); E('window.__CONFIRM_LOG=[]'); const r=await E('markSigned()'); E("CUR.cert.repName='Jordan Smith'");
  return r===false&&E('CUR.status')==='draft'&&/Fix the/.test(E('window.__CONFIRM_LOG[0]')); });
await ta('Mark signed on a clean record', async()=>{ const r=await E('markSigned()'); return r===true&&E('CUR.status')==='signed'; });
await ta('a submission date before signing is refused', async()=>{ E('window.__PROMPT='+JSON.stringify(iso(-30))); const r=await E('markSubmitted()'); return r===false&&E('CUR.status')==='signed'; });
await ta('Mark submitted locks the form', async()=>{ E('window.__PROMPT='+JSON.stringify(iso(-1))); const r=await E('markSubmitted()');
  typeIn('f-org-legalName','Changed after submission');
  return r===true&&E('CUR.status')==='submitted'&&byId('stepsFs').disabled===true&&!byId('roNote').classList.contains('hidden')&&E('CUR.org.legalName')==='Example Systems LLC'; });
let parentId='';
await ta('Start next submission copies the facts, not the signatures', async()=>{ parentId=E('CUR.id'); await E("startNext(CUR.id,'annual')"); const c=cur();
  return c.id!==parentId&&c.parentId===parentId&&c.status==='draft'&&c.submission.reason==='annual'&&c.submission.priorDate===iso(-5)&&c.cert.dateCertified===''&&c.cert.witnessName===''&&c.cert.authority===false
    &&c.owners.length===1&&c.audit.length===1&&c.individuals[0].statementDate===''||c; });
await ta('submitting the next one supersedes the earlier one', async()=>{ E("CUR.submission.annualUnchanged=true;CUR.cert.authority=true;CUR.cert.witnessName='Casey Lee';CUR.cert.dateCertified="+JSON.stringify(iso(-1))+";CUR.cert.witnessDate="+JSON.stringify(iso(-1)));
  const e=J('validate(CUR)').filter(f=>f.sev==='error'); if(e.length) return e.map(f=>f.rule);
  await E('markSigned()'); E('window.__PROMPT='+JSON.stringify(iso(0))); await E('markSubmitted()'); const p=await E('storeGet('+JSON.stringify(parentId)+')'); return p.status==='superseded'&&E('CUR.status')==='submitted'; });
t('annual certification comes due 45 days ahead and then goes overdue', ()=>{ const due=E("JSON.stringify(annualDue(normalizeRecord({status:'submitted',submittedDate:"+JSON.stringify(iso(-340))+"}),[]))");
  const over=E("JSON.stringify(annualDue(normalizeRecord({status:'submitted',submittedDate:"+JSON.stringify(iso(-400))+"}),[]))"); const none=E("annualDue(normalizeRecord({status:'submitted',submittedDate:"+JSON.stringify(iso(-100))+"}),[])");
  return JSON.parse(due).overdue===false&&JSON.parse(over).overdue===true&&none===null||{due,over,none}; });

H('9. Backups');
let backupText='';
await ta('a full backup holds every record and checks out', async()=>{ backupText=await E('backupAll()'); const p=JSON.parse(backupText); const n=(await E('storeAll()')).length;
  return p.format==='sf328-interactive-backup'&&p.count===n&&p.records.length===n&&p.sha256===sha(JSON.stringify(p.records))||p.count; });
await ta('a changed backup is refused before anything is imported', async()=>{ const p=JSON.parse(backupText); p.records[0].org.legalName='Tampered'; const n=(await E('storeAll()')).length;
  const r=await E('importBackupText('+JSON.stringify(JSON.stringify(p))+')'); return /integrity/.test(r.refused)&&(await E('storeAll()')).length===n||r; });
await ta('a count that does not match is refused', async()=>{ const p=JSON.parse(backupText); p.count++; const r=await E('importBackupText('+JSON.stringify(JSON.stringify(p))+')'); return /holds/.test(r.refused)||r; });
await ta('something that is not a backup is refused', async()=>{ const r=await E("importBackupText('not json')"); const r2=await E("importBackupText('{\"format\":\"other\"}')"); return /not JSON/.test(r.refused)&&/not an SF328/.test(r2.refused)||[r,r2]; });
await ta('importing your own backup changes nothing', async()=>{ const r=await E('importBackupText('+JSON.stringify(backupText)+')'); return r.add===0&&r.replace===0&&r.skip>0||r; });
await ta('a backup cannot reach the object prototype', async()=>{ const recs='[{"id":"evil1","updated":"2020-01-01T00:00:00.000Z","org":{"legalName":"Evil Corp","__proto__":{"pX":"1"}},"__proto__":{"polluted":"yes"},"answers":{"__proto__":{"polluted2":"yes"}},"constructor":{"prototype":{"pY":"1"}}}]';
  const body={format:'sf328-interactive-backup',formatVersion:1,release:'1.0.0',created:'2026-01-01T00:00:00.000Z',count:1,sha256:sha(JSON.stringify(JSON.parse(recs)))};
  const text=JSON.stringify(body).replace(/}$/,',"records":'+recs+'}'); const r=await E('importBackupText('+JSON.stringify(text)+')');
  const got=await E("storeGet('evil1')");
  return r.add===1&&E('({}).polluted')===undefined&&E('({}).polluted2')===undefined&&E('({}).pX')===undefined&&E('({}).pY')===undefined&&got.org.legalName==='Evil Corp'&&!Object.prototype.hasOwnProperty.call(got,'constructor')||{r,keys:Object.keys(got)}; });
await ta('a newer copy in a backup replaces the older one', async()=>{ const one=JSON.parse(await E("backupOne('full1')")); one.records[0].org.legalName='Example Systems LLC (renamed)'; one.records[0].updated='2999-01-01T00:00:00.000Z';
  one.sha256=sha(JSON.stringify(one.records)); const r=await E('importBackupText('+JSON.stringify(JSON.stringify(one))+')'); const got=await E("storeGet('full1')");
  return r.replace===1&&got.org.legalName==='Example Systems LLC (renamed)'&&got.audit[got.audit.length-1].action==='Imported from backup'||r; });

H('10. Dashboard and safety of displayed text');
await ta('the dashboard lists every record', async()=>{ await E('showDashboard()'); return D.querySelectorAll('#dashCards .dcard').length===(await E('storeAll()')).length; });
await ta('search narrows the list', async()=>{ typeIn('dashSearch','evil'); await waitFor(()=>D.querySelectorAll('#dashCards .dcard').length===1,'filtered list'); const h=$('#dashCards .dcard h3').textContent;
  typeIn('dashSearch',''); await waitFor(()=>D.querySelectorAll('#dashCards .dcard').length>1,'unfiltered list'); return h==='Evil Corp'||h; });
await ta('a name full of markup is shown as text, never run', async()=>{ const r=full(); r.id='xss1'; r.org.legalName='<img src=x onerror="window.__xss=1">'; await E('storePut(normalizeRecord('+JSON.stringify(r)+'))'); await E('renderDashboard()'); await sleep(50);
  const card=$('#dashCards .dcard[data-id="xss1"]'); return !!card&&!card.querySelector('img')&&card.querySelector('h3').textContent===r.org.legalName&&E('window.__xss')===undefined; });
await ta('dialogs show their message as text', async()=>{ const p=realConfirm('<b>bold?</b>'); const m=await waitFor(()=>$('.modal-body'),'modal'); const okHtml=m.innerHTML.includes('&lt;b&gt;'); $('.modal .btn.primary').click(); return okHtml&&(await p)===true; });
await ta('Escape closes a dialog as Cancel', async()=>{ const p=realPrompt('Name?',{}); await waitFor(()=>$('.modal'),'modal'); D.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})); return (await p)===null&&!$('.modal'); });
await ta('Delete asks, and removes only on yes', async()=>{ const n=(await E('storeAll()')).length; E('window.__CONFIRM=false'); await E("deleteRecord('xss1')"); const kept=(await E('storeAll()')).length===n;
  E('window.__CONFIRM=true'); await E("deleteRecord('xss1')"); return kept&&(await E('storeAll()')).length===n-1; });

H('11. Settings');
t('dark theme and one-page layout apply and switch back', ()=>{ E("settingsSet('theme','dark');settingsSet('layout','onepage')"); const a=D.documentElement.getAttribute('data-theme')==='dark'&&D.body.classList.contains('one-page');
  E("settingsSet('theme','light');settingsSet('layout','steps')"); return a&&D.documentElement.getAttribute('data-theme')==='light'&&!D.body.classList.contains('one-page'); });
await ta('the settings page reports the embedded form’s hash', async()=>{ await E('showSettings()'); const c=await waitFor(()=>{ const x=D.getElementById('formHash'); return x&&/^[0-9a-f]{64}$/.test(x.textContent)&&x; },'hash');
  return c.textContent===sha(Buffer.from(E('SF328_XFA_B64'),'base64')); });

H('12. SHA-256 fallback');
t('the pure-JavaScript SHA-256 matches Node on edge-case lengths', ()=>{ const bad=[0,1,55,56,63,64,65,119,120,1000,70001].filter(n=>{ const b=crypto.randomBytes(n);
  return E('sha256Js(b64ToBytes('+JSON.stringify(b.toString('base64'))+'))')!==sha(b); }); return !bad.length||bad; });
t('and on the standard test vector', ()=>E("sha256Js(new TextEncoder().encode('abc'))")==='ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');

H('13. Demo build');
/* The demo is this build plus demo_seed.html, exactly as make_demo.py writes
   it. Each window below gets its own IndexedDB factory: the windows above
   share fake-indexeddb's global one, and a store with records in it is
   precisely the case where the seed must do nothing. */
const SEED=fs.readFileSync(path.join(HERE,'demo_seed.html'),'utf8');
const demoDom=factory=>new JSDOM(HTML+SEED,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',virtualConsole:new VirtualConsole(),
  beforeParse(win){ Object.defineProperty(win,'crypto',{value:crypto.webcrypto,configurable:true}); win.TextEncoder=TextEncoder; win.TextDecoder=TextDecoder;
    win.indexedDB=factory; win.IDBKeyRange=_fdb.IDBKeyRange; }});
t('the seed is one script block and reaches nothing outside the page', ()=>{ const n=(SEED.match(/<script\b/gi)||[]).length, c=(SEED.match(/<\/script/gi)||[]).length;
  const code=SEED.replace(/\/\*[\s\S]*?\*\//g,''); return (n===1&&c===1&&!/https?:|fetch\(|XMLHttpRequest|import\(|eval\(|new Function/.test(code))||{n,c}; });
if(_fdb&&_fdb.IDBFactory){
  const factory=new _fdb.IDBFactory();
  const d1=demoDom(factory), dw=d1.window, DE=s=>dw.eval(s);
  await ta('an empty store is seeded with the four demonstration records', async()=>(await DE('window.SF328_DEMO_DONE'))===4||DE('window.SF328_DEMO_SEEDED'));
  await ta('each record is in the state the demonstration relies on', async()=>{
    const got=JSON.parse(await DE("storeAll().then(a=>JSON.stringify(a.map(r=>{const f=validate(r);return {id:r.id,status:r.status,parentId:r.parentId,errs:f.filter(x=>x.sev==='error').map(x=>x.rule),due:annualDue(r,a)};})))"));
    const by={}; got.forEach(r=>{by[r.id]=r;});
    const want={'demo-halyard':['draft',['Q4-02']],'demo-calder-2':['signed',[]],'demo-calder-1':['superseded',[]],'demo-meridian':['submitted',[]]};
    const bad=Object.keys(want).filter(id=>!by[id]||by[id].status!==want[id][0]||JSON.stringify(by[id].errs)!==JSON.stringify(want[id][1]));
    const linked=by['demo-calder-2']&&by['demo-calder-2'].parentId==='demo-calder-1';
    const due=by['demo-meridian']&&by['demo-meridian'].due&&by['demo-meridian'].due.overdue===false;
    return (got.length===4&&!bad.length&&linked&&due)||{bad,linked,due,got}; });
  await ta('the dashboard shows them, the annual reminder and the demo banner', async()=>{
    await waitFor(()=>dw.document.querySelectorAll('#dashCards .dcard').length===4,'four cards');
    const banner=dw.document.getElementById('demoBanner'), m=dw.document.querySelector('.dcard[data-id="demo-meridian"]');
    return (!!banner&&/fictitious data only/.test(banner.textContent)&&!!m&&/Annual certification due \d{4}-\d{2}-\d{2}/.test(m.textContent))||{banner:!!banner,m:m&&m.textContent}; });
  await ta('the clean record exports without the DRAFT mark, with its statement person', async()=>{
    await DE("openRecord('demo-calder-2')"); DE('window.__lastDownload=null');
    dw.document.querySelector('#stepNav [data-step="review"]').click();
    dw.document.querySelector('#reviewStep [data-act="export"]').click();
    const dl=await waitFor(()=>DE('window.__lastDownload'),'the demo export',30000);
    const xml=await DE('SF328XFA.readXfaDatasets(PDFLib,window.__lastDownload.bytes)');
    const v=tag=>{ const e=new dw.DOMParser().parseFromString(xml,'application/xml').getElementsByTagName(tag)[0]; return e?e.textContent:null; };
    return (!/_DRAFT\.pdf$/.test(dl.name)&&v('ContractorName')==='Calder Composites Corp.'&&v('name')==='M. Lindqvist'&&v('yes8')==='1')||{name:dl.name,c:v('ContractorName'),n:v('name')}; }, 60000);
  await ta('a reload with records present seeds nothing and changes nothing', async()=>{
    const before=JSON.parse(await DE("storeAll().then(a=>JSON.stringify(a.map(r=>r.id+'|'+r.updated).sort()))"));
    const d2=demoDom(factory), w2=d2.window;
    const seeded=await w2.eval('window.SF328_DEMO_DONE');
    const after=JSON.parse(await w2.eval("storeAll().then(a=>JSON.stringify(a.map(r=>r.id+'|'+r.updated).sort()))"));
    w2.close(); return (seeded===0&&JSON.stringify(before)===JSON.stringify(after))||{seeded,before,after}; });
  dw.close();
} else ok('demo checks need fake-indexeddb with IDBFactory', 'fake-indexeddb not available');

}catch(e){ fail++; failures.push('harness'); console.log('  THROW harness -> '+(e&&e.stack||e)); }
console.log('\n'+(failures.length?'FAILED: '+failures.join(' | ')+'\n':'')+'  PASS '+pass+'   FAIL '+fail);
w.close();
process.exit(fail?1:0);
})();
