/* Print the build's own rule table and question items as JSON.

   make_rule_catalog.py turns this into the rule catalog. The rules are read
   from the running build, not parsed out of its source text: a reference such
   as INSTR+', Question 5' is an expression, and a regex over the source would
   have to guess at it. Loading the file and reading RULES gives exactly what
   the tool enforces.

   Usage: node dump_rules.js SF328_Interactive_vX.Y.Z.HTM */
'use strict';
const fs = require('fs');
const { JSDOM, VirtualConsole } = require('jsdom');

const file = process.argv[2];
if (!file) { console.error('usage: node dump_rules.js BUILD.HTM'); process.exit(2); }
const dom = new JSDOM(fs.readFileSync(file, 'utf8'), {
  runScripts: 'dangerously', pretendToBeVisual: true, url: 'http://localhost/', virtualConsole: new VirtualConsole()
});
const w = dom.window;
(async () => {
  await w.eval('window.SF328_READY');
  const out = JSON.parse(w.eval(`JSON.stringify({
    release: RELEASE_VERSION, edition: FORM_EDITION,
    rules: RULES.map(r => ({id: r.id, sev: r.sev, area: r.area, title: r.title, why: r.why, ref: r.ref})),
    questions: QUESTIONS.map(q => ({n: q.n, title: q.title, items: q.items.map(it => ({
      id: it.id, short: it.short, text: it.text, when: it.when || 'yes', strict: !!it.strict,
      cond: it.cond ? (COND_TEXT[it.cond] || it.cond) : ''}))}))
  })`));
  process.stdout.write(JSON.stringify(out, null, 1) + '\n');
  w.close();
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
