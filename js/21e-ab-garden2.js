// Artblad: Garden v2 (2.15.1): the map preview of the garden and the garden calendar.
// Part 21e; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';
/* Handoff HANDOFF-2.15.1 (29 Nov 2026). The preview draws the garden's newest current plan (Ruben 29 Nov: newest not
   archived) on the real map with the plants as dots. It is not an editor: no drawing, and on the phone no panning or
   zooming (one finger scrolls the page). It loads after the rest of Garden and reuses the stored plan shapes; the full
   plan editor is not loaded. Backgrounds: Map (OpenStreetMap), Aerial (PDOK in NL, else Esri, shown live only, never
   saved or printed) and Plan (neutral). The exact site is shown; Garden is only for members. */

/* ---------- state ---------- */
const AB_PV={bg:store.get('ab.pvbg')||'map',show:'all',sel:'',map:null,el:null,tiles:null,aer:null,aerFor:'',lay:null,errs:0,off:false,sig:'',pid:'',fitSig:'',scale:null};
const AB_CAL={act:'all'};
const AB_CALK=[['cal1','plant','Plant','Plantera','Planten'],['cal2','flower','Flower','Blomning','Bloei'],['cal3','harvest','Harvest','Skörd','Oogst'],['cal4','prune','Prune','Beskärning','Snoeien']];

/* ---------- which plan, and the dots ---------- */
// The newest plan that is not archived (by last change, else creation).
function abPvPlan(g){
  const ts=q=>Date.parse(q.updated_at||q.updatedAt||q.created_at||'')||q.createdAt||0;
  return (state.plans||[]).filter(q=>q.project===g.id&&q.status!=='archived'&&!q.deleted_at).sort((a,b)=>ts(b)-ts(a))[0]||null;
}
const abPvMid=c=>{const n=c.length;return n?[c.reduce((a,x)=>a+x[0],0)/n,c.reduce((a,x)=>a+x[1],0)/n]:null};
function abPvShapePt(s){
  const g=s&&s.g;if(!g)return null;
  if(g.type==='Point')return g.coordinates;
  if(g.type==='LineString'){const c=g.coordinates;return c.length?c[Math.floor((c.length-1)/2)].map((v,i)=>(v+c[Math.ceil((c.length-1)/2)][i])/2):null}
  if(g.type==='Polygon')return abPvMid((g.coordinates[0]||[]).slice(0,-1));
  return null;
}
// Status → dot kind: ok (alive, thriving, unknown), warn (struggling), dead, plan (planned); removed is hidden.
const abPvKind=st=>st==='planned'?'plan':st==='struggling'?'warn':st==='dead'?'dead':st==='removed'?'':'ok';
function abPvDots(g,q){
  const out=[],seen=new Set(),recs=pjPlantings(g.id).filter(p=>!isEnc(p));
  (q&&q.shapes||[]).forEach(s=>{
    if(s.plantingId){const p=recs.find(x=>x.id===s.plantingId);if(!p||seen.has(p.id))return;const c=abPvShapePt(s);if(!c)return;seen.add(p.id);
      const k=abPvKind(p.status||'alive');if(k)out.push({id:'p:'+p.id,rec:p,lat:c[1],lng:c[0],k,sid:p.sid});return}
    if(s.kind==='plant'&&s.sid){const c=abPvShapePt(s);if(c)out.push({id:'s:'+s.id,shape:s,lat:c[1],lng:c[0],k:'plan',sid:s.sid})}
  });
  recs.forEach(p=>{if(seen.has(p.id))return;const k=abPvKind(p.status||'alive');if(!k)return;
    let pt=null;if(hasPt(p))pt={lat:Number(p.lat),lng:Number(p.lng)};else if(p.geo&&isFinite(p.geo.lat))pt={lat:Number(p.geo.lat),lng:Number(p.geo.lng)};else{const pp=plPlanPt(p);if(pp)pt=pp}
    if(pt){seen.add(p.id);out.push({id:'p:'+p.id,rec:p,lat:pt.lat,lng:pt.lng,k,sid:p.sid})}});
  return out;
}
const abPvShow=d=>AB_PV.show==='all'||(AB_PV.show==='planned'?d.k==='plan':d.k!=='plan');
function abPvName(d){
  if(d.rec)return plTitle(d.rec);const x=bySid.get(d.sid);return (x?dispName(x):d.sid)+(d.shape&&d.shape.cultivar?' '+cvQ(cvNorm(d.shape.cultivar)):'');
}
// The last entry on a record: the newest dated check, winter, summer, harvest, log line or note.
function abLastEntry(p){
  if(!p)return tr('on the plan, no record yet','på planen, ingen post än','op het plan, nog geen notitie');
  const L=[];const add=(arr,w)=>(arr||[]).forEach(x=>{if(x&&x.date)L.push([String(x.date),w])});
  add(p.checks,tr('status','status','status'));add(p.winters,tr('winter logged','vinter noterad','winter genoteerd'));add(p.summers,tr('summer logged','sommar noterad','zomer genoteerd'));
  add(p.harvests,tr('harvest','skörd','oogst'));add(p.log,tr('note','anteckning','notitie'));
  if(!L.length)return p.status==='planned'?tr('planned','planerad','gepland'):p.date?tr('planted ','planterad ','geplant ')+p.date:tr('no entries yet','inga noteringar än','nog geen notities');
  L.sort((a,b)=>a[0]<b[0]?1:-1);return L[0][1]+' · '+L[0][0];
}
const AB_PVSTAT={ok:'forest',warn:'amber',dead:'lingon',plan:'sky'};
function abPvStatusChip(d){
  if(!d.rec)return abChip(tr('Planned','Planerad','Gepland'),'sky');
  const st=d.rec.status||'alive',o=PSTAT.find(x=>x.k===st);return abChip(o?tr(o.en,o.sv):st,AB_PVSTAT[d.k]||'neutral',{dot:true});
}

/* ---------- markup ---------- */
// The slot Garden renders; the live preview node is moved into it, so the map survives re-renders.
function abPvSlot(){return '<div id="abPvSlot"></div>'}
function abPvBgBtns(){
  return '<div class="ab-pv-bg" role="group" aria-label="'+esc(tr('Background','Bakgrund','Achtergrond'))+'">'+[['map',tr('Map','Karta','Kaart')],['aerial',tr('Aerial','Flygfoto','Luchtfoto')],['plan',tr('Plan','Plan','Plan')]].map(b=>
    '<button type="button" data-act="ab-pvbg" data-k="'+b[0]+'" aria-pressed="'+(AB_PV.bg===b[0])+'">'+esc(b[1])+'</button>').join('')+'</div>';
}
function abPvChips(){
  return '<div class="ab-filters ab-pv-show" role="group" aria-label="'+esc(tr('Show','Visa','Toon'))+'">'+[['all',tr('All','Alla','Alle')],['planted',tr('Planted','Planterade','Geplant')],['planned',tr('Planned','Planerade','Gepland')]].map(x=>
    abFChip(x[1],AB_PV.show===x[0],' data-act="ab-pvshow" data-k="'+x[0]+'"')).join('')+'</div>';
}
function abPvSelHTML(g){
  const d=(AB_PV.dots||[]).find(x=>x.id===AB_PV.sel);
  if(!d)return '<p class="ab-note ab-pv-hint">'+esc((AB_PV.dots||[]).length?tr('Tap a dot to see the plant.','Tryck på en prick för att se plantan.','Tik op een stip om de plant te zien.'):'')+'</p>';
  const place=d.rec?plPlaceName(d.rec):'';
  return '<div class="ab-pv-sel"><div><b>'+esc(abPvName(d))+'</b><span class="ab-note">'+esc([place,abLastEntry(d.rec)].filter(Boolean).join(' · '))+'</span></div>'+abPvStatusChip(d)+'</div>'+
    '<div class="ab-pv-acts">'+(d.rec?'<a href="#p-'+esc(d.rec.id)+'">'+esc(tr('Open record','Öppna posten','Open record'))+'</a>':'')+'<a href="#mplan">'+esc(tr('Open plan','Öppna planen','Open plan'))+' ›</a></div>';
}
// Laptop: "Selected on the plan" with every plant of the garden as a clickable list.
function abPvSidePanel(g){
  const recs=pjPlantings(g.id).filter(p=>!isEnc(p)&&p.status!=='removed').sort((a,b)=>plTitle(a).localeCompare(plTitle(b)));
  if(AB_PV.pid!==g.id){AB_PV.pid=g.id;AB_PV.sel='';AB_PV.fitSig=''}AB_PV.plan=abPvPlan(g);AB_PV.dots=abPvDots(g,AB_PV.plan);
  const onMap=new Set(AB_PV.dots.map(d=>d.id));
  return '<div class="ab-card ab-pv-side"><p class="ab-label">'+esc(tr('Selected','Vald','Geselecteerd'))+'</p><div id="abPvSel">'+abPvSelHTML(g)+'</div>'+
    '<p class="ab-label" style="margin-top:14px">'+esc(tr('All my plants','Alla mina växter','Al mijn planten'))+'</p><div class="ab-pv-list" id="abPvList">'+recs.map(p=>{const k=abPvKind(p.status||'alive'),on=onMap.has('p:'+p.id);
      return '<button type="button" data-act="ab-pvpick" data-id="p:'+esc(p.id)+'" aria-pressed="'+(AB_PV.sel==='p:'+p.id)+'"'+(on?'':' title="'+esc(tr('Not on the plan or map','Inte på planen eller kartan','Niet op het plan of de kaart'))+'"')+'><span class="ab-pv-dot ab-pv-'+k+'"></span><span>'+esc(plTitle(p))+'<span class="ab-note"> '+esc(plPlaceName(p)||'')+'</span></span>'+(on?'':'<span class="ab-note">–</span>')+'</button>'}).join('')+'</div></div>';
}

/* ---------- the live preview ---------- */
function abPvNode(){
  if(AB_PV.el)return AB_PV.el;const el=document.createElement('section');el.className='ab-card ab-pv';el.id='abPv';
  el.innerHTML='<div class="ab-pv-map" id="abPvMap" role="region" aria-label=""><div class="ab-pv-msg" id="abPvMsg" hidden></div><div class="ab-pv-north" aria-hidden="true">N ↑</div><div id="abPvBg"></div><p class="ab-pv-off" id="abPvOff" hidden></p></div><div id="abPvChips"></div><div id="abPvBelow"></div>';
  AB_PV.el=el;return el;
}
function abPvMount(g){
  const slot=$('#abPvSlot');if(!slot)return;const el=abPvNode();slot.appendChild(el);
  const q=abPvPlan(g);AB_PV.plan=q;AB_PV.dots=abPvDots(g,q);
  if(AB_PV.pid!==g.id){AB_PV.pid=g.id;AB_PV.sel='';AB_PV.fitSig=''}
  if(AB_PV.sel&&!AB_PV.dots.some(d=>d.id===AB_PV.sel))AB_PV.sel='';
  $('#abPvMap').setAttribute('aria-label',tr('Garden plan of ','Trädgårdsplan för ','Tuinplan van ')+pjName(g.id));
  $('#abPvBg').innerHTML=abPvBgBtns();$('#abPvChips').innerHTML=abPvChips();
  $('#abPvBelow').innerHTML=abLaptop()?'':abPvSelHTML(g);
  const msg=$('#abPvMsg'),site=hasPt(g);
  if(!site&&!AB_PV.dots.length&&!(q&&(q.shapes||[]).length)){
    msg.hidden=false;msg.innerHTML='<a href="#gset" data-act="ab-pvsite">'+esc(tr('Add your garden’s location','Lägg till trädgårdens plats','Voeg de locatie van je tuin toe'))+' ›</a>';
    el.classList.add('ab-pv-empty');if(AB_PV.map){AB_PV.map.remove();AB_PV.map=null;AB_PV.tiles=AB_PV.aer=AB_PV.lay=null;AB_PV.aerFor=''}return}
  el.classList.remove('ab-pv-empty');
  if(!q||!(q.shapes||[]).length){msg.hidden=false;msg.innerHTML='<a href="#mplan">'+esc(tr('Draw your garden on the plan','Rita din trädgård på planen','Teken je tuin op het plan'))+' ›</a>'}else msg.hidden=true;
  // after the rest of Garden: the map library and the tiles never hold up opening the app
  const go=()=>loadLeaflet().then(()=>{if(AB_PV.pid===g.id&&document.body.contains(el))abPvDraw(g)}).catch(()=>{AB_PV.off=true;abPvOffNote()});
  if(window.requestIdleCallback)requestIdleCallback(go,{timeout:400});else setTimeout(go,60);
}
function abPvEnsure(){
  if(AB_PV.map){AB_PV.map.invalidateSize();return AB_PV.map}
  const lap=abLaptop(),box=$('#abPvMap');
  const m=L.map(box,{zoomControl:lap,dragging:lap,touchZoom:lap,scrollWheelZoom:false,doubleClickZoom:lap,boxZoom:false,keyboard:lap,tap:false,maxZoom:22,zoomSnap:.25,attributionControl:true});
  AB_PV.map=m;AB_PV.lay=L.layerGroup().addTo(m);AB_PV.scale=L.control.scale({imperial:false,position:'bottomleft',maxWidth:90}).addTo(m);
  AB_PV.errs=0;return m;
}
function abPvOffNote(){const p=$('#abPvOff');if(!p)return;p.hidden=!AB_PV.off;p.textContent=tr('Map not available offline','Kartan är inte tillgänglig offline','Kaart niet beschikbaar offline')}
// Background: Map = OSM tiles; Aerial = PDOK (NL) or Esri (elsewhere, needs the key); Plan = nothing under the shapes.
function abPvBack(g){
  const m=AB_PV.map;if(!m)return;let bg=AB_PV.bg;const o=hasPt(g)?{lat:Number(g.lat),lng:Number(g.lng)}:m.getCenter();
  if(!navigator.onLine)AB_PV.off=true;
  const cty=mpCountry(o),aerOk=cty==='NL'?svcOn('pdokAerial'):!!(esriKey()&&svcOn('esriImagery'));
  const ab=$('#abPv [data-k=aerial]');if(ab){ab.disabled=!aerOk;ab.title=aerOk?'':tr('Aerial photo not available here','Flygfoto inte tillgängligt här','Luchtfoto hier niet beschikbaar');if(!aerOk)ab.setAttribute('aria-label',tr('Aerial: not available','Flygfoto: inte tillgängligt','Luchtfoto: niet beschikbaar'))}
  if(bg==='aerial'&&!aerOk)bg='map';if(AB_PV.off)bg='plan';
  const wantT=bg==='map'&&svcOn('tiles'),wantA=bg==='aerial'?(cty==='NL'?'nl':'esri'):'';
  if(wantT&&!AB_PV.tiles){AB_PV.tiles=L.tileLayer(svcUrl('tiles'),{maxNativeZoom:19,maxZoom:22,attribution:SERVICES.tiles.attr||''});
    AB_PV.tiles.on('tileerror',()=>{svcNote('tiles',false,'tile error');if(++AB_PV.errs>=4&&!AB_PV.off){AB_PV.off=true;abPvBack(g)}});AB_PV.tiles.on('load',()=>{AB_PV.errs=0;svcNote('tiles',true)});AB_PV.tiles.addTo(m)}
  if(!wantT&&AB_PV.tiles){AB_PV.tiles.remove();AB_PV.tiles=null}
  if(AB_PV.aerFor!==wantA){if(AB_PV.aer){AB_PV.aer.remove();AB_PV.aer=null}AB_PV.aerFor=wantA;
    if(wantA==='nl')AB_PV.aer=L.tileLayer(svcUrl('pdokAerial'),{maxNativeZoom:SERVICES.pdokAerial.maxZoom||19,maxZoom:22,attribution:SERVICES.pdokAerial.attr||''});
    else if(wantA==='esri')AB_PV.aer=L.tileLayer(svcUrl('esriImagery')+'?token='+encodeURIComponent(esriKey()),{maxNativeZoom:SERVICES.esriImagery.maxZoom||19,maxZoom:22,attribution:SERVICES.esriImagery.attr||''});
    if(AB_PV.aer){const k=wantA==='nl'?'pdokAerial':'esriImagery';AB_PV.aer.on('tileerror',()=>{svcNote(k,false,'tile error');if(++AB_PV.errs>=4&&!AB_PV.off){AB_PV.off=true;abPvBack(g)}});AB_PV.aer.on('load',()=>{AB_PV.errs=0;svcNote(k,true)});AB_PV.aer.addTo(m)}}
  m.getContainer().classList.toggle('ab-pv-plain',!wantT&&!wantA);
  $$('#abPv [data-act=ab-pvbg]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===(AB_PV.off?'plan':AB_PV.bg))));
  abPvOffNote();
}
const AB_PVHIDE={note:1,measure:1,plant:1};
function abPvDraw(g){
  const m=abPvEnsure(),q=AB_PV.plan,lay=AB_PV.lay;abPvBack(g);lay.clearLayers();
  const pts=[];
  (q&&q.shapes||[]).forEach(s=>{if(AB_PVHIDE[s.kind]||!s.g)return;const k=MPK[s.kind]||MPK.bed,blk=s.kind==='block';
    const st={color:blk?'#2F5D3A':k.c,weight:s.kind==='path'?5:s.kind==='pline'?2.5:1.5,opacity:.95,fillColor:blk?'#2F5D3A':k.c,fillOpacity:blk?.12:(k.f||0),dashArray:blk||s.kind==='zone'?'6 4':s.kind==='pline'?'2 4':null,interactive:false};
    try{L.geoJSON(s.g,{style:()=>st,interactive:false}).addTo(lay)}catch(e){}
    mpPts(s).forEach(c=>pts.push([c[1],c[0]]))});
  const vis=AB_PV.dots.filter(abPvShow);
  vis.forEach(d=>{const sel=AB_PV.sel===d.id;
    const mk=L.marker([d.lat,d.lng],{icon:L.divIcon({className:'',html:'<span class="ab-pv-dot ab-pv-'+d.k+(sel?' sel':'')+'"></span>',iconSize:[sel?26:20,sel?26:20],iconAnchor:[sel?13:10,sel?13:10]}),
      keyboard:true,title:abPvName(d),alt:abPvName(d),zIndexOffset:sel?1000:0,riseOnHover:true});
    mk.on('click',()=>abPvPick(d.id));mk.addTo(lay)});
  AB_PV.dots.forEach(d=>pts.push([d.lat,d.lng]));
  const sig=g.id+'|'+(q?q.id:'')+'|'+pts.length;
  if(AB_PV.fitSig!==sig){AB_PV.fitSig=sig;
    if(pts.length>1)m.fitBounds(L.latLngBounds(pts),{padding:[24,24],maxZoom:21});
    else if(pts.length===1)m.setView(pts[0],19);
    else if(hasPt(g))m.setView([Number(g.lat),Number(g.lng)],18);
    else m.setView([62,16],4)}
  if(hasPt(g)&&(!q||!(q.shapes||[]).length))L.circleMarker([Number(g.lat),Number(g.lng)],{radius:7,color:'#FFFFFF',weight:2.5,fillColor:'#1F3A2C',fillOpacity:1,interactive:false}).addTo(lay);
}
function abPvPick(id){
  AB_PV.sel=AB_PV.sel===id&&!abLaptop()?'':id;const g=abCur();if(!g)return;
  if(AB_PV.map)abPvDraw(g);
  const b=$('#abPvBelow');if(b&&!abLaptop())b.innerHTML=abPvSelHTML(g);
  const s=$('#abPvSel');if(s)s.innerHTML=abPvSelHTML(g);
  $$('#abPvList [data-act=ab-pvpick]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.id===AB_PV.sel)));
  const d=AB_PV.dots.find(x=>x.id===AB_PV.sel);if(d&&AB_PV.map&&abLaptop())AB_PV.map.panTo([d.lat,d.lng]);
}

/* ---------- the garden calendar ---------- */
// One row per species or cultivar in the garden (planted and planned), by forest layer, then name.
function abCalRows(g){
  const by=new Map();
  pjPlantings(g.id).filter(p=>!isEnc(p)&&['dead','removed'].indexOf(p.status)<0).forEach(p=>{
    const s=bySid.get(p.sid);if(!s)return;const ck=p.cultivar?cvKey(cvNorm(p.cultivar)):'';const c=ck&&(s.cvs||[]).find(x=>x.ck===ck);
    const key=s.sid+(c?'--'+c.ck:'');let r=by.get(key);
    if(!r){r={x:c||s,s,name:c?dispName(c):dispName(s),places:new Set(),planned:true};by.set(key,r)}
    const pl=plPlaceName(p);if(pl)r.places.add(pl);if(p.status!=='planned')r.planned=false});
  return [...by.values()].sort((a,b)=>layerRank(a.s)-layerRank(b.s)||a.name.localeCompare(b.name,state.lang||'sv'));
}
const abCalMonths=(x,k)=>calMo(x.m||{},k).map(Number).filter(n=>n>=1&&n<=12); // 2.18.0: Plant = all sowing/planting months
const abMonName=i=>tr(MONTHS_EN[i],MONTHS_SV[i],MONTHS_NL[i]);
function abCalHTML(g){
  const rows=abCalRows(g),mo=new Date().getMonth(),act=AB_CAL.act,K=AB_CALK.filter(k=>act==='all'||act===k[1]);
  const lab=k=>tr(k[2],k[3],k[4]);
  const chips='<div class="ab-filters" role="group" aria-label="'+esc(tr('Activity','Aktivitet','Activiteit'))+'">'+[['all',tr('All','Alla','Alle'),'']].concat(AB_CALK.map(k=>[k[1],lab(k),k[1]])).map(c=>
    '<button type="button" class="ab-chip" data-act="ab-calact" data-k="'+c[0]+'" aria-pressed="'+(act===c[0])+'">'+(c[2]?'<span class="ab-cal-sw cal-'+c[2]+'"></span>':'')+esc(c[1])+'</button>').join('')+'</div>';
  // "Now:" from the current month, per activity (words, so colour is never the only cue)
  // 2.17.7: the "Plant" part of "Now:" leaves out species that are only planted (nothing planned or in a plan still to plant).
  const now=AB_CALK.map(k=>{const n=k[0]==='cal1'?abPlantNowNames(g,rows,mo+1):rows.filter(r=>abCalMonths(r.x,k[0]).indexOf(mo+1)>=0).map(r=>r.name);return n.length?lab(k)+': '+n.join(', '):''}).filter(Boolean);
  {const sow=abSowNowText(g);if(sow)now.unshift(sow)} // 2.18.0
  const nowTxt=now.length?now.join(' · '):tr('Nothing in your garden this month','Inget i din trädgård den här månaden','Niets in je tuin deze maand');
  const ML=(state.lang==='sv'?MON_SV:state.lang==='nl'?MON_NL:MONTH_NAMES).map(x=>String(x).charAt(0).toUpperCase());
  const head='<div class="ab-cal-row ab-cal-head" aria-hidden="true"><span class="ab-cal-name"></span>'+ML.map((m,i)=>'<span class="ab-cal-m'+(i===mo?' now':'')+'">'+esc(m)+'</span>').join('')+'</div>';
  const body=rows.map(r=>{
    const cells=ML.map((_,i)=>{const on=K.filter(k=>abCalMonths(r.x,k[0]).indexOf(i+1)>=0);
      return '<span class="ab-cal-c'+(i===mo?' now':'')+'" role="img" aria-label="'+esc(abMonName(i)+': '+(on.length?on.map(lab).join(', '):tr('nothing','inget','niets')))+'">'+K.map(k=>k[0]==='cal1'&&on.indexOf(k)>=0&&sowAny(r.x.m)?'<i class="sowi">'+sowSegs(r.x.m,i+1)+'</i>':'<i class="'+(on.indexOf(k)>=0?'cal-'+k[1]:'')+'"></i>').join('')+'</span>'}).join('');
    const sub=[[...r.places].slice(0,2).join(', ')+(r.places.size>2?' +'+(r.places.size-2):''),r.planned?tr('planned','planerad','gepland'):''].filter(Boolean).join(' · ');
    return '<div class="ab-cal-row" data-act="ab-calrow" data-ref="'+esc(r.x.ref||r.x.sid)+'"><a class="ab-cal-name" href="#s-'+esc(r.x.ref||r.x.sid)+'"><b>'+esc(r.name)+'</b><span>'+esc(sub)+'</span></a>'+cells+'</div>'}).join('');
  const legend='<div class="ab-cal-legend">'+AB_CALK.map(k=>'<span><span class="ab-cal-sw cal-'+k[1]+'"></span>'+esc(lab(k))+'</span>').join('')+
    (rows.some(r=>sowAny(r.x.m))?'<span class="sowlg">'+SOW_K.map(x=>'<span><b class="sk sk-'+x[1]+'"></b>'+esc(sowLab(x[1]))+'</span>').join('')+'</span>':'')+
    '<span>'+esc(tr('Dark column = now (','Mörk kolumn = nu (','Donkere kolom = nu (')+abMonName(mo)+tr('). Months from the species sheets.','). Månader från artbladen.','). Maanden uit de soortbladen.'))+' '+esc(tr('Plant = any of sowing indoors, planting out or sowing outdoors; the months may come from another region.','Plantera = förodling inomhus, utplantering eller direktsådd; månaderna kan gälla en annan region.','Planten = binnen voorzaaien, uitplanten of buiten zaaien; de maanden kunnen uit een andere regio komen.'))+'</span></div>';
  return '<section class="ab-card ab-cal" aria-labelledby="abCalH"><div class="ab-cal-top"><h2 id="abCalH" class="ab-card-title">'+esc(tr('Garden calendar','Trädgårdskalender','Tuinkalender'))+'</h2><span class="ab-note">'+rows.length+' '+(rows.length===1?tr('species','art','soort'):tr('species','arter','soorten'))+'</span></div>'+
    (rows.length||abDueList(g).length?chips+'<p class="ab-cal-now"><b>'+esc(tr('Now','Nu','Nu'))+':</b> '+esc(nowTxt)+'</p>'+abSowHTML(g,rows)+(rows.length?'<div class="ab-cal-grid act-'+act+'">'+head+body+'</div>'+legend:'')
      :'<p class="ab-note">'+esc(tr('Add plants to the garden to see their months here.','Lägg till växter i trädgården för att se deras månader här.','Voeg planten aan de tuin toe om hun maanden hier te zien.'))+'</p>')+'</section>';
}

/* ---------- routes and clicks ---------- */
// #gplants = the full plant list ("All my plants"); #garden goes back to the overview.
{const r0=abRoute;abRoute=function(h){
  if(abNew()&&h==='gplants'){AB_G.list=true;show('garden');return true}
  if(abNew()&&(h==='garden'||h==='home'||h===''))AB_G.list=false;
  return r0(h)}}
document.addEventListener('click',e=>{
  if(!abNew())return;const a=e.target.closest&&e.target.closest('[data-act]');if(!a)return;const act=a.dataset.act,g=abCur();
  if(act==='ab-pvbg'){if(a.disabled)return;AB_PV.bg=a.dataset.k;store.set('ab.pvbg',AB_PV.bg);if(a.dataset.k!=='plan'&&navigator.onLine){AB_PV.off=false;AB_PV.errs=0}if(g)abPvBack(g);return}
  if(act==='ab-pvshow'){AB_PV.show=a.dataset.k;if(AB_PV.sel&&!AB_PV.dots.filter(abPvShow).some(d=>d.id===AB_PV.sel))AB_PV.sel='';$('#abPvChips').innerHTML=abPvChips();if(g&&AB_PV.map)abPvDraw(g);if(g){const b=$('#abPvBelow');if(b&&!abLaptop())b.innerHTML=abPvSelHTML(g);const s=$('#abPvSel');if(s)s.innerHTML=abPvSelHTML(g)}return}
  if(act==='ab-pvpick'){abPvPick(a.dataset.id);return}
  if(act==='ab-pvsite'){abGtab='site';return}
  if(act==='ab-calact'){AB_CAL.act=a.dataset.k;if(g){const c=$('#abGarden .ab-cal');if(c)c.outerHTML=abCalHTML(g)}return}
  if(act==='ab-calrow'&&!e.target.closest('a')){location.hash='s-'+a.dataset.ref;return}
});
addEventListener('online',()=>{if(AB_PV.off){AB_PV.off=false;AB_PV.errs=0;const g=abCur();if(g&&AB_PV.map)abPvBack(g)}});
addEventListener('offline',()=>{AB_PV.off=true;const g=abCur();if(g&&AB_PV.map)abPvBack(g)});
