// Artblad: the 2.15.0 layout core: words, icons, design-system pieces, navigation (TabBar / SideNav), routes, settings,
// the old-layout switch, primary garden, trash notices, the lasting saved/offline status and the offline outbox.
// Part 21a; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';
/* The new layout follows the design system "Artblad design system" (29 Nov 2026) and the handoff HANDOFF-2.15.0:
   Garden · Species · Record + · Choose · More (phone: bottom TabBar; from 900 px: SideNav on spruce). "Use the old layout"
   (More > Settings) brings back the 2.14 header, dock and Home on this device; every new data feature is optional there. */

/* ---------- words in one place (working names; final Swedish names wait for the public name, P0) ---------- */
const AB_W={
  garden:['Garden','Trädgård','Tuin'],species:['Species','Arter','Soorten'],record:['Record','Notera','Noteer'],choose:['Choose','Välj','Kies'],
  more:['More','Mer','Meer'],plan:['Garden plan','Trädgårdsplan','Tuinplan'],start:['Start','Starta','Start'],review:['Review queue','Granskningskö','Beoordelingswachtrij']
};
const abW=k=>tr(AB_W[k][0],AB_W[k][1],AB_W[k][2]);
const abLayout=()=>document.documentElement.dataset.ui==='old'?'old':'new';
const abNew=()=>abLayout()==='new';
const abLaptop=()=>matchMedia('(min-width:900px)').matches;

/* ---------- icons (design system UI icons + fact-sheet pictograms; 24 px grid, round caps, currentColor) ---------- */
const AB_UI={
  garden:'<path d="M5 20c0-9 6-15 15-15 0 9-6 15-15 15z"/><path d="M5 20l8-8"/>',
  species:'<path d="M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z"/><path d="M5 16a4 4 0 0 1 4-4h10"/>',
  choose:'<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  more:'<path d="M4 7h16M4 12h16M4 17h16"/>',plus:'<path d="M12 5v14M5 12h14"/>',
  plan:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  warn:'<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',check:'<path d="M5 12l4 4 10-10"/>',
  snow:'<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
  thermo:'<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',
  admin:'<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
  camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  sprout:'<path d="M12 21v-9"/><path d="M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 10c0-3.5 2.5-5.5 7-5.5 0 3.5-2.5 5.5-7 5.5z"/>',
  basket:'<path d="M4 10h16l-2 9H6z"/><path d="M8 10l4-6 4 6"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  dots:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>'
};
const AB_PIC={
  'light:sun':'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  'moist:3':'<path d="M12 3.5c3 4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2.5-6 5.5-10z"/><path d="M6.7 14.2h10.6a5.5 5.5 0 0 1-10.6 0z" fill="currentColor"/>',
  'layer:ground':'<path d="M3 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 21h18"/>'
};
const abIcon=(n,s,sw)=>'<svg width="'+(s||22)+'" height="'+(s||22)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(sw||1.8)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(AB_UI[n]||AB_PIC[n]||'')+'</svg>';
const AB_LOGO='<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="18" fill="#1f3a2c"/><path d="M8 84 C22 79 36 86 52 82 C68 78 82 85 92 81 V92 H8 Z" fill="#8fa66a"/><path d="M28 12 L39 32 H34 L44 50 H37 L47 70 H9 L19 50 H12 L22 32 H17 Z" fill="#e9efe4"/><rect x="59.5" y="28" width="5" height="54" fill="#fff"/><ellipse cx="62" cy="31" rx="11" ry="14" fill="#8fa66a"/><circle cx="81" cy="70" r="10" fill="#8fa66a"/><circle cx="80" cy="70" r="2.4" fill="#d23a3f"/></svg>';

/* ---------- design-system pieces as HTML strings (port of components/bundle.js) ---------- */
const abBtn=(label,o)=>{o=o||{};const c='ab-btn ab-btn-'+(o.v||'secondary')+(o.block?' ab-btn-block':'')+(o.cls?' '+o.cls:''),a=o.attrs||'';const kids=(o.icon?abIcon(o.icon,20):'')+'<span>'+esc(label)+'</span>';
  return o.href?'<a class="'+c+'" href="'+esc(o.href)+'"'+a+'>'+kids+'</a>':'<button type="button" class="'+c+'"'+(o.act?' data-act="'+o.act+'"':'')+a+(o.disabled?' disabled':'')+'>'+kids+'</button>'};
const abChip=(text,tone,o)=>{o=o||{};return '<span class="ab-chip'+(tone&&tone!=='neutral'?' ab-tone-'+tone:'')+(o.cls?' '+o.cls:'')+'"'+(o.title?' title="'+esc(o.title)+'"':'')+'>'+(o.dot?'<span class="ab-dot"></span>':'')+esc(text)+'</span>'};
const abFChip=(text,on,attrs)=>'<button type="button" class="ab-chip" aria-pressed="'+(on?'true':'false')+'"'+(attrs||'')+'>'+esc(text)+'</button>';
const AB_STATUS={planned:['sky','Planned','Planerad','Gepland'],alive:['forest','Alive','Lever','Leeft'],thriving:['solid','Thriving','Frodas','Gedijt'],struggling:['amber','Struggling','Kämpar','Heeft het moeilijk'],
  dead:['lingon','Dead','Död','Dood'],removed:['neutral','Removed','Borttagen','Verwijderd'],unknown:['neutral','Unknown','Okänd','Onbekend']};
const abStatus=s=>{const x=AB_STATUS[s||'alive']||AB_STATUS.alive;return abChip(tr(x[1],x[2],x[3]),x[0],{dot:true,cls:'ab-st'})};
const abLimitChip=()=>abChip(tr('Limit test','Gränstest','Grenstest'),'sky',{cls:'ab-limit',title:tr('Planted where the fit check warned: a test of the plant’s limits','Planterad där passformen varnade: ett test av växtens gränser','Geplant waar de passingscheck waarschuwde: een test van de grenzen van de plant')});
const abCard=(inner,o)=>{o=o||{};return '<section class="ab-card'+(o.cls?' '+o.cls:'')+'"'+(o.id?' id="'+o.id+'"':'')+'>'+(o.label?'<p class="ab-label">'+esc(o.label)+'</p>':'')+(o.title?'<h3 class="ab-card-title">'+esc(o.title)+'</h3>':'')+inner+'</section>'};
const abDue=o=>{const pct=o.total?Math.round((o.done||0)/o.total*100):0;return '<a class="ab-card ab-card-due" href="'+esc(o.href||'#')+'"'+(o.act?' data-act="'+o.act+'"':'')+'><p class="ab-label">'+esc(o.label||tr('Due now','Dags nu','Nu aan de beurt'))+'</p><p class="ab-due-title">'+esc(o.title)+'</p>'+
  '<div class="ab-track" role="progressbar" aria-valuemin="0" aria-valuemax="'+(o.total||1)+'" aria-valuenow="'+(o.done||0)+'"><span style="width:'+pct+'%"></span></div>'+(o.note?'<p class="ab-note">'+esc(o.note)+'</p>':'')+'<span class="ab-action">'+esc(o.action||tr('Continue','Fortsätt','Verder'))+' ›</span></a>'};
const abRow=(title,meta,trail,o)=>{o=o||{};const inner='<span class="ab-row-main"><span class="ab-row-title">'+title+'</span>'+(meta?'<span class="ab-row-meta">'+meta+'</span>':'')+'</span>'+(trail?'<span class="ab-row-end">'+trail+'</span>':'');
  return o.href?'<a class="ab-row" href="'+esc(o.href)+'">'+inner+'</a>':o.act?'<button type="button" class="ab-row" data-act="'+o.act+'"'+(o.attrs||'')+'>'+inner+'</button>':'<div class="ab-row">'+inner+'</div>'};
const abSeg=(opts,val,attr)=>'<div class="ab-seg" role="group">'+opts.map(o=>'<button type="button" '+attr+'="'+esc(o[0])+'" aria-pressed="'+(String(val)===String(o[0]))+'">'+esc(o[1])+'</button>').join('')+'</div>';

/* ---------- settings: layout, theme ---------- */
function abSetLayout(l){store.set('ab.ui',l);document.documentElement.dataset.ui=l;abNav();dockSize&&dockSize();route()}
function abSetTheme(t){store.set('ab.theme',t||'');if(t)document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme}

/* ---------- navigation ---------- */
const abActive=v=>({garden:'garden',check:'garden',gstart:'garden',projects:'garden',plantings:'garden',planting:'garden',capture:'garden',mplan:'plan',plan:'plan',
  overview:'species',sheet:'species',add:'species',compare:'species',gaps:'more',lists:'more',calendar:'more',pick:'choose',more:'more',help:'more',trash:'more',me:'more',
  admin:'admin',autofill:'more',join:'more',home:'garden'})[v]||'';
let AB_VIEW='';
function abBadge(){if(!isAdmin())return false;try{return REV.flags.length+species.filter(s=>{const r=REV.st.get(s.sid);return r&&r.stale}).length+afRows.filter(r=>r.status==='open').length>0}catch(e){return false}}
// After every data refresh: the navigation and the new screen on show.
function abRefresh(){if(!abNew())return;abNav();const v=AB_VIEW;if(v==='garden')abGarden();else if(v==='more')abMore();else if(v==='check')abCheck();else if(v==='planting')abPlantExtras();else if(v==='sheet')abSheetExtras();else if(v==='overview')abListHead();else if(v==='pick')abChooseHead();else if(v==='projects')abGset();abOutboxStatus()}
function abNav(){
  let el=$('#abNav');if(!el){el=document.createElement('div');el.id='abNav';document.body.appendChild(el)}
  const a=abActive(AB_VIEW),visitor=!(state.projects||[]).length,due=abDueCount()>0,adm=isAdmin(),dot=abBadge();
  const tab=(id,href,label,icon,extra)=>'<a href="'+href+'" class="ab-tab" '+(a===id?'aria-current="page"':'')+'>'+abIcon(icon)+'<span>'+esc(label)+'</span>'+(extra||'')+'</a>';
  const side=(id,href,label,icon,extra)=>'<a href="'+href+'" class="ab-side-item" '+(a===id?'aria-current="page"':'')+'>'+abIcon(icon,18)+esc(label)+(extra||'')+'</a>';
  const g=abPrimary();
  el.innerHTML='<nav class="ab-tabbar" aria-label="Main">'+tab('garden','#garden',abW('garden'),'garden',due?'<i class="ab-tdot due" aria-label="'+esc(tr('A check is due','En koll väntar','Een controle staat klaar'))+'"></i>':'')+tab('species','#overview',abW('species'),'species')+
      '<a href="#record" class="ab-tab ab-plus" aria-label="'+esc(visitor?tr('Start a garden','Starta en trädgård','Begin een tuin'):abW('record'))+'"><span class="ab-plus-disc">'+abIcon('plus',26,2.2)+'</span><span>'+esc(visitor?abW('start'):abW('record'))+'</span></a>'+
      tab('choose','#choose',abW('choose'),'choose')+tab('more','#more',abW('more'),'more',adm&&dot?'<i class="ab-tdot" aria-label="'+esc(tr('Something waits for review','Något väntar på granskning','Er wacht iets op beoordeling'))+'"></i>':'')+'</nav>'+
    '<nav class="ab-side" aria-label="Main"><a class="ab-side-brand" href="#garden">'+AB_LOGO+'<span>Skogsträdgårdens artblad</span></a>'+
      (g?'<div class="ab-side-small">'+esc(pjName(g.id))+' · '+esc(tr('primary garden','huvudträdgård','hoofdtuin'))+'</div>':'')+
      '<a href="#record" class="ab-side-item ab-side-record">'+abIcon('plus',18,2.2)+esc(visitor?tr('Start a garden','Starta en trädgård','Begin een tuin'):abW('record'))+'</a>'+
      side('garden','#garden',abW('garden'),'garden',due?'<i class="ab-tdot due"></i>':'')+side('plan','#mplan',abW('plan'),'plan')+side('species','#overview',abW('species'),'species')+side('choose','#choose',abW('choose'),'choose')+
      '<div class="ab-side-sep"></div>'+side('more','#more',abW('more'),'more')+(adm?side('admin','#admin',abW('review'),'admin',dot?'<i class="ab-tdot"></i>':''):'')+'</nav>';
}

/* ---------- routes (hooked into route() and show() in 21-ui) ---------- */
// Returns true when the new layout handled the hash. Old hashes keep working; #home and an empty hash follow the start rule.
function abRoute(h){
  if(!abNew())return false;
  if(h==='home'||h===''){location.replace('#'+((state.projects||[]).length||!loaded?'garden':'overview'));return true}
  if(h==='garden'){show((state.projects||[]).length||!loaded?'garden':'overview');return true}
  if(h==='record'){abRecordOpen();if(!AB_VIEW)show('garden');history.replaceState(null,'',location.pathname+location.search+'#'+(AB_VIEW||'garden'));return true}
  if(h==='choose'||h==='pick'){if(h==='pick'){location.replace('#choose');return true}show('pick');return true}
  if(['more','gstart','check'].indexOf(h)>=0){show(h);return true}
  if(h==='gset'){show('projects');return true}
  return false;
}
function abShown(v){
  AB_VIEW=v;abNav();if(!abNew())return;
  if(v==='garden')abGarden();if(v==='more')abMore();if(v==='gstart')abStart();if(v==='check')abCheck();
  if(v==='pick')abChooseHead();if(v==='projects')abGset();if(v==='sheet')abSheetExtras();if(v==='planting')abPlantExtras();if(v==='overview')abListHead();
  if(v!=='overview'&&!abNoticeShown)abTrashNotice();
}

/* ---------- primary garden (v16 user_prefs; default: the last garden opened on this device, else the first) ---------- */
let AB_PRIMARY=null; // from user_prefs; null = not known (offline or no v16)
const abGardens=()=>(state.projects||[]).slice().sort((a,b)=>String(pjName(a.id)).localeCompare(String(pjName(b.id))));
function abPrimary(){
  const gs=state.projects||[];if(!gs.length)return null;
  const id=AB_PRIMARY&&pjById(AB_PRIMARY)?AB_PRIMARY:(store.get('ab.primary')&&pjById(store.get('ab.primary'))?store.get('ab.primary'):abGardens()[0].id);
  return pjById(id);
}
// The garden shown on Garden: the one chosen in the switcher this session, else the primary one.
function abCur(){const p=PJ&&pjById(PJ);return p||abPrimary()}
async function abSetPrimary(id){
  AB_PRIMARY=id;store.set('ab.primary',id);store.set('ab.lastgarden',id);
  if(SB&&meUid()){try{const r=await SB.from('user_prefs').upsert({user_id:meUid(),primary_project:id,updated_at:new Date().toISOString()});if(r.error)throw r.error;
    toast(tr('Primary garden: ','Huvudträdgård: ','Hoofdtuin: ')+pjName(id))}catch(e){toast(tr('Saved on this device only (database update v16 missing or offline).','Sparat bara på den här enheten (databasuppdatering v16 saknas eller offline).','Alleen op dit apparaat bewaard (database-update v16 ontbreekt of offline).'),'err')}}
  abNav();if(AB_VIEW==='garden')abGarden();if(AB_VIEW==='more')abMore();
}
async function abLoadPrefs(){
  if(!SB||!meUid())return;try{const r=await SB.from('user_prefs').select('primary_project').eq('user_id',meUid()).maybeSingle();if(!r.error&&r.data)AB_PRIMARY=r.data.primary_project||null}catch(e){}
}

/* ---------- a garden moved to the trash by its owner: tell its members once (no email) ---------- */
let abNoticeShown=false;
function abTrashNotice(){
  const me=meUid();if(!me)return;const seen=(store.get('ab.trnote')||'').split(',').filter(Boolean);
  const list=(state.trashPj||[]).filter(p=>{const m=META.get(p.id)||{};return projRole(p.id)!=='owner'&&m.deletedBy&&m.deletedBy!==me&&seen.indexOf(p.id)<0});
  if(!list.length)return;abNoticeShown=true;
  const p=list[0],m=META.get(p.id)||{};
  abStatusSet(pjName(p.id)+' '+tr('was moved to the trash by its owner','flyttades till papperskorgen av sin ägare','is door de eigenaar naar de prullenbak verplaatst')+(PROFILES.get(m.deletedBy)?' ('+PROFILES.get(m.deletedBy)+')':'')+'.','note',()=>{store.set('ab.trnote',seen.concat(list.map(x=>x.id)).join(','))});
}

/* ---------- lasting status line (saved / offline / waiting) instead of disappearing notices ---------- */
function abStatusSet(text,kind,onClose){
  let el=$('#abStatus');if(!el){el=document.createElement('div');el.id='abStatus';el.className='ab-status';el.setAttribute('role','status');document.body.appendChild(el)}
  if(!text){el.hidden=true;return}
  el.innerHTML=esc(text)+(onClose?' <button type="button" class="ab-btn-quiet ab-btn" style="min-height:24px;padding:0 6px" data-act="ab-status-x" aria-label="'+esc(tr('Close','Stäng','Sluiten'))+'">×</button>':'');
  el.hidden=false;el.dataset.kind=kind||'';abStatusSet.close=onClose||null;
}

/* ---------- offline outbox: records saved without a connection are kept on this phone and sent later ---------- */
/* ---------- Offline outbox (2.15.0 for plant records; 2.16.2 for species sheets, sources, observations, photos) ----------
   Ruben 9 Dec: edit and add species sheets (sources included) for many species while travelling; everything is sent
   when the connection is back, hours or days later.
   - Saves that fail for lack of a connection (or are made while the phone says it is offline) go to the outbox
     (localStorage ab.outbox: {table,id,data,uid,at,err?}). Photos go to IndexedDB (artblad-outbox/ph) with their thumbnail.
   - Every row has its id before it is sent, so sending twice is harmless (upsert). Items carry the user id: only the
     account that made them sends them.
   - Waiting rows are laid over the data after every load (online or the offline copy), so they show at once and after
     a restart without a connection.
   - Sending: when the browser says "online", every minute while something waits, when the app comes to the front, and
     with "Send now" (More). Photos first, then sheets, observations, plant records. A row the database refuses (not a
     network problem) stays with its reason and is shown under More; the rest still go.
   - An expired sign-in after days offline is renewed first; if that is not possible, the items wait for sign-in. */
const AB_OUT_TABLES=['entries','obs','plantings'];
const abNetErr=e=>!navigator.onLine||/fetch|network|load failed|timed? ?out|offline/i.test(String((e&&(e.message||e.error_description))||e||''));
const abAuthErr=e=>/jwt|token|expired|not authenticated|401|refresh/i.test(String((e&&(e.message||e.error_description||e.code))||e||''));
const abOutbox=()=>{try{return JSON.parse(store.get('ab.outbox')||'[]')}catch(e){return []}};
const abOutSet=box=>store.set('ab.outbox',JSON.stringify(box));
const abOutMine=()=>{const u=meUid();return abOutbox().filter(x=>!x.uid||x.uid===u)};
let AB_PH_N=0;
function abOutboxStatus(){
  const box=abOutMine(),n=box.length+AB_PH_N,bad=box.filter(x=>x.err).length;
  if(n)abStatusSet((bad?tr('Saved on this phone · ','Sparat på telefonen · ','Opgeslagen op deze telefoon · ')+bad+tr(' could not be sent (see More)',' kunde inte skickas (se Mer)',' konden niet worden verstuurd (zie Meer)'):tr('Saved on this phone · sends when you are online','Sparat på telefonen · skickas när du är uppkopplad','Opgeslagen op deze telefoon · wordt verstuurd zodra je online bent'))+' ('+n+')','out');
  else{const el=$('#abStatus');if(el&&el.dataset.kind==='out')el.hidden=true}
}
// Lay the waiting rows over what was loaded (same shape as applyRows makes), and mark them in META as mine and waiting.
function abOutboxOverlay(){
  const box=abOutMine();if(!box.length)return false;const uid=meUid();
  box.forEach(x=>{if(AB_OUT_TABLES.indexOf(x.table)<0)return;
    let o=Object.assign({id:x.id},x.data);if(x.table==='entries'&&o.fields)o=lenNorm(Object.assign(o,{fields:normFields(o.fields)}));
    const a=state[x.table]||(state[x.table]=[]),k=a.findIndex(y=>y.id===x.id);if(k<0)a.push(o);else a[k]=o;
    const m=META.get(x.id)||{kind:x.table==='entries'?'entry':x.table==='obs'?'obs':'planting',author:uid,createdAt:new Date(x.at||Date.now()).toISOString()};
    m.pending=true;m.updatedAt=new Date(x.at||Date.now()).toISOString();META.set(x.id,m)});
  return true;
}
function abOutboxAdd(table,rows){
  const box=abOutbox(),uid=meUid()||'',at=Date.now();
  rows.forEach(r=>{const i=box.findIndex(x=>x.table===table&&x.id===r.id);const it={table,id:r.id,data:r.data,uid,at};if(i<0)box.push(it);else box[i]=it});abOutSet(box);
  abOutboxOverlay();abOutboxStatus();try{refresh()}catch(e){}
}
// Photos waiting: full photo and thumbnail as blobs in IndexedDB; shown from local object URLs (PENDING_PH, 02-data).
function abPhDb(){return new Promise((ok,no)=>{if(!window.indexedDB)return no(new Error('no indexedDB'));const q=indexedDB.open('artblad-outbox',1);q.onupgradeneeded=()=>q.result.createObjectStore('ph');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})}
async function abPhOp(mode,fn){const db=await abPhDb();try{return await new Promise((ok,no)=>{const t=db.transaction('ph',mode);const st=t.objectStore('ph');let out;const q=fn(st);if(q)q.onsuccess=()=>{out=q.result};t.oncomplete=()=>ok(out);t.onerror=()=>no(t.error)})}finally{db.close()}}
const abPhPut=(id,v)=>abPhOp('readwrite',st=>st.put(v,id));
const abPhDel=id=>abPhOp('readwrite',st=>st.delete(id));
const abPhAll=()=>abPhOp('readonly',st=>st.getAll()).then(v=>v||[]);
async function abPhLoad(){try{const all=await abPhAll(),u=meUid();const mine=all.filter(x=>!x.uid||x.uid===u);mine.forEach(x=>{if(!PENDING_PH.has(x.id))PENDING_PH.set(x.id,URL.createObjectURL(x.full))});AB_PH_N=mine.length}catch(e){AB_PH_N=0}}
{const up0=PHOTOS.upload.bind(PHOTOS),th0=PHOTOS.thumb.bind(PHOTOS);
 const keep=async(id,part,blob)=>{let cur=null;try{cur=(await abPhAll()).find(x=>x.id===id)||null}catch(e){}const v=Object.assign(cur||{id,uid:meUid()||'',at:Date.now()},{[part]:blob});await abPhPut(id,v);if(part==='full'){PENDING_PH.set(id,URL.createObjectURL(blob));AB_PH_N++;abOutboxStatus()}};
 PHOTOS.upload=async function(blob){if(SB&&!navigator.onLine){const id=randHex(16);await keep(id,'full',blob);return{id}}
   try{return await up0(blob)}catch(e){if(SB&&abNetErr(e)){const id=randHex(16);await keep(id,'full',blob);return{id}}throw e}};
 PHOTOS.thumb=async function(id,blob){if(PENDING_PH.has(id)){await keep(id,'thumb',blob);return true}return th0(id,blob)};
}
// Species sheets, observations: the id is made before sending, then the row is either sent or kept.
const abSaveEntry0=Data.saveEntry.bind(Data),abSaveMany0=Data.saveMany.bind(Data);
Data.saveEntry=async function(id,doc){
  if(!SB)return abSaveEntry0(id,doc);const rid=id||newId();
  if(!navigator.onLine){luTag(doc);abOutboxAdd('entries',[{id:rid,data:doc}]);return rid}
  try{await abSaveEntry0(rid,doc);return rid}catch(e){if(abNetErr(e)){abOutboxAdd('entries',[{id:rid,data:doc}]);return rid}throw e}};
Data.saveObs=async function(doc){
  if(!SB){mem.obs.push(Object.assign({id:'local'+(++mem.n)},doc));state.obs=mem.obs.slice();refresh();return}
  const id=newId();
  if(!navigator.onLine){abOutboxAdd('obs',[{id,data:doc}]);return id}
  try{const r=await SB.from('obs').upsert({id,data:doc});if(r.error)throw r.error;await loadAll();return id}
  catch(e){if(abNetErr(e)){abOutboxAdd('obs',[{id,data:doc}]);return id}throw e}};
Data.saveMany=async function(ents,obs){
  if(!SB)return abSaveMany0(ents,obs);
  const q=()=>{ents.forEach(x=>luTag(x.data));if(ents.length)abOutboxAdd('entries',ents.map(x=>({id:x.id,data:x.data})));if(obs.length)abOutboxAdd('obs',obs.map(x=>({id:x.id,data:x.data})))};
  if(!navigator.onLine){q();return}
  try{return await abSaveMany0(ents,obs)}catch(e){if(abNetErr(e)){q();return}throw e}};
// Plant records (2.15.0): saveRow / saveRows keep the row when there is no connection.
const abSaveRow0=Data.saveRow.bind(Data),abSaveRows0=Data.saveRows.bind(Data);
Data.saveRow=async function(table,id,doc){if(SB&&AB_OUT_TABLES.indexOf(table)>=0){const rid=id||newId();if(!navigator.onLine){abOutboxAdd(table,[{id:rid,data:doc}]);return rid}
  try{return await abSaveRow0(table,rid,doc)}catch(e){if(abNetErr(e)){abOutboxAdd(table,[{id:rid,data:doc}]);return rid}throw e}}return abSaveRow0(table,id,doc)};
Data.saveRows=async function(table,rows){try{return await abSaveRows0(table,rows)}catch(e){if(SB&&AB_OUT_TABLES.indexOf(table)>=0&&abNetErr(e)){abOutboxAdd(table,rows);return}throw e}};
let abFlushing=false;
async function abOutboxFlush(force){
  if(abFlushing||!SB||!navigator.onLine)return;
  let phs=[];try{phs=(await abPhAll()).filter(x=>!x.uid||x.uid===meUid())}catch(e){}
  const box=abOutMine().filter(x=>force||!x.err);if(!box.length&&!phs.length)return;
  if(!meUid())return;abFlushing=true;let sent=0;
  try{
    try{await SB.auth.getSession()}catch(e){}
    for(const ph of phs){if(!ph.full){await abPhDel(ph.id);continue}
      let r=await SB.storage.from('photos').upload(ph.id+'.jpg',ph.full,{contentType:'image/jpeg',upsert:true});if(r.error)throw r.error;
      if(ph.thumb){r=await SB.storage.from('photos').upload(ph.id+'_t.jpg',ph.thumb,{contentType:'image/jpeg',upsert:true});if(r.error&&abNetErr(r.error))throw r.error}
      await abPhDel(ph.id);AB_PH_N=Math.max(0,AB_PH_N-1);sent++}
    const up=async(t,items)=>{const r=await SB.from(t).upsert(items.map(x=>projRow(t,x.id,x.data)));if(r.error)throw r.error};
    const drop=items=>{const ids=new Set(items.map(x=>x.table+'|'+x.id));abOutSet(abOutbox().filter(x=>!ids.has(x.table+'|'+x.id)))};
    for(const t of AB_OUT_TABLES){const items=box.filter(x=>x.table===t);if(!items.length)continue;
      try{await up(t,items);drop(items);sent+=items.length}
      catch(e){if(abNetErr(e)||abAuthErr(e))throw e;
        for(const it of items){try{await up(t,[it]);drop([it]);sent++}
          catch(e2){if(abNetErr(e2)||abAuthErr(e2))throw e2;const b=abOutbox();const k=b.findIndex(x=>x.table===it.table&&x.id===it.id);if(k>=0){b[k].err=errMsg(e2);abOutSet(b)}}}}}
  }catch(e){}
  finally{abFlushing=false;abOutboxStatus();
    if(sent){toast(tr('Sent what was saved on this phone','Skickade det som sparats på telefonen','Verstuurd wat op deze telefoon was opgeslagen')+' ('+sent+')');try{await loadAll()}catch(e){}}
    if(AB_VIEW==='more'&&typeof abMore==='function')abMore()}
}
// More: what waits on this phone, with Send now and Remove (2.16.2).
function abOutboxHTML(){
  const box=abOutMine();if(!box.length&&!AB_PH_N)return '';
  const name=x=>{const d=x.data||{};if(x.table==='entries')return '<i>'+esc(d.latin||'')+'</i>'+(d.fields&&d.fields.cultivar?' '+esc(cvQ(d.fields.cultivar)):'')+' · '+esc(tr('sheet','artblad','soortblad'));
    if(x.table==='obs')return '<i>'+esc(d.latin||'')+'</i> · '+esc(tr('observation','observation','waarneming'));return esc((typeof plTitle==='function'?plTitle(Object.assign({id:x.id},d)):'')||tr('plant record','planteringspost','plantnotitie'))};
  const when=x=>x.at?new Date(x.at).toISOString().slice(0,16).replace('T',' '):'';
  let rows=box.map(x=>'<div class="ab-row"><span class="ab-row-main"><span>'+name(x)+'</span><span class="ab-note">'+esc(when(x))+(x.err?' · '+esc(tr('not sent: ','inte skickad: ','niet verstuurd: ')+x.err):'')+'</span></span><button type="button" class="ab-btn ab-btn-quiet" data-act="ab-out-rm" data-k="'+esc(x.table+'|'+x.id)+'" aria-label="'+esc(tr('Remove from this phone','Ta bort från telefonen','Verwijderen van deze telefoon'))+'">'+esc(tr('Remove','Ta bort','Verwijderen'))+'</button></div>').join('');
  if(AB_PH_N)rows+='<div class="ab-row"><span class="ab-row-main"><span>'+esc(AB_PH_N+' '+(AB_PH_N===1?tr('photo','foto','foto'):tr('photos','foton','foto’s')))+'</span></span></div>';
  return abCard('<p class="ab-note" style="margin-top:0">'+esc(tr('Saved on this phone. They are sent by themselves when there is a connection; "Remove" throws one away for good.','Sparat på telefonen. De skickas av sig själva när det finns en uppkoppling; ”Ta bort” slänger en för gott.','Opgeslagen op deze telefoon. Ze worden vanzelf verstuurd zodra er verbinding is; “Verwijderen” gooit er een definitief weg.'))+'</p><div class="ab-list" style="margin:0">'+rows+'</div><div class="acts">'+abBtn(tr('Send now','Skicka nu','Nu versturen'),{act:'ab-out-send',v:'primary'})+'</div>',{label:tr('Waiting to be sent','Väntar på att skickas','Wacht op verzending')+' ('+(box.length+AB_PH_N)+')'});
}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-act=ab-out-send],[data-act=ab-out-rm]');if(!a)return;
  if(a.dataset.act==='ab-out-send'){if(!navigator.onLine){toast(tr('No connection yet','Ingen uppkoppling än','Nog geen verbinding'),'err');return}abOutboxFlush(true);return}
  const k=a.dataset.k;if(!confirm(tr('Throw this away? It has not been sent.','Slänga detta? Det har inte skickats.','Dit weggooien? Het is niet verstuurd.')))return;abOutboxRemove(k).then(()=>{if(typeof abMore==='function')abMore()})});
// Remove one waiting item (from More), or all items that could not be sent.
async function abOutboxRemove(key){const [t,id]=key.split('|');if(t==='ph'){try{await abPhDel(id)}catch(e){}PENDING_PH.delete(id);await abPhLoad()}else abOutSet(abOutbox().filter(x=>!(x.table===t&&x.id===id)));abOutboxStatus();try{await loadAll()}catch(e){}}
{const a0=applyRows;applyRows=function(r,adm){a0(r,adm);abOutboxOverlay()}}
addEventListener('online',()=>{abOutboxFlush()});
setInterval(()=>{if(navigator.onLine&&(abOutMine().some(x=>!x.err)||AB_PH_N))abOutboxFlush()},60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')abOutboxFlush()});
abPhLoad().then(()=>{abOutboxStatus();setTimeout(()=>abOutboxFlush(),4000)});

/* ---------- Record (+): the field sheet ---------- */
function abRecordOpen(){
  if(!(state.projects||[]).length){location.hash='gstart';return}
  let el=$('#abSheet');if(!el){el=document.createElement('div');el.id='abSheet';el.className='ab-scrim';el.addEventListener('click',e=>{if(e.target===el)abRecordClose()});document.body.appendChild(el)}
  const g=abCur(),due=abDueCount(g);
  const big=(act,icon,t,sm,prim)=>'<button type="button" class="ab-bigbtn'+(prim?' primary':'')+'" data-act="'+act+'">'+abIcon(icon,26)+'<span>'+esc(t)+(sm?'<br><small>'+esc(sm)+'</small>':'')+'</span></button>';
  el.innerHTML='<div class="ab-sheet" role="dialog" aria-modal="true" aria-label="'+esc(abW('record'))+'"><div class="ab-sheet-grab"></div>'+
    '<div class="ab-head" style="margin-top:0"><h2 class="ab-title" style="font-size:24px">'+esc(abW('record'))+'</h2><span class="ab-row-meta">'+esc(g?pjName(g.id):'')+'</span></div>'+
    '<div class="ab-big">'+(due?big('ab-rec-check','snow',tr('Season check','Säsongskoll','Seizoenscontrole'),due+' '+tr('plants waiting','plantor väntar','planten wachten'),true):'')+
      big('ab-rec-photo','camera',tr('Photo and note','Foto och anteckning','Foto en notitie'),tr('Saved to the nearest plant','Sparas till närmaste planta','Bij de dichtstbijzijnde plant'),!due)+
      big('ab-rec-plant','sprout',tr('New planting','Ny plantering','Nieuwe aanplant'))+
      big('ab-rec-harvest','basket',tr('Harvest','Skörd','Oogst'),tr('Weight, count or just “yes”','Vikt, antal eller bara ”ja”','Gewicht, aantal of gewoon “ja”'))+
      big('ab-rec-seen','eye',tr('Seen elsewhere','Sett på annat håll','Elders gezien'),tr('A plant in a park or another garden','En växt i en park eller annan trädgård','Een plant in een park of andere tuin'))+
      big('ab-rec-low','thermo',tr('My own winter low','Egen vinterlägsta','Mijn eigen winterminimum'),tr('A minimum you measured','Ett minimum du mätt','Een minimum dat je mat'))+'</div>'+
    '<div class="acts" style="margin-top:16px">'+abBtn(tr('Close','Stäng','Sluiten'),{act:'ab-rec-close',block:true})+'</div></div>';
  el.hidden=false;const f=el.querySelector('.ab-bigbtn');if(f)f.focus();
}
function abRecordClose(){const el=$('#abSheet');if(el)el.hidden=true}
// A harvest: choose the plant first (alive plants of the current garden), then its record opens on the harvest form.
function abPickPlant(kind){
  const g=abCur();if(!g)return;const list=pjPlantings(g.id).filter(p=>['alive','struggling','thriving'].indexOf(p.status||'alive')>=0).sort((a,b)=>plTitle(a).localeCompare(plTitle(b)));
  const el=$('#abSheet');if(!el)return;
  el.querySelector('.ab-sheet').innerHTML='<div class="ab-sheet-grab"></div><h2 class="ab-title" style="font-size:24px;margin:0 0 12px">'+esc(tr('Which plant?','Vilken planta?','Welke plant?'))+'</h2>'+
    (list.length?'<label class="ab-field">'+esc(tr('Type the name of the plant','Skriv plantans namn','Typ de naam van de plant'))+'<select id="abPickPl" data-spc data-spc-kind="plant" data-k="'+kind+'"><option value=""></option>'+list.map(p=>'<option value="'+esc(p.id)+'">'+esc(plTitle(p)+(plPlaceName(p)?' · '+plPlaceName(p):''))+'</option>').join('')+'</select></label>'+
      '<p class="ab-label" style="margin-top:12px">'+esc(tr('Or tap it','Eller tryck på den','Of tik erop'))+'</p><div class="ab-list">'+list.map(p=>abRow(esc(plTitle(p)),esc(plPlaceName(p)||''),abStatus(p.status),{act:'ab-rec-to',attrs:' data-id="'+esc(p.id)+'" data-k="'+kind+'"'})).join('')+'</div>':'<p class="ab-note">'+esc(tr('No living plants in this garden yet.','Inga levande plantor i den här trädgården ännu.','Nog geen levende planten in deze tuin.'))+'</p>')+
    abBtn(tr('Back','Tillbaka','Terug'),{act:'ab-rec-back',block:true});
  setTimeout(()=>{const i=el.querySelector('.spcombo input');if(i)i.focus()},60);
}

/* ---------- clicks of the new layout ---------- */
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-act^="ab-"]');if(!a)return;const act=a.dataset.act;
  if(act==='ab-status-x'){const el=$('#abStatus');if(el)el.hidden=true;if(abStatusSet.close)abStatusSet.close();return}
  if(act==='ab-rec-close'){abRecordClose();return}
  if(act==='ab-rec-back'){abRecordOpen();return}
  if(act==='ab-rec-check'){abRecordClose();location.hash='check';return}
  if(act==='ab-rec-photo'){abRecordClose();go('capture');return}
  if(act==='ab-rec-plant'){abRecordClose();abNewPlanting();return}
  if(act==='ab-rec-harvest'){abPickPlant('harvest');return}
  if(act==='ab-rec-seen'){abRecordClose();go('plantings');setTimeout(()=>plFormOpen(null,'','','encounter',true),60);return}
  if(act==='ab-rec-low'){abRecordClose();const g=abCur();if(g)pjSet(g.id);abGtab='site';location.hash='gset';setTimeout(()=>{const x=$('#ownT')||$('[data-act="own-add"]');if(x)x.scrollIntoView({block:'center'})},300);return}
  if(act==='ab-rec-to'){abRecordClose();phState.open=a.dataset.k;location.hash='p-'+a.dataset.id;return}
  if(abClick2(act,a,e))return;
});
// Garden screen and the other new screens add their own actions (21c, 21d).
function abClick2(act,a,e){return (typeof abClickGarden==='function'&&abClickGarden(act,a,e))||(typeof abClickSpecies==='function'&&abClickSpecies(act,a,e))}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const s=$('#abSheet');if(s&&!s.hidden)abRecordClose();$$('.ab-menu').forEach(m=>m.hidden=true)}});
document.addEventListener('click',e=>{if(!e.target.closest('.ab-menu,[data-menu]'))$$('.ab-menu').forEach(m=>m.hidden=true)},true);
addEventListener('resize',()=>{if(abNew())abNav()});
/* ---------- 2.15.0: the photo-rights question (new layout) ----------
   Before a photo is uploaded the app asks who took it. "Someone else" needs a name and that person's permission.
   The answer is kept with the record that holds the photo as photoRights[id]={by:'me'|'other',credit,at}. */
const AB_PHR={};let abPhrBusy=false;
function abPhotoAsk(){
  return new Promise(res=>{
    let el=$('#abPhr');if(!el){el=document.createElement('div');el.id='abPhr';el.className='ab-scrim';document.body.appendChild(el)}
    el.innerHTML='<div class="ab-sheet" role="dialog" aria-modal="true" aria-labelledby="abPhrH"><h2 id="abPhrH">'+esc(tr('Who took this photo?','Vem tog fotot?','Wie heeft deze foto gemaakt?'))+'</h2>'+
      '<p class="muted">'+esc(tr('Only add photos you took yourself, or that the photographer lets you share here.','Lägg bara till foton du tagit själv, eller som fotografen låter dig dela här.','Voeg alleen foto’s toe die je zelf maakte, of die de fotograaf je hier laat delen.'))+'</p>'+
      '<div style="display:grid;gap:8px">'+abBtn(tr('I took it','Jag tog det','Ik heb hem gemaakt'),{act:'ab-phr-me',block:true,v:'primary'})+
      abBtn(tr('Someone else, with their permission','Någon annan, med deras tillstånd','Iemand anders, met toestemming'),{act:'ab-phr-other',block:true})+'</div>'+
      '<div id="abPhrO" hidden style="margin-top:10px"><label class="ab-field">'+esc(tr('Photographer’s name','Fotografens namn','Naam van de fotograaf'))+'<input id="abPhrN" autocomplete="off"></label>'+
      '<div class="acts" style="margin-top:8px">'+abBtn(tr('Use this photo','Använd fotot','Deze foto gebruiken'),{act:'ab-phr-ok',v:'primary'})+'</div></div>'+
      '<div class="acts" style="margin-top:14px">'+abBtn(tr('Cancel','Avbryt','Annuleren'),{act:'ab-phr-no'})+'</div></div>';
    el.hidden=false;const done=v=>{el.hidden=true;el.onclick=null;res(v)};
    el.onclick=e=>{const b=e.target.closest('[data-act]');if(!b){if(e.target===el)done(null);return}const a=b.dataset.act;
      if(a==='ab-phr-me')done({by:'me'});else if(a==='ab-phr-no')done(null);
      else if(a==='ab-phr-other'){$('#abPhrO').hidden=false;$('#abPhrN').focus()}
      else if(a==='ab-phr-ok'){const n=$('#abPhrN').value.trim();if(!n){toast(tr('Type the photographer’s name.','Skriv fotografens namn.','Typ de naam van de fotograaf.'),'err');return}done({by:'other',credit:n.slice(0,80)})}};
    const f=el.querySelector('button');if(f)f.focus();
  });
}
function abPhrWrap(fn){
  return async function(file){
    if(!abNew()||abPhrBusy)return fn.apply(this,arguments);
    const a=await abPhotoAsk();if(!a)throw new Error(tr('Photo not added.','Fotot lades inte till.','Foto niet toegevoegd.'));
    abPhrBusy=true;try{const id=await fn.apply(this,arguments);AB_PHR[id]=Object.assign(a,{at:today()});return id}finally{abPhrBusy=false}
  };
}
uploadPhoto=abPhrWrap(uploadPhoto);
if(typeof uploadPlPhoto==='function')uploadPlPhoto=abPhrWrap(uploadPlPhoto);
// Attach the answers to the record that is saved with the photo id in it.
function abPhrAttach(doc){
  const ids=Object.keys(AB_PHR);if(!ids.length||!doc||typeof doc!=='object')return doc;const s=JSON.stringify(doc);
  const hit=ids.filter(id=>s.indexOf('"'+id+'"')>=0);if(!hit.length)return doc;
  const out=Object.assign({},doc,{photoRights:Object.assign({},doc.photoRights||{})});hit.forEach(id=>{out.photoRights[id]=AB_PHR[id];delete AB_PHR[id]});return out;
}
{const e0=Data.saveEntry,o0=Data.saveObs,r0=Data.saveRow;
 Data.saveEntry=function(id,doc){return e0.call(Data,id,abPhrAttach(doc))};
 Data.saveObs=function(doc){return o0.call(Data,abPhrAttach(doc))};
 Data.saveRow=function(t,id,doc){return r0.call(Data,t,id,abPhrAttach(doc))};}

// Fix list F1 (5 Dec): Record + > Harvest > "Which plant?" starts with a typing field (21f); choosing opens the record.
document.addEventListener('change',e=>{const t=e.target;if(!t||t.id!=='abPickPl'||!t.value)return;abRecordClose();phState.open=t.dataset.k;location.hash='p-'+t.value});
