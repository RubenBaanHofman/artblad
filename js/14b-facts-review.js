// Artblad: Supplier facts review (admin dashboard), ported from Artie's standalone page artie-bot/review/facts-review.html
// (state review9 + offline mode, 2026-12-11). Part 14b; all parts share one scope and load in order from index.html.
// Only two names leave this file: factsOpen() (the #facts view) and factsAdminHTML() (the section on the admin dashboard).
// Data side unchanged: table fact_staging (admins read), RPCs fact_decide and fact_reopen; the app's own session.
// PUBLIC-REVIEW: shows private-only supplier text (register R2, R5, R10). Admins only; nothing here goes into the app's
// exports or backups (rows live only in this module), never into an AI feature (NordFrö and Impecta forbid AI use).
// Shop text is inserted as text nodes only, never as HTML; links only when they start with http:// or https://.
'use strict';
const FR=(()=>{
const SHOPS = { blomqvist:'Blomqvists plantskola', impecta:'Impecta Fröhandel', nordfro:'NordFrö', runabergs:'Runåbergs Fröer', hansskog:'Hans Skogsplantskola', granngarden:'Granngården', plantagen:'Plantagen', blomsterlandet:'Blomsterlandet', froskafferiet:'Fröskafferiet', stangby:'Stångby', frobanken:'Fröbanken', onszaden:'Onszaden' };
const MON12 = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((n, i) => [i + 1, n]);
const FIELDS = {
  height: { label:'Height', kind:'num', hint:'metres for woody plants, centimetres for herbaceous plants (already converted by Artie)' },
  light:  { label:'Light', kind:'multi', opts:[['sun','Sun'],['part','Part shade'],['shade','Shade']] },
  soil:   { label:'Soil', kind:'multi', opts:[['sand','Sand'],['loam','Loam'],['clay','Clay'],['humus','Humus-rich']] },
  ph:     { label:'pH', kind:'multi', opts:[['acid','Acid'],['neutral','Neutral'],['alk','Alkaline']] },
  cal1:   { label:'Plant / sow months', kind:'multi', opts:MON12 },
  // 2.18.0: sowing months by kind (Artie maps shop labels such as "Förkultivering", "Direktsådd", "Utplantering")
  calIn:  { label:'Sow indoors months', kind:'multi', opts:MON12 },
  calDir: { label:'Sow outdoors (direct) months', kind:'multi', opts:MON12 },
  calOut: { label:'Plant out months', kind:'multi', opts:MON12 },
  cal2:   { label:'Flowering months', kind:'multi', opts:MON12 },
  cal3:   { label:'Harvest / fruit months', kind:'multi', opts:MON12 },
  cal4:   { label:'Prune / cut months', kind:'multi', opts:MON12 },
  // 2.17.8: a single number or a range {min, max} (Artie's ranges handoff, 2026-12-25)
  spacing:{ label:'Planting spacing', kind:'range', hint:'centimetres (herbaceous plants)' },
  sowHarvest:{ label:'Sow to harvest', kind:'range', hint:'days' },
  // 2.18.2: origin (species only), sowing, first harvest in years, grown in
  region: { label:'Native region (species only)', kind:'multi', opts:REGIONS.map(o=>[o.k,o.en+' / '+o.sv]) },
  sowing: { label:'Sowing', kind:'multi', opts:SOWING.map(o=>[o.k,o.en+' / '+o.sv]) },
  firstYield: { label:'First yield after', kind:'num', hint:'years (1 to 30)', min:1, max:30 },
  grownIn: { label:'Grown in', kind:'multi', opts:GROWN.map(o=>[o.k,o.en+' / '+o.sv]) },
  // 2.18.0: weeks relative to the last spring frost ({in, out, dir, minNight}, see js/21l-frostcal.js) and where the months apply
  frostCal:{ label:'Sowing and planting by the last frost', kind:'frost', hint:'weeks; minus = before the last frost' },
  calRef: { label:'Months apply to', kind:'text', hint:'place, region or Swedish zone, e.g. "Sweden (shop: Runåbergs)"', re:/^.{2,120}$/, keepSpaces:true },
  szone:  { label:'Swedish zone', kind:'text', hint:'a number 0 to 8, or a range such as 1-4', re:/^[0-8](-[0-8])?$/ },
  // 2.17.4: fields Plantuse rows bring (options from the app's own lists, so keys always match)
  uses:   { label:'Uses', kind:'multi', opts:[...new Map([...USES_W, ...USES_H].map(o => [o.k, o.en])).entries()] },
  edible: { label:'Edible part / notes', kind:'text', hint:'free text, e.g. "Edible: fruit, leaves (Plantuse)"', re:/^.{1,300}$/, keepSpaces:true },
  caut:   { label:'Cautions', kind:'multi', opts:CAUT.map(o => [o.k, o.en]) },
};
// 2.17.4: rows from other sources than the shops (fact_staging.source, default 'suppliers')
const SOURCES = { suppliers:'Supplier websites', plantuse:'Plantuse article (private use only)' };
const srcOfRow = r => r.source || 'suppliers';
const S = { rows:[], sel:null, off:null, orig:new Map(), queue:new Map(), loaded:false, busy:false, err:'', list:[], nolist:false };
// 2.17.2: narrow screens show the species list OR one species (with a way back); wide screens can hide the list.
const narrow = () => window.matchMedia('(max-width:800px)').matches;
const pick = sid => { S.sel = sid; render(); if (sid && narrow()) { const v = document.getElementById('v-facts'); if (v) v.scrollIntoView({ block:'start' }); window.scrollTo(0, 0); } };
const $ = id => document.getElementById('fr-' + id);
const h = (tag, attrs, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) { if (k === 'class') e.className = v; else if (k === 'on') for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn); else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v); }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
};
const fmt = v => v == null ? '' : factTxt(v); // 2.17.8: {min, max} shows as "70–90" 
const safeU = u => /^https?:\/\//i.test(String(u || '')) ? u : null;
const say = m => toast(m, 'err');

// ---- database (the app's own Supabase client and session) ----------------------------------------------------
const chk = r => { if (r.error) { const m = String(r.error.message || r.error); throw new Error(/relation .*fact_staging|fact_staging.*does not exist|find the table.*fact_staging|PGRST205/.test(m + ' ' + (r.error.code || '')) ? 'The staging table is not in this project yet. Run setup/v_facts_staging.sql (Artie) first.' : m); } return r.data; };
async function loadRows() {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const page = chk(await SB.from('fact_staging').select('*').order('sid').order('cultivar').order('field').order('id').range(from, from + 999));
    all.push(...page);
    if (page.length < 1000) break;
  }
  S.rows = all; S.loaded = true;
}
async function decide(row, status, value, cultivar, note) {
  if (S.off) { decideLocal(row, status, value, cultivar, note); return; }
  chk(await SB.rpc('fact_decide', { p_id:row.id, p_status:status, p_value:value, p_cultivar:cultivar, p_note:note || null }));
  await refreshRow(row.id);
}
async function reopenRow(row) {
  if (S.off) { reopenLocal(row); return; }
  chk(await SB.rpc('fact_reopen', { p_id:row.id })); await refreshRow(row.id);
}
async function refreshRow(id) {
  if (S.off) return;
  const r = chk(await SB.from('fact_staging').select('*').eq('id', id));
  const i = S.rows.findIndex(x => x.id === id);
  if (r && r[0] && i >= 0) S.rows[i] = r[0];
}

// ---- offline review: export, local decisions, upload --------------------------------------------------------------
const saveF = (name, text) => { const a = h('a', { href:URL.createObjectURL(new Blob([text], { type:'application/json' })), download:name }); document.body.append(a); a.click(); a.remove(); };
const qKey = () => 'artie.review.queue.' + (S.off && S.off.exportedAt);
function persist() { try { localStorage.setItem(qKey(), JSON.stringify([...S.queue.values()])); } catch {} }
function decideLocal(row, status, value, cultivar, note) {
  const o = S.orig.get(row.id) || { status:row.status, hash:row.cand_hash };
  row.status = status; row.chosen = status === 'approved' ? value : null; row.note = note || row.note; row.changed_since_review = false;
  if (cultivar != null && row.cv_state === 'unknown') { row.cultivar = cultivar; row.cv_state = cultivar ? 'cultivar' : 'species'; }
  S.queue.set(row.id, { op:'decide', id:row.id, status, value, cultivar, note:note || null, hash:o.hash, from:o.status, at:new Date().toISOString() }); persist(); updateOff();
}
function reopenLocal(row) {
  const o = S.orig.get(row.id) || { status:row.status, hash:row.cand_hash };
  row.status = 'pending'; row.chosen = null;
  S.queue.set(row.id, { op:'reopen', id:row.id, hash:o.hash, from:o.status, at:new Date().toISOString() }); persist(); updateOff();
}
function updateOff() { if ($('sv')) $('sv').textContent = `Save decisions file (${S.queue.size})`; }
function startOffline(file) {
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const j = JSON.parse(rd.result);
      if (!j || !Array.isArray(j.rows) || !j.exportedAt) throw new Error('This is not an offline export file.');
      S.off = { exportedAt:j.exportedAt }; S.rows = j.rows; S.orig = new Map(j.rows.map(r => [r.id, { status:r.status, hash:r.cand_hash }])); S.queue = new Map();
      let saved = []; try { saved = JSON.parse(localStorage.getItem(qKey()) || '[]'); } catch {}
      for (const d of saved) { const row = S.rows.find(r => r.id === d.id); if (!row) continue; if (d.op === 'reopen') reopenLocal(row); else decideLocal(row, d.status, d.value, d.cultivar, d.note); S.queue.get(d.id).at = d.at; }
      S.sel = null; S.err = ''; shell(); updateOff();
    } catch (e) { S.err = e.message; shell(); }
  };
  rd.readAsText(file);
}
function leaveOffline() { S.off = null; S.rows = []; S.loaded = false; S.queue = new Map(); S.orig = new Map(); S.sel = null; open(); }
async function upload(f) {
  try {
    const j = JSON.parse(await f.text()); if (!j || !Array.isArray(j.items)) throw new Error('This is not a decisions file.');
    await loadRows();
    const done = [], bad = [];
    for (const d of j.items) {
      const srv = S.rows.find(r => r.id === d.id);
      if (!srv) { bad.push([d.id, 'row no longer exists']); continue; }
      if (srv.cand_hash !== d.hash) { bad.push([d.id, 'shop data changed since the export; decide again']); continue; }
      if (srv.status !== d.from) { bad.push([d.id, `already ${srv.status} online; left as it is`]); continue; }
      try {
        if (d.op === 'reopen') chk(await SB.rpc('fact_reopen', { p_id:d.id }));
        else chk(await SB.rpc('fact_decide', { p_id:d.id, p_status:d.status, p_value:d.value, p_cultivar:d.cultivar, p_note:d.note }));
        done.push(d.id);
      } catch (er) { bad.push([d.id, er.message]); }
    }
    await loadRows(); render();
    const box = h('div', { class:'fr-row', id:'fr-uprep' }, h('h4', {}, `Upload finished: ${done.length} applied, ${bad.length} not applied`), ...bad.map(b => h('div', { class:'fr-hint' }, b[0] + ': ' + b[1])), h('div', { class:'fr-hint' }, 'Applied decisions are now on the server. You can delete the decisions file.'));
    $('detail').prepend(box);
  } catch (er) { say(er.message); }
}

// ---- the page frame (replaces the standalone page's sign-in: the app's own session is used) ------------------------
function shell() {
  const box = document.getElementById('factsBody'); if (!box) return;
  box.replaceChildren();
  if (SB && !isAdmin()) { box.append(h('p', { class:'muted' }, 'Only admins can review supplier facts.')); return; }
  const live = !S.off && S.loaded;
  const fup = h('input', { type:'file', id:'fr-fup', accept:'.json', hidden:true, on:{ change:e => { const f = e.target.files[0]; e.target.value = ''; if (f) upload(f); } } });
  const foff = h('input', { type:'file', id:'fr-foff', accept:'.json', hidden:true, on:{ change:e => { const f = e.target.files[0]; e.target.value = ''; if (f) startOffline(f); } } });
  const bar = h('div', { class:'fr-bar' },
    S.off ? h('span', { id:'fr-offb', class:'fr-offb' }, 'OFFLINE: decisions are kept on this device until you upload them' + ' · exported ' + S.off.exportedAt.slice(0, 16).replace('T', ' ')) : null,
    live ? h('button', { type:'button', class:'btn sm', id:'fr-dl', on:{ click:() => saveF('fact-staging-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ exportedAt:new Date().toISOString(), rows:S.rows })) } }, 'Download for offline review') : null,
    S.off ? h('button', { type:'button', class:'btn sm primary', id:'fr-sv', on:{ click:() => saveF('fact-decisions-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ exportedAt:S.off.exportedAt, savedAt:new Date().toISOString(), items:[...S.queue.values()] })) } }, 'Save decisions file') : null,
    live ? h('button', { type:'button', class:'btn sm', id:'fr-up', on:{ click:() => fup.click() } }, 'Upload decisions') : null,
    !S.off ? h('button', { type:'button', class:'btn sm', id:'fr-offbtn', on:{ click:() => foff.click() } }, 'Review from an offline file') : h('button', { type:'button', class:'btn sm', id:'fr-leave', on:{ click:leaveOffline } }, 'Leave offline review'),
    h('button', { type:'button', class:'btn sm fr-wide', id:'fr-hide', on:{ click:() => { S.nolist = !S.nolist; const a = $('app'); if (a) a.classList.toggle('fr-nolist', S.nolist); $('hide').textContent = S.nolist ? 'Show species list' : 'Hide species list'; } } }, S.nolist ? 'Show species list' : 'Hide species list'),
    live ? h('button', { type:'button', class:'btn sm', id:'fr-reload', on:{ click:async () => { try { await loadRows(); render(); } catch (e) { say(e.message); } } } }, 'Reload') : null,
    fup, foff);
  box.append(bar);
  if (S.err) box.append(h('div', { class:'fr-err', id:'fr-lerr' }, S.err));
  if (!S.off && !S.loaded) {
    box.append(h('p', { class:'muted', id:'fr-wait' }, S.busy ? 'Loading the staged facts…' : 'Not loaded. Without a connection: choose "Review from an offline file" (a file saved earlier with "Download for offline review"; it holds shop data, keep it private, never put it in a repository).'));
    return;
  }
  box.append(h('div', { class:'fr-main' + (S.nolist ? ' fr-nolist' : ''), id:'fr-app' },
    h('aside', { class:'fr-aside' },
      h('label', { for:'fr-fs', style:'margin-top:0' }, 'Show rows that are'),
      h('select', { id:'fr-fs', on:{ change:render } }, ...[['pending','pending (to decide)'],['changed','changed since I decided'],['unclear','from an unclear cultivar'],['approved','approved'],['rejected','rejected'],['all','all']].map(([v, t]) => h('option', { value:v }, t))),
      h('label', { for:'fr-src' }, 'Source'), h('select', { id:'fr-src', on:{ change:render } }, ...[['','all sources'], ...Object.entries(SOURCES)].map(([v, t]) => h('option', { value:v }, t))),
      h('label', { for:'fr-q' }, 'Search species'), h('input', { type:'text', id:'fr-q', placeholder:'Latin name', on:{ input:render } }),
      h('div', { class:'fr-cnt', id:'fr-cnt' }), h('ul', { class:'fr-spl', id:'fr-spl' })),
    h('section', { id:'fr-detail' }, h('div', { class:'fr-empty' }, 'Choose a species on the left.'))));
  updateOff(); render();
}
async function open() {
  S.err = '';
  if (S.off || S.busy) { shell(); return; }
  if (!SB || !isAdmin()) { shell(); return; }
  S.busy = true; shell();
  try { await loadRows(); } catch (e) { S.loaded = false; S.rows = []; S.err = e.message + (navigator.onLine === false ? ' (no connection: use "Review from an offline file")' : ''); }
  S.busy = false; shell();
}

// ---- list and filters ------------------------------------------------------------------------------------
const srcOk = r => { const e = $('src'); return !e || !e.value || srcOfRow(r) === e.value; };
const matches = (r, f) => srcOk(r) && (f === 'all' || (f === 'pending' && r.status === 'pending') || (f === 'approved' && r.status === 'approved') || (f === 'rejected' && r.status === 'rejected')
  || (f === 'changed' && r.status === 'pending' && r.changed_since_review) || (f === 'unclear' && r.cv_state === 'unknown' && r.status === 'pending'));
function render() {
  if (!$('fs')) return;
  const f = $('fs').value, q = $('q').value.trim().toLowerCase();
  const by = new Map();
  for (const r of S.rows) { const g = by.get(r.sid) || { sid:r.sid, latin:r.latin, rows:[] }; g.rows.push(r); by.set(r.sid, g); }
  const list = [...by.values()].filter(g => (!q || g.latin.toLowerCase().includes(q) || g.sid.includes(q)) && g.rows.some(r => matches(r, f))).sort((a, b) => a.latin.localeCompare(b.latin));
  const pend = S.rows.filter(r => r.status === 'pending').length;
  $('cnt').textContent = `${S.rows.length} rows · ${pend} pending · ${S.rows.filter(r => r.status === 'approved').length} approved · ${S.rows.filter(r => r.status === 'approved' && !r.published_at).length} approved, not yet in an entry`;
  S.list = list.map(g => g.sid); $('app').classList.toggle('fr-sel', !!(S.sel && by.get(S.sel)));
  const ul = $('spl'); ul.replaceChildren();
  for (const g of list) {
    const p = g.rows.filter(r => r.status === 'pending').length;
    ul.append(h('li', {}, h('button', { type:'button', class:g.sid === S.sel ? 'fr-on' : '', on:{ click:() => pick(g.sid) } }, h('span', { class:'fr-l' }, g.latin), h('i', {}, `${p} to decide / ${g.rows.length}`))));
  }
  if (!list.length) ul.append(h('li', { class:'fr-hint' }, 'Nothing matches.'));
  renderDetail(by.get(S.sel), f);
}

// ---- one species -----------------------------------------------------------------------------------------
function renderDetail(g, f) {
  const d = $('detail'); d.replaceChildren();
  if (!g) { d.append(h('div', { class:'fr-empty' }, 'Choose a species on the left.')); return; }
  const i = S.list.indexOf(g.sid), nxt = S.list.length ? S.list[(i + 1) % S.list.length] : null;
  const nav = () => h('div', { class:'fr-nav' }, h('button', { type:'button', class:'btn sm fr-back', on:{ click:() => pick(null) } }, '← Species list'),
    nxt && nxt !== g.sid ? h('button', { type:'button', class:'btn sm fr-next', on:{ click:() => pick(nxt) } }, 'Next species →') : null);
  d.append(nav(), h('h2', {}, h('i', {}, g.latin)));
  const prop = g.rows.filter(r => r.status === 'pending' && r.proposed != null && r.cv_state !== 'unknown');
  if (prop.length) {
    let armed = false; const b = h('button', { type:'button', class:'btn sm primary', on:{ click:async () => {
      if (!armed) { armed = true; b.textContent = `Click again: approve ${prop.length} proposed value(s) as they are`; return; }
      b.disabled = true;
      try { for (const r of prop) await decide(r, 'approved', r.proposed, null, null); } catch (e) { say(e.message); }
      render();
    } } }, `Approve the ${prop.length} proposed value(s) in this species`);
    d.append(h('div', { class:'fr-bulk' }, b, h('span', { class:'fr-hint' }, '  A value is proposed when every shop that could be read says the same.')));
  }
  const groups = new Map();
  for (const r of g.rows) { const k = r.cv_state === 'species' ? '0' : r.cv_state === 'cultivar' ? '1' + r.cultivar : '2' + r.id.split('|')[1]; (groups.get(k) || groups.set(k, []).get(k)).push(r); }
  for (const k of [...groups.keys()].sort()) {
    const rows = groups.get(k).filter(r => matches(r, f));
    if (!rows.length) continue;
    const first = groups.get(k)[0];
    const title = first.cv_state === 'species' ? 'The species' : first.cv_state === 'cultivar' ? `Cultivar ‘${first.cultivar}’` : 'Cultivar unclear';
    const gp = groups.get(k).filter(r => r.status === 'pending' && r.proposed != null && r.cv_state !== 'unknown');
    let gb = null;
    if (gp.length && first.cv_state !== 'unknown') {
      let armed = false;
      gb = h('button', { type:'button', class:'btn sm primary', on:{ click:async () => {
        if (!armed) { armed = true; gb.textContent = `Click again: approve ${gp.length} proposed value(s)`; return; }
        gb.disabled = true;
        try { for (const r of gp) await decide(r, 'approved', r.proposed, null, null); } catch (e) { say(e.message); }
        render();
      } } }, `Approve the ${gp.length} proposed value(s) for ${first.cv_state === 'species' ? 'the species' : '‘' + first.cultivar + '’'}`);
    }
    // An unclear page (one shop page = one group): one cultivar name for all its rows at once.
    let ub = null;
    const up = groups.get(k).filter(r => r.status === 'pending' && r.proposed != null);
    if (first.cv_state === 'unknown' && up.length) {
      const gs = groups.get(k).flatMap(r => r.candidates).find(c => c.guess);
      const nameIn = h('input', { type:'text', placeholder:'Cultivar name', style:'max-width:220px' }); if (gs) nameIn.value = gs.guess;
      const none = h('input', { type:'checkbox' }); none.addEventListener('change', () => { nameIn.disabled = none.checked; });
      const m2 = h('span', { class:'fr-err' });
      let armed = false;
      const b2 = h('button', { type:'button', class:'btn sm primary', on:{ click:async () => {
        m2.textContent = ''; const name = none.checked ? '' : nameIn.value.trim();
        if (!none.checked && !name) { m2.textContent = 'Give a cultivar name or tick "No cultivar".'; return; }
        if (!armed) { armed = true; b2.textContent = `Click again: approve ${up.length} proposed value(s) as ${name ? '‘' + name + '’' : 'the species'}`; return; }
        b2.disabled = true;
        try { for (const r of up) await decide(r, 'approved', r.proposed, name, null); } catch (e) { say(e.message); }
        render();
      } } }, `Approve the ${up.length} proposed value(s) of this page with this cultivar`);
      ub = h('div', { class:'fr-cv' }, h('strong', {}, 'Which cultivar is this page about? '), nameIn, h('label', { class:'fr-opt', style:'margin:0 10px' }, none, 'No cultivar (species)'), b2, m2);
    }
    d.append(h('div', { class:'fr-group' }, h('h3', {}, title, gb), ub, ...rows.map(rowCard)));
  }
  d.append(nav());
}

function editorFor(row, def) {
  const init = row.status === 'approved' ? row.chosen : (row.chosen != null && row.changed_since_review ? row.chosen : row.proposed);
  const box = h('div', { class:'fr-edit' });
  let get;
  if (def.kind === 'multi') {
    const cbs = def.opts.map(([k, lab]) => { const c = h('input', { type:'checkbox', value:k }); c.checked = Array.isArray(init) && init.includes(k); return [k, c, h('label', { class:'fr-opt' }, c, lab)]; });
    box.append(...cbs.map(x => x[2]));
    get = () => { const v = cbs.filter(x => x[1].checked).map(x => x[0]); return v.length ? v : null; };
    box.set = v => cbs.forEach(x => { x[1].checked = Array.isArray(v) && v.includes(x[0]); });
  } else if (def.kind === 'range') {
    // "from" alone = a single number; "from" and "to" = {min, max}; "to" lower than "from" is refused.
    const a = h('input', { type:'number', step:'any', min:'0', placeholder:'from', 'aria-label':def.label + ': from' }), b = h('input', { type:'number', step:'any', min:'0', placeholder:'to (optional)', 'aria-label':def.label + ': to (optional)' });
    const put = v => { a.value = typeof v === 'number' ? v : v && typeof v === 'object' ? (v.min != null ? v.min : v.max) : ''; b.value = v && typeof v === 'object' && v.min != null ? v.max : ''; };
    put(init);
    box.append(a, h('span', { 'aria-hidden':'true' }, ' – '), b, h('span', { class:'fr-hint' }, def.hint));
    get = () => { const x = parseFloat(a.value), y = b.value.trim() === '' ? null : parseFloat(b.value);
      if (!Number.isFinite(x) || x <= 0) return null; if (y == null || y === x) return x; if (!Number.isFinite(y) || y < x) return null; return { min:x, max:y }; };
    box.set = put;
  } else if (def.kind === 'frost') {
    const v0 = fcNorm(init) || {}, ins = {};
    const num = (k, i, ph) => { const x = h('input', { type:'number', step:'any', placeholder:ph, 'aria-label':def.label + ': ' + k + ' ' + ph }); ins[k + i] = x; return x; };
    const row = (k, lab, tail) => h('div', { class:'fr-fc' }, h('span', { class:'fr-fcl' }, lab), num(k, 0, 'from'), h('span', { 'aria-hidden':'true' }, ' – '), num(k, 1, 'to'), h('span', { class:'fr-hint' }, tail));
    box.append(row('in', 'Sow indoors', 'weeks before planting out'), row('out', 'Plant out', 'weeks after the last frost'), row('dir', 'Sow outdoors', 'weeks after the last frost'),
      h('div', { class:'fr-fc' }, h('span', { class:'fr-fcl' }, 'Nights at least'), (ins.mn = h('input', { type:'number', step:'any', 'aria-label':def.label + ': nights at least' })), h('span', { class:'fr-hint' }, '°C')),
      h('span', { class:'fr-hint' }, def.hint));
    const put = v => { const n = fcNorm(v) || {}; ['in', 'out', 'dir'].forEach(k => { ins[k + 0].value = n[k] ? n[k][0] : ''; ins[k + 1].value = n[k] && n[k][1] !== n[k][0] ? n[k][1] : ''; }); ins.mn.value = n.minNight != null ? n.minNight : ''; };
    put(v0);
    get = () => { const o = {}; ['in', 'out', 'dir'].forEach(k => { const a = ins[k + 0].value.trim(), b = ins[k + 1].value.trim(); if (a !== '' || b !== '') o[k] = [a, b]; }); if (ins.mn.value.trim() !== '') o.minNight = ins.mn.value.trim();
      const n = fcNorm(o); return n && !fcCheck(n) ? n : null; };
    box.set = put;
  } else if (def.kind === 'num') {
    const i = h('input', { type:'number', step:'any', min:'0' }); if (typeof init === 'number') i.value = init;
    box.append(i, h('span', { class:'fr-hint' }, def.hint));
    get = () => { const n = parseFloat(i.value); return Number.isFinite(n) && n > 0 && (def.min == null || n >= def.min) && (def.max == null || n <= def.max) ? n : null; };
    box.set = v => { i.value = typeof v === 'number' ? v : ''; };
  } else {
    const i = h('input', { type:'text', class:def.keepSpaces ? 'fr-txt' : 'fr-zone' }); if (typeof init === 'string') i.value = init;
    box.append(i, h('span', { class:'fr-hint' }, def.hint));
    get = () => { const t = def.keepSpaces ? i.value.trim().replace(/\s+/g, ' ') : i.value.trim().replace(/\s+/g, ''); return def.re.test(t) ? t : null; };
    box.set = v => { i.value = typeof v === 'string' ? v : ''; };
  }
  box.get = get; return box;
}

function rowCard(row) {
  const def = FIELDS[row.field] || { label:row.field, kind:'text', hint:'', re:/^.+$/ };
  const ed = editorFor(row, def);
  const head = h('h4', {}, def.label, h('span', { class:'fr-badge fr-' + row.status }, row.status),
    srcOfRow(row) !== 'suppliers' ? h('span', { class:'fr-badge fr-src' }, SOURCES[srcOfRow(row)] || srcOfRow(row)) : null,
    row.changed_since_review ? h('span', { class:'fr-badge fr-flag' }, 'shop data changed since your decision') : null,
    row.published_at ? h('span', { class:'fr-badge fr-pub' }, 'in an entry since ' + row.published_at.slice(0, 10)) : null);
  const tbl = h('table', { class:'fr-tbl' }, h('thead', {}, h('tr', {}, h('th', {}, srcOfRow(row) === 'suppliers' ? 'Shop' : 'Source'), h('th', {}, srcOfRow(row) === 'suppliers' ? 'Page text' : 'Words read'), h('th', {}, 'Read as'), h('th', {}, ''))),
    h('tbody', {}, ...row.candidates.map(c => {
      const u = safeU(c.url), name = c.supplier === 'plantuse' ? 'Plantuse' : (SHOPS[c.supplier] || c.supplier);
      return h('tr', {}, h('td', { 'data-th':'Shop' }, u ? h('a', { href:u, target:'_blank', rel:'noopener noreferrer' }, name) : name, h('br'), h('small', {}, c.product || '')),
        h('td', { 'data-th':'Page text' }, c.raw, c.others ? h('small', {}, ' (also: ' + c.others + ')') : null, h('br'), h('small', {}, c.label || ''), c.licence && c.supplier === 'plantuse' && !String(c.label || '').includes(c.licence) ? h('small', {}, ' · ' + c.licence) : null),
        c.value == null ? h('td', { class:'fr-unread', 'data-th':'Read as' }, 'not read: ', c.why || '') : h('td', { 'data-th':'Read as' }, fmt(c.value), c.note ? h('br') : null, c.note ? h('small', {}, c.note) : null),
        h('td', {}, c.value != null && row.status === 'pending' ? h('button', { type:'button', class:'btn sm', title:'Put this value in the box below', on:{ click:() => ed.set(c.value) } }, 'use') : ''));
    })));
  let cvIn = null, cvBox = null;
  if (row.cv_state === 'unknown') {
    cvIn = h('input', { type:'text', placeholder:'Cultivar name, e.g. Roxy Blue' });
    const gs = row.candidates.find(c => c.guess); if (gs) cvIn.value = gs.guess;
    const sp = h('input', { type:'checkbox' });
    sp.addEventListener('change', () => { cvIn.disabled = sp.checked; });
    cvBox = h('div', { class:'fr-cv' }, h('strong', {}, 'Which cultivar is this page about?'), h('div', { class:'fr-hint' }, (row.candidates.some(c => c.guess) ? 'Suggested from the shop title (check it): ' : '') + 'Shop title: ' + (row.candidates[0] ? row.candidates[0].product : '') + ' (' + (row.candidates[0] && row.candidates[0].cultivarSource || 'cultivar unknown, check by hand') + ')'),
      cvIn, h('label', { class:'fr-opt', style:'margin-top:6px' }, sp, 'No cultivar: these values describe the species'));
    cvBox.cultivar = () => sp.checked ? '' : cvIn.value.trim();
  }
  const note = h('input', { type:'text', class:'fr-note', placeholder:'Note (optional)', value:row.note || '' });
  const msg = h('span', { class:'fr-err' });
  const act = async (status) => {
    msg.textContent = '';
    let value = null, cv = null;
    if (status === 'approved') {
      value = ed.get();
      if (value == null) { msg.textContent = 'Fill in a valid value first.'; return; }
      if (cvBox) { cv = cvBox.cultivar(); if (cv === '' && !cvBox.querySelector('input[type=checkbox]').checked) { msg.textContent = 'Say which cultivar this is, or tick "No cultivar".'; return; } }
    }
    try { await decide(row, status, value, cv, note.value.trim()); render(); } catch (e) { msg.textContent = e.message; }
  };
  // Same shop, same field, same page text on other pending rows: one click approves this value for all of them
  // (made for texts such as "På våren" that have to be typed by hand once, not 85 times).
  let same = [], sameBtn = null;
  if (row.status === 'pending' && row.cv_state !== 'unknown' && row.candidates.length === 1) {
    const c0 = row.candidates[0];
    same = S.rows.filter(r => r.id !== row.id && r.status === 'pending' && r.cv_state !== 'unknown' && r.field === row.field && r.candidates.length === 1 && r.candidates[0].supplier === c0.supplier && r.candidates[0].raw === c0.raw);
    if (same.length) {
      let armed = false;
      sameBtn = h('button', { type:'button', class:'btn sm primary fr-same', title:'Approve the value in the box for this row and every other pending row with the same shop, field and page text', on:{ click:async () => {
        msg.textContent = '';
        const value = ed.get();
        if (value == null) { msg.textContent = 'Fill in a valid value first.'; return; }
        if (!armed) { armed = true; sameBtn.textContent = `Click again: approve for this and ${same.length} other row(s)`; return; }
        sameBtn.disabled = true;
        try { await decide(row, 'approved', value, null, note.value.trim()); for (const r of same) await decide(r, 'approved', value, null, note.value.trim()); render(); }
        catch (e) { msg.textContent = e.message; sameBtn.disabled = false; armed = false; sameBtn.textContent = `Approve for this and ${same.length} other row(s) with the same text`; }
      } } }, `Approve for this and ${same.length} other row(s) with the same text`);
    }
  }
  const acts = h('div', { class:'fr-acts' }, note,
    row.status === 'pending' ? [h('button', { type:'button', class:'btn sm primary fr-ok', on:{ click:() => act('approved') } }, 'Approve value'), sameBtn, h('button', { type:'button', class:'btn sm fr-no', on:{ click:() => act('rejected') } }, 'Reject')]
      : [h('button', { type:'button', class:'btn sm', on:{ click:async () => { try { await reopenRow(row); render(); } catch (e) { msg.textContent = e.message; } } } }, 'Re-open'),
         row.status === 'approved' ? h('span', { class:'fr-hint' }, 'Approved: ' + fmt(row.chosen)) : null],
    msg);
  return h('div', { class:'fr-row fr-' + row.status }, head, tbl, cvBox, row.status === 'pending' ? [h('div', { class:'fr-hint' }, 'Value to approve (change it if the shops are wrong or unclear):'), ed] : null, acts);
}

// ---- admin dashboard section ------------------------------------------------------------------------------
function adminHTML() {
  const n = S.loaded || S.off ? S.rows.filter(r => r.status === 'pending').length : null;
  return '<p class="muted">' + esc('Supplier facts that Artie staged from the shops. Approve, edit or reject them here; Artie then writes the approved ones into the species pages. Works offline too (download first).') + '</p>' +
    (n != null ? '<p>' + esc(n + ' to decide (as last loaded)') + '</p>' : '') +
    '<div class="acts"><a class="btn sm primary" href="#facts">' + esc('Open the review screen') + '</a></div>';
}
return { open, adminHTML };
})();
function factsOpen(){FR.open()}
function factsAdminHTML(){return FR.adminHTML()}
