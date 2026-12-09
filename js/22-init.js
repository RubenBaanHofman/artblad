// Artblad: Loading screen and start-up (runs last).
// Part 22 of 22; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';
document.body.classList.toggle('fam',FAMILY);
/* ---------- loading screen: the logo grows (spruce, birch, lingonberry), then moves into the header ---------- */
let splashT0=0,namePrompted=false;
function splashStart(){
  const el=$('#splash');if(!el||window.__noSplash)return;
  // 2.6.0: the full growing animation only on the first visit of the day; later the finished logo shows for about a second.
  const day=today(),full=store.get('ab.splashday')!==day;try{store.set('ab.splashday',day)}catch(e){}
  el.classList.toggle('quick',!full);splashMs=full?SPLASH_FULL:1000;
  el.classList.remove('out','go');const lg=el.querySelector('.splogo');lg.style.transform='';
  el.hidden=false;splashT0=0;
  const begin=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{el.classList.add('go');splashT0=Date.now()}));
  // Start the growing only when the page is actually on screen, so nobody misses it.
  if(document.hidden){const v=()=>{if(!document.hidden){document.removeEventListener('visibilitychange',v);begin()}};document.addEventListener('visibilitychange',v)}else begin();
  clearTimeout(splashStart.fail);splashStart.fail=setTimeout(()=>{splashT0=1;splashEnd()},12000);
}
const SPLASH_FULL=matchMedia('(prefers-reduced-motion: reduce)').matches?900:3600;let splashMs=SPLASH_FULL;
function splashEnd(){
  const el=$('#splash');if(!el||el.hidden)return;
  if(!splashT0){setTimeout(splashEnd,200);return}
  clearTimeout(splashStart.fail);
  const wait=Math.max(0,splashMs-(Date.now()-splashT0));
  setTimeout(()=>{
    if(el.hidden||el.classList.contains('out'))return;
    const lg=el.querySelector('.splogo'),to=$('.top .brand .bm');
    if(to&&to.getBoundingClientRect().width){
      const a=lg.getBoundingClientRect(),b=to.getBoundingClientRect();
      lg.style.transform='translate('+(b.left-a.left)+'px,'+(b.top-a.top)+'px) scale('+(b.width/a.width)+')';
    }
    el.classList.add('out');
    setTimeout(()=>{el.hidden=true;el.classList.remove('out','go');lg.style.transform=''},650);
  },wait);
}
let OFFLINE_SESSION=false;
function offlineSession(){try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)){const v=JSON.parse(localStorage.getItem(k));const x=v&&(v.currentSession||v);if(x&&x.user&&x.user.id)return x}}}catch(e){}return null}
addEventListener('online',async()=>{if(!OFFLINE_SESSION||!SB)return;try{const r=await SB.auth.getSession();if(r.data&&r.data.session){OFFLINE_SESSION=false;SESSION=r.data.session;abOutboxFlush()}else if(!(r.error&&abNetErr(r.error))){OFFLINE_SESSION=false;applySession(null)}}catch(e){}});
async function applySession(s){
  const uid=s&&s.user?s.user.id:null;
  if(uid===curUid)return;
  curUid=uid;SESSION=s;
  if(uid)splashStart();else{const sp=$('#splash');if(sp&&!sp.classList.contains('go'))sp.hidden=true}
  const gated=!cfg.PUBLIC_READ&&!uid;
  $('#auth').hidden=!gated;$('#authCancel').hidden=gated;
  if(gated){
    {const sp=$('#splash');if(sp&&!sp.classList.contains('go'))sp.hidden=true}
    stopRealtime();state.entries=[];state.obs=[];state.plantings=[];state.lists=[];state.comments=[];state.trashC=[];state.trashE=[];state.trashO=[];META.clear();PROFILES.clear();MYROLE='viewer';revSet(null);afRows=[];$('#admBody').innerHTML='';$('#revBox').innerHTML='';document.body.classList.remove('admin');CANW=false;ASSETS=null;Fav.ref=null;Fav.loadLocal();loaded=true;
    namePrompted=false;$('#nameBox').hidden=true;document.body.classList.add('ro','nophoto');renderAcct();refresh();splashEnd();return;
  }
  CANW=false;MYROLE='viewer';let roleOk=false;
  if(uid){try{const r=await SB.rpc('my_role');if(!r.error)roleOk=true;if(!r.error&&r.data)MYROLE=r.data;else{const q=await SB.rpc('is_editor');if(q.data===true)MYROLE='contributor'}}catch(e){}}
  if(uid&&MYROLE==='viewer'){try{const q=await SB.rpc('is_editor');if(q.data===true)MYROLE='contributor'}catch(e){}}
  // 2.16.2: the role is remembered per account on this device, so editing works when the app starts offline.
  if(uid&&!roleOk){const m=store.get('ab.role.'+uid);if(m&&MYROLE==='viewer')MYROLE=m}
  else if(uid)store.set('ab.role.'+uid,MYROLE);
  CANW=MYROLE==='admin'||MYROLE==='contributor';
  if(uid&&!/^#s-/.test(location.hash||'')){if(location.hash&&location.hash!=='#home')location.hash='home';else show('home')}
  document.body.classList.toggle('admin',MYROLE==='admin');
  ASSETS=CANW?PHOTOS:null;
  document.body.classList.toggle('ro',!CANW);document.body.classList.toggle('nophoto',!ASSETS);
  if(uid){
    Fav.ref={set:async d=>{const r=await SB.from('favorites').upsert({user_id:uid,sids:d.sids,updated_at:new Date().toISOString()});if(r.error)throw r.error}};
    await loadFav(uid);
  }else{Fav.ref=null;Fav.loadLocal()}
  renderAcct();
  await loadAll();startRealtime(uid);
  splashEnd();
  if(uid&&CANW&&!PROFILES.get(uid)&&!namePrompted){namePrompted=true;openName(true)}
}
$('#authForm').addEventListener('submit',async e=>{
  e.preventDefault();if(!SB)return;
  const btn=$('#authBtn'),msg=$('#authMsg');btn.disabled=true;msg.textContent='';
  try{
    const r=await SB.auth.signInWithPassword({email:$('#authEmail').value.trim(),password:$('#authPw').value});
    if(r.error)throw r.error;$('#authPw').value='';
  }catch(err){
    const m=(err&&err.message)||'';
    msg.textContent=/invalid login credentials/i.test(m)?tr('Wrong email or password, or this account has no password.','Fel e-post eller lösenord, eller så saknar kontot lösenord.')
      :/api key|apikey/i.test(m)?'The Supabase key in config.js is wrong or was not saved. ('+m+')'
      :/failed to fetch|network|load failed/i.test(m)?'Cannot reach Supabase. Check the Project URL in config.js. ('+m+')'
      :(m||'Could not sign in.');
  }
  finally{btn.disabled=false}
});
$('#authCancel').addEventListener('click',()=>{$('#auth').hidden=true});

/* ---------- init ---------- */
// The header height (--hh) places the shortcut strip right under the header; nothing sits at the bottom except Save/Clear on the Add page.
function dockSize(){const d=$('#dock'),t=$('header.top');if(t)document.documentElement.style.setProperty('--hh',t.getBoundingClientRect().height+'px');if(!d||!d.offsetHeight)return;document.documentElement.style.setProperty('--dockh','0px')}
// Phone menu (language and account) behind the round buttons in the header.
function mmenu(open){document.body.classList.toggle('mmenu',open);$$('[data-act=mmenu]').forEach(b=>b.setAttribute('aria-expanded',open))}
document.addEventListener('click',e=>{if(document.body.classList.contains('mmenu')&&!e.target.closest('.hdr-r,[data-act=mmenu]'))mmenu(false)},true);
addEventListener('resize',dockSize);addEventListener('load',dockSize);
(async function init(){
  const sty=document.createElement('style');sty.textContent=SHEET_CSS;document.head.appendChild(sty);
  if(VERSION_MIX){const w=document.createElement('div');w.id='verWarn';w.className='banner';w.setAttribute('role','alert');
    w.textContent=tr('Files from two versions are mixed (page '+VERSION_MIX+', app '+APP_VERSION+'). Reload the page. If this stays, upload all files of the latest update, including index.html.',
      'Filer från två versioner blandas (sidan '+VERSION_MIX+', appen '+APP_VERSION+'). Ladda om sidan. Om det kvarstår: ladda upp alla filer i senaste uppdateringen, även index.html.',
      'Bestanden van twee versies zijn gemengd (pagina '+VERSION_MIX+', app '+APP_VERSION+'). Laad de pagina opnieuw. Blijft dit, upload dan alle bestanden van de laatste update, ook index.html.');
    document.body.insertBefore(w,document.body.firstChild)}
  $('#obsDate').value=today();
  Fav.loadLocal();
  {const d=$('#dock'),t=$('header.top');if(d&&t)t.after(d)}
  pickLoad();
  seasonApply();dispApply();if(window.__noSplash){const sp=$('#splash');if(sp)sp.hidden=true}
  if(window.__noSplash)window.__ab={REV,bySid:()=>bySid};  // test hook (tests set __noSplash)
  {const pa=$('#pickAdv');if(pa)pa.addEventListener('toggle',()=>{advState.open=pa.open})}
  applyLang();buildFilters();route();updateOverview();dockSize();
  const bn=$('#banner');
  if(!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY||/your-/i.test(String(cfg.SUPABASE_URL)+String(cfg.SUPABASE_ANON_KEY))||!window.supabase){
    {const sp=$('#splash');if(sp)sp.hidden=true}
    bn.hidden=false;bn.textContent='Not connected to a database yet. Add your Supabase details to config.js. Until then, entries stay in memory and disappear when you reload.';
    document.body.classList.add('nophoto');loaded=true;refresh();return;
  }
  if(/(^|\.)supabase\.com$/i.test(String(cfg.SUPABASE_URL).replace(/^https?:\/\//,'').split('/')[0])){
    bn.hidden=false;bn.textContent='The address in config.js is the Supabase website, not your Project URL. Use the one that looks like https://abcdefgh.supabase.co.';loaded=true;refresh();return;
  }
  SB=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
  // Without a connection an expired sign-in reports "no session"; that is not a sign-out (2.16.2).
  SB.auth.onAuthStateChange((ev,s)=>{if(!s&&ev!=='SIGNED_OUT'&&(OFFLINE_SESSION||!navigator.onLine)&&offlineSession())return;setTimeout(()=>applySession(s),0)});
  const r=await SB.auth.getSession();
  // 2.16.2: started without a connection and the sign-in needs renewing (it lasts about an hour): use the sign-in
  // stored on this device to open the offline copy and save into the outbox; it is renewed when the connection is back.
  let s0=r.data&&r.data.session;
  if(!s0&&(!navigator.onLine||(r.error&&abNetErr(r.error)))){s0=offlineSession();if(s0)OFFLINE_SESSION=true}
  await applySession(s0);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&SB&&(curUid||cfg.PUBLIC_READ))loadAll()});
})();
// 2.6.0: offline start (sw.js keeps a copy of the site's own files; network first, so updates are never held back).
if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').catch(()=>{})}
