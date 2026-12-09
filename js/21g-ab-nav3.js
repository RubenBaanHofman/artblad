// Artblad: navigation by ownership (2.15.3): Garden · My lists · Browse species · Contribute, the account button,
// the More screen and the routes. Part 21g; all parts share one scope and load in order from index.html (js/README.md).
'use strict';
/* HANDOFF-2.15.3 (5 Dec 2026). Laptop: SideNav (Record, Garden, My lists, Browse species, Contribute; Admin dashboard
   with a count badge, More, the account line). Phone: TabBar Garden · Browse · Record + · Lists · Contribute; More and
   the Admin dashboard sit behind the account button (top right of every top-level screen). Choose is gone: its job is
   Browse species > Fit a site. The switch back to the old (2.14) layout is removed (Ruben, 5 Dec): everyone uses this
   layout; the old screens stay reachable from the new places (table in the handoff, section 2). */

Object.assign(AB_W,{
  browse:['Browse species','Bläddra bland arter','Soorten bekijken'],browseS:['Browse','Bläddra','Bekijken'],
  lists:['My lists','Mina listor','Mijn lijsten'],listsS:['Lists','Listor','Lijsten'],contribute:['Contribute','Bidra','Bijdragen'],
  adminD:['Admin dashboard','Adminöversikt','Beheerdashboard']
});
Object.assign(AB_UI,{
  browse:'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/>',
  lists:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="2.6"/>',
  contribute:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  pen:'<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/>',
  star:'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',flag:'<path d="M5 21V4h11l-2 4 2 4H5"/>',
  person:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-7 8-7s7 2.5 8 7"/>',robot:'<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01"/>'
});
// Always the new layout for people (5 Dec); the test stand-in still sets the old one for the older test suites.
try{localStorage.removeItem('ab.ui')}catch(e){}
abSetLayout=function(l){if(l==='old'&&!window.__abTestOld)return;document.documentElement.dataset.ui=l;abNav();if(typeof dockSize==='function')dockSize();route()};

/* ---------- which section is active ---------- */
const AB_ACT3={garden:'garden',check:'garden',gstart:'garden',projects:'garden',plantings:'garden',planting:'garden',capture:'garden',mplan:'garden',plan:'garden',home:'garden',
  browse:'browse',overview:'browse',sheet:'browse',compare:'browse',calendar:'browse',pick:'browse',
  mylists:'lists',lists:'lists',contribute:'contribute',add:'contribute',gaps:'contribute',autofill:'contribute',me:'contribute',trash:'contribute',join:'contribute',
  more:'more',help:'more',admin:'admin'};
// Open review items for admins: flags, stale marks and open Artie requests.
function abAdminCount(){if(!isAdmin())return 0;try{return REV.flags.length+species.filter(s=>{const r=REV.st.get(s.sid);return r&&r.stale}).length+afRows.filter(r=>r.status==='open').length}catch(e){return 0}}
const abMe=()=>{const u=SESSION&&SESSION.user;const n=u?(PROFILES.get(u.id)||String(u.email||'').split('@')[0]||'?'):'';return n};
// The round account button (phone, top right of top-level screens): opens More; a red dot when review items wait.
function abAcct(){
  const n=abMe(),c=abAdminCount();
  return '<a class="ab-acct" href="#more" aria-label="'+esc(tr('Account and settings','Konto och inställningar','Account en instellingen')+(c?' · '+c+' '+tr('items to review','att granska','te beoordelen'):''))+'">'+esc((n||'?').charAt(0).toUpperCase())+(c?'<i class="ab-acct-dot" aria-hidden="true"></i>':'')+'</a>';
}
// Heading row of a top-level screen: title (+ extra) and the account button on the phone.
const abHead=(title,extra)=>'<div class="ab-tophead"><h1 class="ab-title">'+esc(title)+'</h1>'+(extra||'')+abAcct()+'</div>';

abNav=function(){
  let el=$('#abNav');if(!el){el=document.createElement('div');el.id='abNav';document.body.appendChild(el)}
  const a=AB_ACT3[AB_VIEW]||'',visitor=!(state.projects||[]).length,due=abDueCount()>0,adm=isAdmin(),cnt=abAdminCount(),me=abMe();
  const cur=id=>a===id?' aria-current="page"':'';
  const tab=(id,href,label,icon,extra)=>'<a href="'+href+'" class="ab-tab"'+cur(id)+'>'+abIcon(icon)+'<span>'+esc(label)+'</span>'+(extra||'')+'</a>';
  const side=(id,href,label,icon,extra)=>'<a href="'+href+'" class="ab-side-item"'+cur(id)+'>'+abIcon(icon,18)+'<span>'+esc(label)+'</span>'+(extra||'')+'</a>';
  const recLab=visitor?tr('Start a garden','Starta en trädgård','Begin een tuin'):abW('record');
  el.innerHTML='<nav class="ab-tabbar" aria-label="Main">'+
      tab('garden','#garden',abW('garden'),'garden',due?'<i class="ab-tdot due" aria-label="'+esc(tr('A check is due','En koll väntar','Een controle staat klaar'))+'"></i>':'')+
      tab('browse','#browse',abW('browseS'),'browse')+
      '<a href="#record" class="ab-tab ab-plus" aria-label="'+esc(recLab)+'"><span class="ab-plus-disc">'+abIcon('plus',26,2.2)+'</span><span>'+esc(visitor?abW('start'):abW('record'))+'</span></a>'+
      tab('lists','#mylists',abW('listsS'),'lists')+tab('contribute','#contribute',abW('contribute'),'contribute')+'</nav>'+
    '<nav class="ab-side" aria-label="Main"><a class="ab-side-brand" href="#garden">'+AB_LOGO+'<span>Artblad</span></a>'+
      '<a href="#record" class="ab-side-item ab-side-record">'+abIcon('plus',18,2.2)+'<span>'+esc(recLab)+'</span></a>'+
      side('garden','#garden',abW('garden'),'garden',due?'<i class="ab-tdot due"></i>':'')+side('lists','#mylists',abW('lists'),'lists')+
      side('browse','#browse',abW('browse'),'browse')+side('contribute','#contribute',abW('contribute'),'contribute')+
      '<div class="ab-side-fill"></div>'+
      (adm?side('admin','#admin',abW('adminD'),'admin',cnt?'<b class="ab-count" aria-label="'+esc(cnt+' '+tr('open','öppna','open'))+'">'+cnt+'</b>':''):'')+
      side('more','#more',abW('more'),'more')+
      (me?'<a class="ab-side-item ab-side-acct" href="#more"'+(a==='more'?'':'')+'><span class="ab-acct ab-acct-s" aria-hidden="true">'+esc(me.charAt(0).toUpperCase())+'</span><span>'+esc(me)+' · '+esc(tr('account','konto','account'))+'</span></a>':'')+
    '</nav>';
};

/* ---------- routes ---------- */
// The browse mode can ride on the hash: #browse?mode=site.
const abHashArgs=h=>{const i=h.indexOf('?');const o={};if(i>=0)h.slice(i+1).split('&').forEach(p=>{const [k,v]=p.split('=');if(k)o[decodeURIComponent(k)]=decodeURIComponent(v||'')});return {base:i>=0?h.slice(0,i):h,args:o}};
{const r0=abRoute;abRoute=function(h){
  if(!abNew())return false;
  const {base,args}=abHashArgs(h||'');
  if(base==='home'||base===''){location.replace('#'+((state.projects||[]).length||!loaded?'garden':'browse'));return true}
  if(base==='garden'||base.indexOf('garden/')===0){const t=base.split('/')[1]||'overview';if(!(state.projects||[]).length&&loaded){location.replace('#browse');return true}abHubGo(t);return true}
  if(base==='gset'){location.replace('#garden/settings');return true}
  if(base==='browse'){if(args.mode)abBrowseMode(args.mode,true);show('browse');return true}
  if(base==='overview'){location.replace('#browse');return true}
  if(base==='pick'||base==='choose'){location.replace('#browse?mode=site');return true}
  if(base==='mylists'||base==='lists'){openList=null;show('mylists');return true}
  if(base.indexOf('l-')===0){openList=base.slice(2);show('mylists');return true}
  if(base==='contribute'){show('contribute');return true}
  return r0(h);
}}
{const s0=abShown;abShown=function(v){
  s0(v);if(!abNew())return;
  if(v==='browse')abBrowse();if(v==='mylists')abLists();if(v==='contribute')abContrib();
  if(v==='mplan'||v==='projects')abHubHead(v);
}}
{const f0=abRefresh;abRefresh=function(){
  f0();if(!abNew())return;const v=AB_VIEW;
  if(v==='browse')abBrowse();else if(v==='mylists')abLists();else if(v==='contribute')abContrib();else if(v==='mplan'||v==='projects')abHubHead(v);
}}

/* ---------- More (behind the account button on the phone; in the SideNav on the laptop) ---------- */
abMore=function(){
  const box=$('#abMore');if(!box)return;const adm=isAdmin(),th=store.get('ab.theme')||'',z=String(Number(store.get('ab.zoom')||1)),cnt=abAdminCount(),me=abMe();
  const link=(href,t,meta,trail)=>abRow(esc(t),meta?esc(meta):'',trail||'›',{href});
  let h='<div class="ab-tophead"><h1 class="ab-title">'+esc(abW('more'))+'</h1></div>';
  if(SESSION&&SESSION.user)h+=abCard('<div class="ab-acct-line"><span class="ab-acct ab-acct-l" aria-hidden="true">'+esc((me||'?').charAt(0).toUpperCase())+'</span><span><b>'+esc(me)+'</b><span class="ab-note"> · '+esc(roleName(isAdmin()?'admin':CANW?'contributor':'viewer'))+'</span></span></div>'+
    '<div class="acts">'+abBtn(tr('Change username','Ändra användarnamn','Gebruikersnaam wijzigen'),{act:'set-name'})+'</div>',{label:tr('Account','Konto','Account')});
  if(adm)h+=abCard('<div class="ab-list" style="margin:0">'+link('#admin',abW('adminD'),tr('Review queue, dashboard, service check','Granskningskö, översikt, tjänstekontroll','Beoordelingswachtrij, dashboard, servicecontrole'),cnt?'<b class="ab-count">'+cnt+'</b> ›':'›')+'</div>',{label:tr('Admin','Admin','Beheer')});
  h+=abOutboxHTML();
  h+=abCard('<div class="ab-list" style="margin:0">'+link('#gstart',tr('Start a garden','Starta en trädgård','Begin een tuin'))+'</div>');
  h+=abCard('<p class="ab-label">'+esc(tr('Language','Språk','Taal'))+'</p><div class="ab-seg" role="group">'+[['en','English'],['sv','Svenska'],['nl','Nederlands']].map(l=>'<button type="button" data-lang="'+l[0]+'" aria-pressed="'+(state.lang===l[0])+'">'+l[1]+'</button>').join('')+'</div>'+
    '<p class="ab-label">'+esc(tr('Text size','Textstorlek','Tekstgrootte'))+'</p><div class="ab-seg" role="group">'+[['0.9','A−'],['1','A'],['1.12','A+']].map(o=>'<button type="button" data-zoom="'+o[0]+'" aria-pressed="'+(z===String(Number(o[0])))+'">'+o[1]+'</button>').join('')+'</div>'+
    '<p class="ab-label">'+esc(tr('Theme','Tema','Thema'))+'</p>'+abSeg([['',tr('Auto','Auto','Auto')],['light',tr('Light','Ljust','Licht')],['dark',tr('Dark','Mörkt','Donker')],['outdoor',tr('Outdoor','Utomhus','Buiten')]],th,'data-abtheme')+
    '<div class="acts"><button type="button" class="ab-btn ab-btn-secondary" data-act="install" id="installBtn2"'+(typeof installEvt!=='undefined'&&installEvt?'':' hidden')+'>'+esc(tr('Install as an app','Installera som app','Installeren als app'))+'</button></div>',{label:tr('Settings','Inställningar','Instellingen')});
  h+=abCard('<div class="ab-list" style="margin:0">'+link('#help',tr('Help and manual','Hjälp och manual','Hulp en handleiding'))+'</div><p class="ab-note">'+esc(tr('Version ','Version ','Versie ')+APP_VERSION)+'</p>'+
    (SESSION&&SESSION.user?abBtn(tr('Sign out','Logga ut','Afmelden'),{act:'signout',v:'danger',block:true}):''));
  box.innerHTML=h;
};

/* 2.16.0 fix (Ruben 6 Dec): the species form's Save / Clear row lived in the old bottom dock, which the new layout
   hides, so the form had no visible Save. In the new layout the row moves into the form screen as a bar that stays
   above the TabBar. Same buttons (same ids and handlers). */
(function(){const f=document.getElementById('dockForm'),v=document.getElementById('v-add');
  if(f&&v&&document.documentElement.dataset.ui==='new'){f.classList.add('ab-formbar');v.appendChild(f)}})();
