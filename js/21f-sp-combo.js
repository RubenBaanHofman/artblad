// Artblad: type to choose a species (2.15.2), everywhere a species is chosen.
// Part 21f; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';
/* Ruben, 4 Dec 2026: wherever a species is chosen (planting records, encounters, the Record sheet, the garden plan,
   the 2.8 plan, Compare, quick capture), typing comes first, in any language. A <select data-spc> is turned into a
   text field with a filtered list; the <select> stays (hidden) and keeps the value, so the code around it is unchanged.
   data-spc="new" also offers a NEW species: a Latin name (genus and species) not in the database. The record is saved
   with that name and the species goes on Artie's waitlist (request_autofill); once Artie has filled the sheet, the
   record links up by itself (same sid). Works in both layouts. */

const spcNorm=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[‘’'"“”×]/g,'').replace(/\s+/g,' ').trim();
const SPC_VAL=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value');
const SPC_DIS=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'disabled')||Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'disabled');
let spcN=0;

// Every name a species or cultivar option can be found by: Latin, English, Swedish, Dutch, family, cultivar names.
function spcNames(v,text){
  const x=v&&typeof byRef==='function'?byRef(v):null;if(!x)return [text];
  const s=x.parent||x,m=s.m||{};
  return [text,s.latin,m.en,m.sv,m.nl,m.family,x.cv].concat(x===s?(s.cvs||[]).map(c=>c.cv):[]).concat(typeof synList==='function'?synList(s):[]).filter(Boolean);
}
// The latin name for a typed new species, or null when it is not one (genus and species, letters only).
function spcLatin(q){if(typeof afParse!=='function')return null;const a=afParse(q);return a&&a.ok&&/^[A-Z]/.test(a.latin)&&/^[A-Za-z×][a-z×-]+ [a-z×-]/.test(a.latin)?a:null}

function spcItems(sel){
  if(sel._spcItems&&sel._spcStamp===sel.options.length+'|'+(sel.options[0]||{}).value+'|'+(sel.options[sel.options.length-1]||{}).value)return sel._spcItems;
  const out=[];[...sel.options].forEach((o,i)=>{if(o.disabled||o.dataset.spcNew)return;const v=o.value,t=o.textContent.replace(/^ +/,'');
    const nm=spcNames(v,t);out.push({i,v,t,nm:nm.map(spcNorm),x:v&&typeof byRef==='function'?byRef(v):null})});
  sel._spcItems=out;sel._spcStamp=sel.options.length+'|'+(sel.options[0]||{}).value+'|'+(sel.options[sel.options.length-1]||{}).value;return out;
}
// Rank: a name that starts with the query, then a word that starts with it, then anywhere. Every typed word must match.
function spcFind(sel,q){
  const items=spcItems(sel),n=spcNorm(q);if(!n)return items.filter(it=>it.v!=='').slice(0,60);
  const ws=n.split(' '),hits=[];
  items.forEach(it=>{if(it.v==='')return;const hay=it.nm.join(' | ');if(!ws.every(w=>hay.indexOf(w)>=0))return;
    const r=it.nm.some(x=>x.indexOf(n)===0)?0:it.nm.some(x=>(' '+x).indexOf(' '+ws[0])>=0)?1:2;hits.push([r,it])});
  const out=hits.sort((a,b)=>a[0]-b[0]||a[1].i-b[1].i).slice(0,60).map(h=>h[1]);out.forEach(it=>{const s=it.x&&(it.x.parent||it.x);it.syn=s&&typeof synHit==='function'?synHit(s,q):''});return out;
}
function spcShow(it){
  const x=it.x;if(!x||!x.latin)return esc(it.t);
  const s=x.parent||x,cm=commonName(s)||(s.m&&(s.m.en||s.m.sv))||'';
  return '<i>'+esc(s.latin)+'</i>'+(x.cv&&x!==s?' <b>'+esc(cvQ(x.cv))+'</b>':'')+(cm?'<small>'+esc(cm)+'</small>':'')+(it.syn?'<small class="spcsyn">'+esc(tr('synonym: ','synonym: ','synoniem: ')+it.syn)+'</small>':'');
}
// The text shown in the field for the current value.
function spcLabel(sel){
  const o=sel.selectedOptions&&sel.selectedOptions[0];if(!o||o.value==='')return '';
  if(o.dataset.spcNew)return sel.dataset.spc==='cvnew'?cvQ(o.dataset.spcNew):o.dataset.spcNew;
  const x=typeof byRef==='function'?byRef(o.value):null;
  if(x&&x.latin){const s=x.parent||x,cm=commonName(s)||(s.m&&(s.m.en||s.m.sv))||'';return s.latin+(x.cv&&x!==s?' '+cvQ(x.cv):'')+(cm?' — '+cm:'')}
  return o.textContent.replace(/^ +/,'');
}
function spcPh(sel){return sel.dataset.spcPh||(sel.dataset.spc==='cvnew'?tr('Type a cultivar name','Skriv ett sortnamn','Typ een cultivarnaam'):sel.dataset.spcKind==='plant'?tr('Type a plant name','Skriv en växts namn','Typ een plantnaam'):tr('Type a name (Latin, English, Swedish, Dutch)','Skriv ett namn (latin, svenska, engelska, nederländska)','Typ een naam (Latijn, Nederlands, Engels, Zweeds)'))}
function spcSync(sel){
  const w=sel._spc;if(!w)return;const i=w.input;i.placeholder=spcPh(sel);
  i.disabled=SPC_DIS?SPC_DIS.get.call(sel):sel.hasAttribute('disabled');
  if(document.activeElement!==i)i.value=spcLabel(sel);
  w.btn.disabled=i.disabled;sel._spcItems=null;
}
function spcClose(sel){const w=sel._spc;if(!w)return;w.list.hidden=true;w.input.setAttribute('aria-expanded','false');w.act=-1}
// A typed new species is checked against GBIF (already a registered service, used by Add a species): unknown names
// and names GBIF only knows as a genus are not offered; a close spelling is offered as "Did you mean". Without a
// connection the name is offered unchecked and says so.
function spcGbif(latin){
  if(!svcOn('gbif')||!navigator.onLine)return {state:'off'};
  const r=GBIF_C.get(latin);if(r)return r.__fail?{state:'off'}:{state:'done',r};
  return {state:'wait'};
}
async function spcGbifFetch(sel,latin){
  if(sel._spcGb===latin)return;sel._spcGb=latin;
  try{const q=await svcFetch('gbif',svcUrl('gbif')+'/species/match?kingdom=Plantae&name='+encodeURIComponent(latin));if(!q.ok)throw 0;GBIF_C.set(latin,await q.json())}catch(e){GBIF_C.set(latin,{__fail:true})}
  sel._spcGb='';const w=sel._spc;if(w&&!w.list.hidden&&document.activeElement===w.input){const a=spcLatin(w.input.value.trim());if(a&&a.latin===latin)spcOpen(sel,w.input.value.trim())}
}
const SPC_RANKS=['SPECIES','SUBSPECIES','VARIETY','FORM','HYBRID'];
function spcNewHTML(sel,w,q,hits){
  // 2.17.7: data-spc="cvnew" (cultivar of the chosen species): a typed name that is not one of its cultivars can be
  // used as a NEW cultivar; the side panel then asks to confirm it (Ruben 25 Dec).
  if(sel.dataset.spc==='cvnew'){const n=cvNorm(q);if(!n||hits.some(it=>cvKey(it.v)===cvKey(n)))return '';
    return '<button type="button" role="option" id="'+w.id+'onew" class="spc-new" data-spcnew="'+esc(n)+'"><span>'+esc(tr('New cultivar: ','Ny sort: ','Nieuwe cultivar: '))+'<b>'+esc(cvQ(n))+'</b></span><small>'+esc(tr('not a cultivar of this species in the database yet','ännu inte en sort av den här arten i databasen','nog geen cultivar van deze soort in de database'))+'</small></button>'}
  const nl=sel.dataset.spc==='new'&&q?spcLatin(q):null;if(!nl||bySid.get(nl.sid)||hits.some(it=>it.x&&it.x.latin&&spcNorm(it.x.latin)===spcNorm(nl.latin)))return '';
  const g=spcGbif(nl.latin),btn=(latin,lead,note)=>'<button type="button" role="option" id="'+w.id+'onew" class="spc-new" data-spcnew="'+esc(latin)+'"><span>'+esc(lead)+'<i>'+esc(latin)+'</i></span><small>'+esc(note)+'</small></button>';
  const later=tr('Saved now; Artie fills in the sheet later','Sparas nu; Artie fyller i bladet senare','Nu opgeslagen; Artie vult het blad later in');
  if(g.state==='wait'){spcGbifFetch(sel,nl.latin);return '<p class="muted spc-wait" style="margin:6px 10px">'+esc(tr('Checking the name in GBIF…','Kontrollerar namnet i GBIF…','Naam controleren in GBIF…'))+'</p>'}
  if(g.state==='off')return btn(nl.latin,tr('New species: ','Ny art: ','Nieuwe soort: '),later+' · '+tr('name not checked (no connection to GBIF)','namnet är inte kontrollerat (ingen kontakt med GBIF)','naam niet gecontroleerd (geen verbinding met GBIF)'));
  const r=g.r,mt=r.matchType||'NONE',cn=r.canonicalName||'';
  if(mt==='NONE'||mt==='HIGHERRANK'||SPC_RANKS.indexOf(String(r.rank||''))<0||!cn||cn.split(' ').length<2)
    return '<p class="muted spc-bad" style="margin:6px 10px">'+esc(tr('“','”','“')+nl.latin+tr('” is not a plant name GBIF knows. Check the spelling of the Latin name (genus and species).','” är inget växtnamn som GBIF känner till. Kontrollera stavningen av det latinska namnet (släkte och art).','” is geen plantennaam die GBIF kent. Controleer de spelling van de Latijnse naam (geslacht en soort).'))+'</p>';
  const a=spcLatin(cn)||nl;
  if(bySid.get(a.sid)){const x=bySid.get(a.sid);return '<button type="button" role="option" id="'+w.id+'odym" data-spcv="'+esc(x.sid)+'"><span>'+esc(tr('Did you mean ','Menade du ','Bedoelde je '))+'<i>'+esc(x.latin)+'</i>?</span></button>'}
  const syn=r.status==='SYNONYM'&&r.species&&r.species!==cn?' · '+tr('GBIF: synonym of ','GBIF: synonym till ','GBIF: synoniem van ')+r.species:'';
  return mt==='FUZZY'&&spcNorm(cn)!==spcNorm(nl.latin)?btn(a.latin,tr('Did you mean the new species ','Menade du den nya arten ','Bedoelde je de nieuwe soort '),later+syn):btn(a.latin,tr('New species: ','Ny art: ','Nieuwe soort: '),later+' · '+tr('known in GBIF','känd i GBIF','bekend bij GBIF')+syn);
}
function spcOpen(sel,q){
  const w=sel._spc,hits=spcFind(sel,q);
  let h=hits.map((it,k)=>'<button type="button" role="option" id="'+w.id+'o'+k+'" data-spcv="'+esc(it.v)+'" aria-selected="'+(it.v===SPC_VAL.get.call(sel))+'">'+spcShow(it)+'</button>').join('');
  const nh=spcNewHTML(sel,w,q,hits);h+=nh;
  if(!hits.length&&!/role="option"/.test(nh))h+='<p class="muted" style="margin:6px 10px">'+esc(q?tr('Nothing matches','Inget matchar','Niets gevonden')+' “'+q+'”.'+(sel.dataset.spc==='new'&&!nh?' '+tr('For a new species, type its Latin name (genus and species).','För en ny art, skriv det latinska namnet (släkte och art).','Voor een nieuwe soort: typ de Latijnse naam (geslacht en soort).'):''):tr('Start typing a name.','Börja skriva ett namn.','Begin een naam te typen.'))+'</p>';
  if(!q&&hits.length>=60)h+='<p class="muted" style="margin:6px 10px;font-size:13px">'+esc(tr('Type to find the others.','Skriv för att hitta de andra.','Typ om de andere te vinden.'))+'</p>';
  w.list.innerHTML=h;w.list.hidden=false;w.input.setAttribute('aria-expanded','true');w.list.scrollTop=0;
  w.act=q?0:-1;spcMark(sel,false);
}
function spcMark(sel,scroll){const w=sel._spc,bs=[...w.list.querySelectorAll('[role=option]')];bs.forEach((b,k)=>b.classList.toggle('act',k===w.act));const a=bs[w.act];w.input.setAttribute('aria-activedescendant',a?a.id:'');if(a&&scroll!==false)a.scrollIntoView({block:'nearest'})}
function spcPick(sel,b){
  if(b.dataset.spcnew&&sel.dataset.spc==='cvnew'){
    [...sel.querySelectorAll('option[data-spc-new]')].forEach(o=>o.remove());
    const o=document.createElement('option');o.value=b.dataset.spcnew;o.textContent=b.dataset.spcnew;o.dataset.spcNew=b.dataset.spcnew;sel.appendChild(o);SPC_VAL.set.call(sel,o.value);
  }else if(b.dataset.spcnew){
    const a=spcLatin(b.dataset.spcnew);if(!a)return;
    [...sel.querySelectorAll('option[data-spc-new]')].forEach(o=>o.remove());
    const o=document.createElement('option');o.value=a.sid;o.textContent=a.latin;o.dataset.spcNew=a.latin;sel.appendChild(o);SPC_VAL.set.call(sel,a.sid);
  }else{[...sel.querySelectorAll('option[data-spc-new]')].forEach(o=>o.remove());SPC_VAL.set.call(sel,b.dataset.spcv)}
  spcClose(sel);sel._spc.input.value=spcLabel(sel);sel._spcItems=null;
  sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}));
}
// Turn one <select data-spc> into the typing field (once); later calls only refresh the shown text.
function spCombo(sel){
  if(!sel||sel.tagName!=='SELECT')return;if(sel._spc){spcSync(sel);return}
  const id='spc'+(++spcN),wrap=document.createElement('div');wrap.className='spcombo spc';
  const ph=spcPh(sel);
  wrap.innerHTML='<input type="text" id="'+id+'" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="'+id+'l" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search" placeholder="'+esc(ph)+'">'+
    '<button type="button" class="spcbtn" tabindex="-1" aria-label="'+esc(tr('Show the list','Visa listan','Toon de lijst'))+'"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'+
    '<div class="spclist" id="'+id+'l" role="listbox" hidden></div>';
  sel.parentNode.insertBefore(wrap,sel.nextSibling);sel.classList.add('spc-native');sel.tabIndex=-1;sel.setAttribute('aria-hidden','true');
  const input=wrap.querySelector('input'),btn=wrap.querySelector('.spcbtn'),list=wrap.querySelector('.spclist');
  const al=sel.getAttribute('aria-label');if(al)input.setAttribute('aria-label',al);
  if(sel.id){const lb=document.querySelector('label[for="'+sel.id+'"]');if(lb)lb.htmlFor=id}
  sel._spc={input,btn,list,id,act:-1};
  Object.defineProperty(sel,'value',{configurable:true,get(){return SPC_VAL.get.call(this)},set(v){[...this.querySelectorAll('option[data-spc-new]')].forEach(o=>{if(o.value!==v)o.remove()});SPC_VAL.set.call(this,v);spcSync(this)}});
  if(SPC_DIS)Object.defineProperty(sel,'disabled',{configurable:true,get(){return SPC_DIS.get.call(this)},set(v){SPC_DIS.set.call(this,v);spcSync(this)}});
  input.addEventListener('focus',()=>{input.select();spcOpen(sel,'')});
  input.addEventListener('input',()=>spcOpen(sel,input.value.trim()));
  input.addEventListener('keydown',e=>{const bs=[...list.querySelectorAll('[role=option]')],w=sel._spc;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(list.hidden)spcOpen(sel,input.value.trim());w.act=Math.max(0,Math.min(bs.length-1,w.act+(e.key==='ArrowDown'?1:-1)));spcMark(sel)}
    else if(e.key==='Enter'){e.preventDefault();const b=bs[w.act>=0?w.act:0];if(b&&!list.hidden)spcPick(sel,b)}
    else if(e.key==='Escape'){if(!list.hidden){e.stopPropagation();spcClose(sel);input.value=spcLabel(sel)}}});
  input.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==input){spcClose(sel);input.value=spcLabel(sel)}},150));
  btn.addEventListener('mousedown',e=>e.preventDefault());
  btn.addEventListener('click',()=>{if(list.hidden){input.focus()}else{spcClose(sel);input.blur()}});
  list.addEventListener('mousedown',e=>e.preventDefault());
  list.addEventListener('click',e=>{const b=e.target.closest('[role=option]');if(b)spcPick(sel,b)});
  spcSync(sel);
}
// Any <select data-spc> that appears (forms, the plan's side panel, the 2.8 plan) gets the typing field by itself,
// and an enhanced select whose options are rebuilt shows the right text again.
function spcScan(root){(root.matches&&root.matches('select[data-spc]')?[root]:[]).concat(root.querySelectorAll?[...root.querySelectorAll('select[data-spc]')]:[]).forEach(spCombo)}
new MutationObserver(ms=>{ms.forEach(m=>{
  if(m.target&&m.target._spc){spcSync(m.target);return}
  m.addedNodes.forEach(n=>{if(n.nodeType===1)spcScan(n)})})}).observe(document.body,{childList:true,subtree:true});
spcScan(document.body);

// The new species from the typing field, if one was chosen: {sid, latin}.
function spcNewOf(sel){const o=sel&&sel.selectedOptions&&sel.selectedOptions[0];return o&&o.dataset.spcNew?{sid:o.value,latin:o.dataset.spcNew}:null}
// Put a new species on Artie's waitlist without a second message when it is already there.
async function spcAskArtie(latin){
  const a=spcLatin(latin);if(!a||!SB)return 'error';
  if(!CANW)return 'notallowed';
  if(!navigator.onLine){spcQueue(a.latin);return 'queued'}
  try{const r=await SB.rpc('request_autofill',{p_sid:a.sid,p_latin:a.latin});if(r.error)throw r.error;if(isAdmin()&&typeof loadAfRows==='function')loadAfRows();return r.data}catch(e){return 'error'}
}
// Offline: the request waits on this device (ab.artieq) and is sent when the connection is back.
function spcQueue(latin){let q=[];try{q=JSON.parse(store.get('ab.artieq')||'[]')}catch(e){}if(q.indexOf(latin)<0)q.push(latin);store.set('ab.artieq',JSON.stringify(q.slice(-50)))}
async function spcFlush(){
  let q=[];try{q=JSON.parse(store.get('ab.artieq')||'[]')}catch(e){}if(!q.length||!SB||!CANW||!navigator.onLine)return;
  const left=[];for(const l of q){const r=await spcAskArtie(l);if(r==='error'||r==='queued')left.push(l)}
  store.set('ab.artieq',JSON.stringify(left));
}
addEventListener('online',()=>setTimeout(spcFlush,1500));
setTimeout(()=>{if(typeof SB!=='undefined'&&SB)spcFlush()},4000);
// The hint text follows a change of language.
{const sl0=setLang;setLang=function(){const r=sl0.apply(this,arguments);document.querySelectorAll('select[data-spc]').forEach(s=>{if(s._spc)spcSync(s)});return r}}
