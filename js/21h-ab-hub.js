// Artblad: the Garden hub (2.15.3): one garden with tabs Overview · Plan · Calendar · Lists · Notes · Settings.
// Part 21h; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';
/* HANDOFF-2.15.3 section 3. Overview = the month line (the 2.15.1 "Now" line with the season check), the map preview
   (21e) with an Edit button, and the plants. Plan = the plan editor (19e–19i, view #mplan) with the hub header on top;
   it loads only when the tab is opened. Calendar = the 2.15.1 garden calendar. Lists = lists linked to this garden.
   Notes and Settings = the garden settings page (#projects; its "notes" part holds the garden's notes and lists),
   with the hub header on top. Phone: Overview · Plan · Calendar · Lists · More ▾ (Notes, Settings). */

const AB_HUB={tab:'overview',more:false,menu:false};
const AB_HUBT=[['overview','Overview','Översikt','Overzicht'],['plan','Plan','Plan','Plan'],['calendar','Calendar','Kalender','Kalender'],['lists','Lists','Listor','Lijsten'],['notes','Notes','Anteckningar','Notities'],['settings','Settings','Inställningar','Instellingen']];
const abHubLab=t=>{const x=AB_HUBT.find(a=>a[0]===t)||AB_HUBT[0];return tr(x[1],x[2],x[3])};

function abHubGo(t){
  if(!AB_HUBT.some(a=>a[0]===t))t='overview';
  AB_HUB.tab=t;AB_HUB.more=false;AB_HUB.menu=false;AB_G.list=false;
  const g=abCur();if(g){pjSet(g.id);store.set('ab.lastgarden',g.id)}
  if(t==='plan'){show('mplan');return}
  if(t==='settings'||t==='notes'){abGtab=t==='notes'?'notes':(abGtab==='notes'?'site':abGtab);show('projects');return}
  show('garden');
}
// Site line: zone · coldest last winter · plants in places · primary garden.
function abHubSite(g){
  const n=pjPlantings(g.id).filter(p=>!isEnc(p)&&p.status!=='removed'&&p.status!=='dead'),np=new Set(n.map(p=>plPlaceName(p)).filter(Boolean)).size,prim=abPrimary();
  return [abSiteLine(g),n.length+' '+(n.length===1?tr('plant','planta','plant'):tr('plants','plantor','planten'))+(np?' '+tr('in','på','op')+' '+np+' '+(np===1?tr('place','plats','plek'):tr('places','platser','plekken')):''),prim&&prim.id===g.id?tr('primary garden','huvudträdgård','hoofdtuin'):''].filter(Boolean).join(' · ');
}
// The header: garden switcher ▾, site line, account button (phone) and the tabs.
function abHubHeader(g){
  const gs=abGardens(),prim=abPrimary(),lap=abLaptop(),t=AB_HUB.tab;
  const menu='<div class="ab-menu" data-hubmenu'+(AB_HUB.menu?'':' hidden')+'>'+gs.map(x=>'<button type="button" data-act="ab-hopen" data-id="'+esc(x.id)+'"><span>'+esc(pjName(x.id))+'</span>'+(prim&&prim.id===x.id?abChip(tr('Primary','Huvud','Hoofd'),'forest'):'')+'</button>').join('')+
    '<div class="ab-sep"></div><a href="#gstart">'+esc(tr('Start a garden','Starta en trädgård','Begin een tuin'))+'</a><a href="#projects" data-act="ab-hall">'+esc(tr('All my gardens','Alla mina trädgårdar','Al mijn tuinen'))+'</a></div>';
  const tabBtn=(k,lab,extra)=>'<button type="button" role="tab" class="ab-htab" data-act="ab-htab" data-k="'+k+'" aria-selected="'+(t===k)+'" tabindex="'+(t===k?0:-1)+'"'+(extra||'')+'>'+esc(lab)+'</button>';
  const inMore=t==='notes'||t==='settings';
  const tabs=lap?AB_HUBT.map(a=>tabBtn(a[0],tr(a[1],a[2],a[3]))).join('')
    :AB_HUBT.slice(0,4).map(a=>tabBtn(a[0],tr(a[1],a[2],a[3]))).join('')+
      '<span class="ab-hmore"><button type="button" role="tab" class="ab-htab" data-act="ab-hmore" aria-haspopup="menu" aria-expanded="'+AB_HUB.more+'" aria-selected="'+inMore+'" tabindex="'+(inMore?0:-1)+'">'+esc(inMore?abHubLab(t):tr('More','Mer','Meer'))+' ▾</button>'+
      '<span class="ab-menu ab-hmenu" role="menu"'+(AB_HUB.more?'':' hidden')+'>'+AB_HUBT.slice(4).map(a=>'<button type="button" role="menuitem" data-act="ab-htab" data-k="'+a[0]+'">'+esc(tr(a[1],a[2],a[3]))+'</button>').join('')+'</span></span>';
  return '<div class="ab-hubhead"><div class="ab-tophead"><div class="ab-switch"><button type="button" data-menu="1" data-act="ab-hmenu" aria-expanded="'+AB_HUB.menu+'">'+esc(pjName(g.id))+'</button>'+menu+'</div>'+abAcct()+'</div>'+
    '<p class="ab-sub">'+esc(abHubSite(g))+(prim&&prim.id!==g.id&&gs.length>1?' · <button type="button" class="ab-linkbtn" data-act="ab-hprim" data-id="'+esc(g.id)+'">'+esc(tr('Make this my primary garden','Gör till min huvudträdgård','Maak dit mijn hoofdtuin'))+'</button>':'')+'</p><div class="ab-htabs" role="tablist" aria-label="'+esc(tr('Garden','Trädgård','Tuin'))+'">'+tabs+'</div></div>';
}
// On the plan editor and the settings page: the same header on top (in a slot of its own).
function abHubHead(v){
  const sec=$('#v-'+v),g=abCur();if(!sec||!g)return;
  if(v==='mplan')AB_HUB.tab='plan';else if(v==='projects'&&AB_HUB.tab!=='notes')AB_HUB.tab=abGtab==='notes'?'notes':'settings';
  let h=sec.querySelector(':scope > .ab-hubslot');if(!h){h=document.createElement('div');h.className='ab-hubslot';sec.insertBefore(h,sec.firstChild)}
  h.innerHTML=abHubHeader(g);sec.classList.add('ab-inhub');sec.classList.toggle('ab-hub-notes',AB_HUB.tab==='notes');
  if(v==='projects'){const prim=abPrimary(),slot=sec.querySelector('.ab-hubprim');const html=AB_HUB.tab==='settings'?'<div class="ab-hubprim acts">'+(prim&&prim.id===g.id?abChip(tr('Primary garden: opens when the app starts','Huvudträdgård: öppnas när appen startar','Hoofdtuin: opent bij het starten van de app'),'forest'):abBtn(tr('Make primary garden','Gör till huvudträdgård','Maak hoofdtuin'),{act:'ab-gprim',attrs:' data-id="'+esc(g.id)+'"'}))+'</div>':'';
    if(slot)slot.outerHTML=html||'<div class="ab-hubprim" hidden></div>';else h.insertAdjacentHTML('afterend',html||'<div class="ab-hubprim" hidden></div>')}
}

/* ---------- Overview, Calendar, Lists (inside #abGarden) ---------- */
// "November: Harvest: skirret · Plant: red oak" and the season check under it.
function abNowText(g){
  // 2.17.7: "Plant:" only for species still to be planted (planned records, plan shapes not marked planted).
  const rows=abCalRows(g),mo=new Date().getMonth();
  const now=AB_CALK.map(k=>{const n=k[0]==='cal1'?abPlantNowNames(g,rows,mo+1):rows.filter(r=>abCalMonths(r.x,k[0]).indexOf(mo+1)>=0).map(r=>r.name);return n.length?tr(k[2],k[3],k[4])+': '+n.join(', '):''}).filter(Boolean);
  const sow=abSowNowText(g);if(sow)now.unshift(sow); // 2.18.0: dated steps first
  return now.join(' · ');
}
function abMonthLine(g){
  const mo=new Date().getMonth(),nt=abNowText(g),due=abDueCount(g),se=abSeason();
  const chk=due&&se?'<a class="ab-mline-chk" href="#check">'+esc((se==='w'?tr('Winter check: ','Vinterkoll: ','Wintercontrole: '):tr('Summer check: ','Sommarkoll: ','Zomercontrole: '))+due+' '+(due===1?tr('plant left','planta kvar','plant over'):tr('plants left','plantor kvar','planten over')))+' ›</a>':'';
  return '<section class="ab-card ab-mline"><div><p><b>'+esc(abMonName(mo))+':</b> '+esc(nt||tr('Nothing in your garden this month','Inget i din trädgård den här månaden','Niets in je tuin deze maand'))+'</p>'+chk+'</div>'+
    '<button type="button" class="ab-btn ab-btn-quiet" data-act="ab-htab" data-k="calendar">'+esc(tr('Calendar','Kalender','Kalender'))+' ›</button></section>';
}
function abHubPlantRows(g){
  const ps=pjPlantings(g.id).filter(p=>!isEnc(p)&&p.status!=='removed').sort((a,b)=>plTitle(a).localeCompare(plTitle(b)));
  const rows=ps.slice(0,8).map(p=>{const k=abPvKind(p.status||'alive');return '<a class="ab-prow" href="#p-'+esc(p.id)+'"><span class="ab-pv-dot ab-pv-'+(k||'ok')+'" aria-hidden="true"></span><span><b>'+esc(plTitle(p))+'</b><span class="ab-note"> '+esc(plPlaceName(p)||'')+'</span></span>'+abStatus(p.status)+'</a>'}).join('');
  return '<section class="ab-card ab-hplants"><p class="ab-label">'+esc(tr('All my plants','Alla mina växter','Al mijn planten'))+'</p>'+(rows||'<p class="ab-note">'+esc(tr('No plants yet: Record + › New planting.','Inga växter än: Notera + › Ny plantering.','Nog geen planten: Noteer + › Nieuwe aanplant.'))+'</p>')+
    (ps.length?'<a class="ab-linkrow2" href="#gplants">'+esc(tr('All ','Alla ','Alle ')+ps.length+' '+(ps.length===1?tr('plant','planta','plant'):tr('plants','plantor','planten')))+' ›</a>':'')+'</section>';
}
function abHubLists(g){
  const ls=(state.lists||[]).filter(l=>l.project===g.id).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  return '<section class="ab-card"><h2 class="ab-card-title">'+esc(tr('Lists for ','Listor för ','Lijsten voor ')+pjName(g.id))+'</h2><p class="ab-note">'+esc(tr('Only lists linked to this garden.','Bara listor kopplade till den här trädgården.','Alleen lijsten die aan deze tuin gekoppeld zijn.'))+' <a href="#mylists">'+esc(tr('Personal lists and lists from others are under My lists','Personliga listor och andras listor finns under Mina listor','Persoonlijke lijsten en lijsten van anderen staan onder Mijn lijsten'))+' ›</a></p>'+
    '<div class="ab-lcards">'+(ls.length?ls.map(abListCard).join(''):'<p class="ab-note">'+esc(tr('No lists for this garden yet.','Inga listor för den här trädgården än.','Nog geen lijsten voor deze tuin.'))+'</p>')+'</div>'+
    (projCanEdit(g.id)?'<div class="acts">'+abBtn('+ '+tr('New list for this garden','Ny lista för den här trädgården','Nieuwe lijst voor deze tuin'),{act:'ab-lnew',attrs:' data-garden="'+esc(g.id)+'"'})+'</div>':'')+'</section>';
}
// abGarden (21c) keeps the start screen and the "All my plants" screen; the hub replaces the rest.
{const g0=abGarden;abGarden=function(){
  const box=$('#abGarden');if(!box)return;const gs=abGardens();
  if(!gs.length||AB_G.list){g0();return}
  const g=abCur();if(!g)return;pjSet(g.id);store.set('ab.lastgarden',g.id);abSummary(g);
  if(['overview','calendar','lists'].indexOf(AB_HUB.tab)<0)AB_HUB.tab='overview';
  const t=AB_HUB.tab,lap=abLaptop();let body='';
  if(t==='overview')body=lap?abMonthLine(g)+'<div class="ab-gv2"><div>'+abPvSlot()+'</div><div>'+abPvSidePanel(g)+'</div></div>':abPvSlot()+abMonthLine(g)+abHubPlantRows(g);
  else if(t==='calendar')body=abCalHTML(g);
  else body=abHubLists(g);
  box.innerHTML=abHubHeader(g)+'<div class="ab-hubbody" role="tabpanel">'+body+'</div>';
  if(t==='overview'){abPvMount(g);abPvEditBtn(g)}
}}
// The Edit button on the map preview (editors): opens the Plan tab.
function abPvEditBtn(g){
  const m=$('#abPvMap');if(!m)return;let b=$('#abPvEdit');
  if(!projCanEdit(g.id)){if(b)b.remove();return}
  if(!b){b=document.createElement('a');b.id='abPvEdit';b.className='ab-pv-edit';m.appendChild(b)}
  b.href='#garden/plan';b.innerHTML=abIcon('pen',16,2)+'<span>'+esc(tr('Edit','Redigera','Bewerken'))+'</span>';
}

/* ---------- leaving a garden: leave_project (v16; fix list F3) ---------- */
async function abLeave(pid){
  pid=pid||(pjActive()&&pjActive().id);if(!pid)return;
  try{
    if(SB){const r=await SB.rpc('leave_project',{p_project:pid});if(r.error){if(/42883|leave_project|PGRST202/.test(String(r.error.code||r.error.message||'')))await pjMemberDel(meUid());else throw r.error}else await loadAll()}
    else await pjMemberDel(meUid());
    if(AB_PRIMARY===pid)AB_PRIMARY=null;if(store.get('ab.lastgarden')===pid)store.set('ab.lastgarden','');if(store.get('ab.primary')===pid)store.set('ab.primary','');
    toast(tr('You left the garden.','Du har lämnat trädgården.','Je hebt de tuin verlaten.'));location.hash='garden';
  }catch(e){toast(errMsg(e),'err')}
}

/* ---------- clicks ---------- */
document.addEventListener('click',e=>{
  if(!abNew())return;const a=e.target.closest&&e.target.closest('[data-act]');if(!a)return;const act=a.dataset.act;
  if(act==='ab-htab'){e.preventDefault();const k=a.dataset.k,h='#'+(k==='overview'?'garden':'garden/'+k);if(location.hash===h)abHubGo(k);else location.hash=h;return}
  if(act==='ab-hmore'){AB_HUB.more=!AB_HUB.more;const m=a.parentNode.querySelector('.ab-hmenu');if(m)m.hidden=!AB_HUB.more;a.setAttribute('aria-expanded',AB_HUB.more);return}
  if(act==='ab-hmenu'){AB_HUB.menu=!AB_HUB.menu;const m=a.parentNode.querySelector('[data-hubmenu]');if(m)m.hidden=!AB_HUB.menu;a.setAttribute('aria-expanded',AB_HUB.menu);return}
  if(act==='ab-hprim'){abSetPrimary(a.dataset.id).then(()=>{if(AB_VIEW==='garden')abGarden();else abHubHead(AB_VIEW)});return}
  if(act==='ab-hopen'){AB_HUB.menu=false;pjSet(a.dataset.id);store.set('ab.lastgarden',a.dataset.id);AB_PV.pid='';abHubGo(AB_HUB.tab);abNav();return}
  if(act==='ab-hall'){abGtab='site';return}
},true);
// Arrow keys move between the hub tabs.
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t.classList||!t.classList.contains('ab-htab')||(e.key!=='ArrowRight'&&e.key!=='ArrowLeft'))return;
  const ts=[...t.closest('.ab-htabs').querySelectorAll('.ab-htab')];const i=ts.indexOf(t),n=ts[(i+(e.key==='ArrowRight'?1:-1)+ts.length)%ts.length];if(n){n.focus();e.preventDefault()}
});

/* Fix list F5 (5 Dec): the primary garden does not follow the garden you open. The app starts on the primary garden;
   a garden opened in the switcher stays open for this visit only. The device fallback for the primary garden
   (when the account has none stored) is its own key ab.primary, set only by "Make primary". */
{const last=store.get('ab.lastgarden');if(!store.get('ab.primary')&&last)store.set('ab.primary',last);if(document.documentElement.dataset.ui==='new')PJ='';}
