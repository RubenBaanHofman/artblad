// Artblad: the Garden screen, season check, Start a garden, Garden settings, More and the Choose start (2.15.0).
// Part 21c; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';
/* "Garden" is the app's word for a project. The app opens on the PRIMARY garden; without a garden on Species. */

/* ---------- what is due, and the garden summary (v17; without it, worked out here) ---------- */
function abDueCount(g){
  g=g||abCur();if(!g||!projCanEdit(g.id))return 0;const mo=new Date().getMonth()+1,pl=pjPlantings(g.id);
  return mo>=3&&mo<=6?scWinterTodo(pl).length:mo>=8&&mo<=11?scSummerTodo(pl).length:0;
}
const AB_SUM=new Map();
function abSummary(g){
  if(!g||!SB||OFFLINE_AT)return null;if(AB_SUM.has(g.id))return AB_SUM.get(g.id);AB_SUM.set(g.id,null);
  SB.rpc('artblad_garden_summary',{p_project:g.id}).then(r=>{if(!r.error&&r.data){AB_SUM.set(g.id,r.data);if(AB_VIEW==='garden')abGarden()}}).catch(()=>{});
  return null;
}
const abSeason=()=>{const m=new Date().getMonth()+1;return m>=3&&m<=6?'w':m>=8&&m<=11?'s':''};

/* ---------- Garden ---------- */
const AB_G={filter:'all',menu:false};
function abSiteLine(g){
  const v=g.site||{},mx=ownMix(g),parts=[];
  if(g.szone)parts.push(tr('Zone ','Zon ','Zone ')+g.szone);else if(v.usda)parts.push('USDA '+v.usda);
  if(mx)parts.push(tr('your own low ','egen lägsta ','eigen minimum ')+fmtC(mx.t));else if(v.winterLow!=null)parts.push(tr('typical winter low ','typisk vinterlägsta ','typisch winterminimum ')+fmtC(v.winterLow));
  if(v.gdd!=null)parts.push(Math.round(v.gdd)+' °C·d');
  return parts.join(' · ')||(hasPt(g)?tr('Site values not looked up yet','Platsvärden inte hämtade än','Locatiewaarden nog niet opgezocht'):tr('No site point yet','Ingen platspunkt än','Nog geen locatie'));
}
function abNeeds(p){return p.status==='struggling'||!!p.limitTest||(abSeason()==='w'&&scWinterTodo([p]).length>0)||(abSeason()==='s'&&scSummerTodo([p]).length>0)}
function abPlantRows(g){
  const f=AB_G.filter,all=pjPlantings(g.id).filter(p=>!isEnc(p));
  const list=all.filter(p=>f==='all'?p.status!=='removed':f==='needs'?abNeeds(p):f==='planned'?p.status==='planned':f==='limit'?!!p.limitTest:true);
  const by=new Map();list.forEach(p=>{const k=plPlaceName(p)||tr('No place','Ingen plats','Geen plek');(by.get(k)||by.set(k,[]).get(k)).push(p)});
  const fl=[['all',tr('All','Alla','Alle')],['needs',tr('Needs attention','Behöver tillsyn','Vraagt aandacht')],['planned',tr('Planned','Planerade','Gepland')],['limit',tr('Limit tests','Gränstester','Grenstesten')]];
  let h='<div class="ab-filters" role="group" aria-label="'+esc(tr('Show','Visa','Toon'))+'">'+fl.map(x=>abFChip(x[1]+(x[0]==='all'?'':' '+all.filter(p=>x[0]==='needs'?abNeeds(p):x[0]==='planned'?p.status==='planned':!!p.limitTest).length),f===x[0],' data-act="ab-gf" data-k="'+x[0]+'"')).join('')+'</div>';
  if(!list.length)return h+'<p class="ab-note">'+esc(all.length?tr('Nothing here right now.','Inget här just nu.','Hier is nu niets.'):tr('No plants yet. Record + → New planting.','Inga plantor än. Notera + → Ny plantering.','Nog geen planten. Noteer + → Nieuwe aanplant.'))+'</p>';
  [...by.keys()].sort((a,b)=>a.localeCompare(b)).forEach(k=>{
    h+='<p class="ab-label" style="margin:12px 0 6px">'+esc(k)+'</p><div class="ab-list">'+by.get(k).sort((a,b)=>plTitle(a).localeCompare(plTitle(b))).map(p=>
      abRow(esc(plTitle(p)),esc([p.count&&p.count>1?p.count+' '+tr('plants','plantor','planten'):'',p.date||''].filter(Boolean).join(' · ')),abStatus(p.status)+(p.limitTest?abLimitChip():''),{href:'#p-'+p.id})).join('')+'</div>';
  });
  return h;
}
// 2.17.7: species with something still to plant in a garden: planned planting records, and plant shapes in the
// garden's plans (not archived) that are not linked to a planting record yet.
function abPlantDue(g){
  const out=new Set();
  pjPlantings(g.id).forEach(p=>{if(!isEnc(p)&&p.status==='planned'&&p.sid)out.add(p.sid)});
  (typeof mpPlans==='function'?mpPlans(g.id):[]).filter(x=>x.status!=='archived').forEach(pl=>(pl.shapes||[]).forEach(sh=>{if(sh&&sh.sid&&!sh.plantingId)out.add(sh.sid)}));
  return out;
}
// Names for "Plant:" this month: calendar rows still to plant, plus species only drawn in a plan (no record yet).
function abPlantNowNames(g,rows,mo){
  const due=abPlantDue(g),seen=new Set(),out=[];
  // 2.18.0: species with dated steps (frostCal and a garden frost date) are named by abSowNowText instead.
  rows.forEach(r=>{if((r.planned||due.has(r.s.sid))&&!abHasDates(g,r.x)&&abCalMonths(r.x,'cal1').indexOf(mo)>=0){out.push(r.name);seen.add(r.s.sid)}});
  rows.forEach(r=>seen.add(r.s.sid));
  due.forEach(sid=>{if(seen.has(sid))return;const x=bySid.get(sid);if(x&&!abHasDates(g,x)&&abCalMonths(x,'cal1').indexOf(mo)>=0)out.push(dispName(x))});
  return out;
}
function abMonthHTML(g){
  const s=AB_SUM.get(g.id),mo=new Date().getMonth()+1,MN=tr(MONTHS_EN[mo-1],MONTHS_SV[mo-1],MONTHS_NL[mo-1]);
  let groups={};
  if(s&&Array.isArray(s.month))s.month.forEach(r=>{(groups[r.what]=groups[r.what]||new Set()).add(r.sid)});
  else{const own=pjPlantings(g.id).filter(p=>!isEnc(p)&&['alive','struggling','thriving'].indexOf(p.status||'alive')>=0);
    [['plant','cal1'],['flower','cal2'],['harvest','cal3'],['prune','cal4']].forEach(([w,k])=>own.forEach(p=>{const x=bySid.get(p.sid);if(x&&calMo(x.m,k).indexOf(mo)>=0)(groups[w]=groups[w]||new Set()).add(p.sid)}))}
  // 2.17.7: "Plant or sow" only for what is still to be planted: planned records and plan shapes not marked planted.
  // A species that is only in the garden as planted plants gets no planting reminder (Ruben, 25 Dec).
  delete groups.plant;{const due=abPlantDue(g);due.forEach(sid=>{const x=bySid.get(sid);if(x&&calMo(x.m,'cal1').indexOf(mo)>=0)(groups.plant=groups.plant||new Set()).add(sid)})}
  const planned=pjPlantings(g.id).filter(p=>p.status==='planned');
  const lab={harvest:tr('Harvest','Skörda','Oogsten'),flower:tr('Flowering','Blommar','Bloei'),prune:tr('Prune or cut','Beskär','Snoeien'),plant:tr('Plant or sow','Plantera eller så','Planten of zaaien')};
  const rows=['harvest','flower','prune','plant'].filter(k=>groups[k]&&groups[k].size).map(k=>abRow(esc(lab[k]),[...groups[k]].map(sid=>{const x=bySid.get(sid);return esc(x?dispName(x):sid)}).join(', ')));
  if(planned.length)rows.push(abRow(esc(tr('Planned, not planted yet','Planerade, inte planterade än','Gepland, nog niet geplant')),esc(planned.map(plTitle).join(', ')),'',{act:'ab-gf',attrs:' data-k="planned"'}));
  return rows.length?abCard('<div class="ab-list" style="margin:0">'+rows.join('')+'</div>',{label:tr('To do in ','Att göra i ','Te doen in ')+MN}):'';
}
function abActivityHTML(g){
  const s=AB_SUM.get(g.id);if(!s||!Array.isArray(s.activity)||!s.activity.length)return '';
  const L={planting:tr('planted','planterade','plantte'),winter:tr('logged a winter for','noterade en vinter för','noteerde een winter voor'),summer:tr('logged a summer for','noterade en sommar för','noteerde een zomer voor'),harvest:tr('harvested','skördade','oogstte'),note:tr('wrote about','skrev om','schreef over')};
  return abCard('<div class="ab-list" style="margin:0">'+s.activity.slice(0,6).map(a=>{const x=bySid.get(a.sid);return abRow(esc((a.who||tr('A member','En medlem','Een lid'))+' '+(L[a.type]||'')+' '+(x?dispName(x):a.sid||'')),esc(a.date||''))}).join('')+'</div>',{label:tr('Recent activity','Senaste aktivitet','Recente activiteit')});
}
function abGarden(){
  const box=$('#abGarden');if(!box)return;const gs=abGardens();
  if(!gs.length){box.innerHTML='<div class="ab-empty"><h1 class="ab-title">'+esc(tr('Start your first garden','Starta din första trädgård','Begin je eerste tuin'))+'</h1><p>'+esc(tr('A garden keeps your plants, places and plans together. Only the people you add see it.','En trädgård samlar dina plantor, platser och planer. Bara de du lägger till ser den.','Een tuin houdt je planten, plekken en plannen bij elkaar. Alleen wie jij toevoegt ziet hem.'))+'</p>'+abBtn(tr('Start a garden','Starta en trädgård','Begin een tuin'),{v:'primary',href:'#gstart'})+'</div>';return}
  const g=abCur();if(!g)return;pjSet(g.id);store.set('ab.lastgarden',g.id);abSummary(g);
  const prim=abPrimary(),due=abDueCount(g),se=abSeason();
  const menu='<div class="ab-menu" id="abGmenu"'+(AB_G.menu?'':' hidden')+'>'+gs.map(x=>'<button type="button" data-act="ab-gopen" data-id="'+esc(x.id)+'"><span>'+esc(pjName(x.id))+'</span>'+(prim&&prim.id===x.id?abChip(tr('Primary','Huvud','Hoofd'),'forest'):'')+'</button>').join('')+
    '<div class="ab-sep"></div><button type="button" data-act="ab-gprim" data-id="'+esc(g.id)+'"'+(prim&&prim.id===g.id?' disabled':'')+'>'+esc(tr('Make this my primary garden','Gör till min huvudträdgård','Maak dit mijn hoofdtuin'))+'</button>'+
    '<a href="#gstart">'+esc(tr('Start a garden','Starta en trädgård','Begin een tuin'))+'</a><a href="#gset">'+esc(tr('Garden settings','Trädgårdsinställningar','Tuininstellingen'))+'</a></div>';
  const head='<div class="ab-head"><div class="ab-switch"><button type="button" data-menu="1" data-act="ab-gmenu" aria-expanded="'+AB_G.menu+'">'+esc(pjName(g.id))+'</button>'+menu+'</div>'+
    (prim&&prim.id===g.id?abChip(tr('Primary garden','Huvudträdgård','Hoofdtuin'),'forest'):'')+'</div><p class="ab-sub">'+esc(abSiteLine(g))+'</p>';
  // 2.15.1 Garden v2: map preview first, a slim check banner, the garden calendar, then "All my plants" one tap down.
  if(AB_G.list){box.innerHTML=head+abPlantsScreen(g);return}
  const banner=abCheckBanner(g,due,se),lap=abLaptop(),n=pjPlantings(g.id).filter(p=>!isEnc(p)&&p.status!=='removed'),np=new Set(n.map(p=>plPlaceName(p)).filter(Boolean)).size;
  const allRow='<a class="ab-card ab-linkrow" href="#gplants"><b>'+esc(tr('All my plants','Alla mina växter','Al mijn planten'))+'</b><span class="ab-note">'+esc(n.length+' '+(n.length===1?tr('plant','planta','plant'):tr('plants','plantor','planten'))+' · '+np+' '+(np===1?tr('place','plats','plek'):tr('places','platser','plekken')))+' ›</span></a>';
  box.innerHTML=lap?head.replace('</div><p class="ab-sub">',banner+'</div><p class="ab-sub">')+'<div class="ab-gv2"><div>'+abPvSlot()+'</div><div>'+abPvSidePanel(g)+'</div></div>'+abCalHTML(g)+allRow
    :head+abPvSlot()+banner+abCalHTML(g)+allRow;
  abPvMount(g);
}
// The full plant list (was on Garden until 2.15.0), with the filters and the recent activity.
function abPlantsScreen(g){
  return '<p><a class="ab-back" href="#garden">‹ '+esc(tr('Back to the garden','Tillbaka till trädgården','Terug naar de tuin'))+'</a></p><h2 class="ab-h2">'+esc(tr('All my plants','Alla mina växter','Al mijn planten'))+'</h2>'+
    abCard(abPlantRows(g)+'<div class="acts" style="margin-top:8px">'+abBtn(tr('All records and encounters','Alla planteringar och möten','Alle aanplantingen en waarnemingen'),{v:'quiet',href:'#plantings'})+'</div>')+abActivityHTML(g);
}
// Season check banner: slim, only while a check is due.
function abCheckBanner(g,due,se){
  if(!due||!se)return '';
  const t=(se==='w'?tr('Winter check: ','Vinterkoll: ','Wintercontrole: '):tr('Summer check: ','Sommarkoll: ','Zomercontrole: '))+due+' '+(due===1?tr('plant left','planta kvar','plant over'):tr('plants left','plantor kvar','planten over'));
  const u=se==='w'?tr('Due until the end of June','Senast i slutet av juni','Tot eind juni'):tr('Due until the end of November','Senast i slutet av november','Tot eind november');
  return '<a class="ab-banner" href="#check"><span><b>'+esc(t)+'</b><span class="ab-note">'+esc(u)+'</span></span><b class="ab-go">'+esc(tr('Go','Gå','Ga'))+' ›</b></a>';
}

/* ---------- Season check (one tap per plant) ---------- */
let AB_THANKS=null;
function abCheck(){
  const box=$('#abCheck');if(!box)return;const g=abCur();if(!g){box.innerHTML='';return}pjSet(g.id);
  const se=abSeason()||'w';if(scState.pid!==g.id||!scState.k){scState.pid=g.id;scState.k=se}
  let h='<div class="ab-head"><h1 class="ab-title">'+esc(se==='w'?tr('Winter check','Vinterkoll','Wintercontrole'):tr('Summer check','Sommarkoll','Zomercontrole'))+'</h1>'+abBtn(tr('Back to the garden','Tillbaka till trädgården','Terug naar de tuin'),{v:'quiet',href:'#garden'})+'</div>';
  if(AB_THANKS)h+=abCard('<p class="ab-due-title">'+esc(tr('Thank you','Tack','Dank je'))+'</p><p class="ab-note">'+esc(AB_THANKS)+'</p>',{cls:'ab-card-due'});
  h+='<p class="ab-sub">'+esc(se==='w'?tr('The lowest temperature is filled in from the nearest weather station, or from your own reading.','Lägsta temperaturen fylls i från närmaste väderstation, eller från din egen mätning.','De laagste temperatuur komt van het dichtstbijzijnde weerstation, of van je eigen meting.'):tr('The summer’s heat sum is added for each plant.','Sommarens värmesumma läggs till för varje planta.','De warmtesom van de zomer wordt bij elke plant gezet.'))+'</p>';
  h+='<div class="ab-card" id="abCheckBox">'+scHTML(g)+'</div>';
  if(se==='w')h+=abBtn(tr('I measured my own low','Jag mätte en egen lägsta','Ik heb zelf een minimum gemeten'),{v:'quiet',act:'ab-rec-low'});
  box.innerHTML=h;
  // one tap per plant: the choices as buttons (the select stays as the value the old code saves)
  $$('#abCheckBox .scbox select.sc-o').forEach(sel=>{const w=document.createElement('div');w.className='ab-tapset';w.setAttribute('role','group');
    [...sel.options].forEach(o=>{const b=document.createElement('button');b.type='button';b.textContent=o.textContent;b.setAttribute('aria-pressed',String(sel.value===o.value));if(['died','not'].indexOf(o.value)>=0)b.className='bad';
      b.addEventListener('click',()=>{sel.value=o.value;w.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});w.appendChild(b)});sel.after(w)});
  // limit tests are marked in the list, so losses are reported as clearly as survivals
  $$('#abCheckBox [data-sc]').forEach(el=>{const q=(state.plantings||[]).find(x=>x.id===el.dataset.sc);if(q&&q.limitTest&&!el.querySelector('.ab-limit'))el.querySelector('span').insertAdjacentHTML('beforeend',' '+abLimitChip())});
}
const abScSave0=scSave;
scSave=async function(){
  const n=$$('.scbox [data-sc]').filter(el=>el.querySelector('.sc-o').value).length;
  await abScSave0();
  if(abNew()&&AB_VIEW==='check'&&!scState.k&&n){AB_THANKS=n+' '+(n===1?tr('record added','notering tillagd','notitie toegevoegd'):tr('records added','noteringar tillagda','notities toegevoegd'))+'. '+tr('They count for everyone as sums, never as your records or your place.','De räknas för alla som summor, aldrig som dina noteringar eller din plats.','Ze tellen voor iedereen als sommen, nooit als jouw notities of jouw plek.');abCheck()}
};

/* ---------- New planting (planting minimum handled on save) ---------- */
function abNewPlanting(){const g=abCur();if(g)pjSet(g.id);go('plantings');setTimeout(()=>{plFormOpen(null,'','','',true);const s=$('#plProj');if(s&&g){s.value=g.id;s.dispatchEvent(new Event('change',{bubbles:true}))}},80)}

/* ---------- Start a garden (any time) ---------- */
const AB_ST={step:1,name:'',lat:'',lng:'',place:{name:'',kind:'bed',sun:'',moist5:'',soil:'',ph:''},busy:false,id:''};
function abStart(){
  const box=$('#abStart');if(!box)return;const s=AB_ST;
  const steps='<div class="ab-steps" aria-label="'+esc(tr('Step ','Steg ','Stap ')+s.step+' / 4')+'">'+[1,2,3,4].map(i=>'<span class="'+(i<=s.step?'on':'')+'"></span>').join('')+'</div>';
  let h='<h1 class="ab-title" style="margin:12px 0">'+esc(tr('Start a garden','Starta en trädgård','Begin een tuin'))+'</h1>'+steps;
  if(!CANW){box.innerHTML=h+'<p class="ab-note">'+esc(tr('Your account can read but not add. Ask the admin to make you a contributor.','Ditt konto kan läsa men inte lägga till. Be admin göra dig till bidragsgivare.','Je account kan lezen maar niet toevoegen. Vraag de beheerder je bijdrager te maken.'))+'</p>';return}
  if(s.step===1)h+='<label class="ab-field">'+esc(tr('Name of the garden','Trädgårdens namn','Naam van de tuin'))+'<input id="abStName" maxlength="80" value="'+esc(s.name)+'" placeholder="'+esc(tr('Björksjön','Björksjön','Björksjön'))+'"></label>'+abBtn(tr('Next','Nästa','Volgende'),{v:'primary',act:'ab-st-next',block:true});
  if(s.step===2)h+='<p class="ab-note">'+esc(tr('Where is it? The exact point is seen only by the garden’s members; winter lows, heat sum and soil are looked up from it.','Var ligger den? Den exakta punkten ser bara trädgårdens medlemmar; vinterlägsta, värmesumma och jord hämtas utifrån den.','Waar ligt hij? Het exacte punt zien alleen de leden van de tuin; winterminimum, warmtesom en grond worden ermee opgezocht.'))+'</p>'+
    '<div class="acts" style="margin:12px 0">'+abBtn(tr('Use my location','Använd min position','Gebruik mijn locatie'),{act:'ab-st-gps',v:'primary'})+'</div>'+
    '<label class="ab-field">'+esc(tr('Or type latitude, longitude','Eller skriv latitud, longitud','Of typ breedte, lengte'))+'<input id="abStGeo" inputmode="decimal" placeholder="63.82, 20.26" value="'+esc(s.lat!==''?s.lat+', '+s.lng:'')+'"><span class="ab-field-hint"><span></span>'+(s.lat!==''?'<span class="ab-src ab-src-own">'+esc(tr('Typed by you','Skrivet av dig','Door jou getypt'))+'</span>':'')+'</span></label>'+
    '<div class="acts">'+abBtn(tr('Back','Tillbaka','Terug'),{act:'ab-st-back'})+abBtn(tr('Next','Nästa','Volgende'),{v:'primary',act:'ab-st-next'})+abBtn(tr('Skip for now','Hoppa över','Nu overslaan'),{v:'quiet',act:'ab-st-skip'})+'</div>';
  if(s.step===3){const P=s.place,sel=(id,opts,v)=>'<select id="'+id+'"><option value="">–</option>'+opts.map(o=>'<option value="'+o[0]+'"'+(String(v)===o[0]?' selected':'')+'>'+esc(abT3(o))+'</option>').join('')+'</select>';
    h+='<p class="ab-note">'+esc(tr('Your first place: a bed, a zone or a row. You can add more later, or skip.','Din första plats: en bädd, en zon eller en rad. Du kan lägga till fler senare, eller hoppa över.','Je eerste plek: een bed, een zone of een rij. Later kun je er meer toevoegen, of sla over.'))+'</p>'+
      '<label class="ab-field">'+esc(tr('Name','Namn','Naam'))+'<input id="abPlName" maxlength="60" value="'+esc(P.name)+'" placeholder="'+esc(tr('South bed','Södra bädden','Zuidbed'))+'"></label>'+
      '<label class="ab-field">'+esc(tr('Kind','Slag','Soort'))+sel('abPlKind',AB_KINDS,P.kind)+'</label>'+
      '<label class="ab-field">'+esc(tr('Light','Ljus','Licht'))+sel('abPlSun',[['full','Full sun','Full sol','Volle zon'],['part','Part shade','Halvskugga','Halfschaduw'],['shade','Shade','Skugga','Schaduw']],P.sun)+'</label>'+
      '<label class="ab-field">'+esc(tr('Moisture','Fukt','Vocht'))+sel('abPlM5',AB_M5LAB,P.moist5)+'</label>'+
      '<label class="ab-field">'+esc(tr('Soil','Jord','Grond'))+sel('abPlSoil',SOIL.map(o=>[o.k,o.en,o.sv,nl(o.en)]),P.soil)+'</label>'+
      '<label class="ab-field">pH'+sel('abPlPh',AB_PH,P.ph)+'</label>'+
      '<div class="acts">'+abBtn(tr('Back','Tillbaka','Terug'),{act:'ab-st-back'})+abBtn(tr('Create my garden','Skapa min trädgård','Mijn tuin aanmaken'),{v:'primary',act:'ab-st-make',disabled:s.busy})+abBtn(tr('Skip the place','Hoppa över platsen','Plek overslaan'),{v:'quiet',act:'ab-st-make0',disabled:s.busy})+'</div>';}
  if(s.step===4){const g=pjById(s.id);
    h+=abCard('<p class="ab-due-title">'+esc((g?pjName(g.id):s.name)+' '+tr('is ready','är klar','is klaar'))+'</p><p class="ab-note">'+esc(tr('Only you see it until you add members (Garden settings › Members).','Bara du ser den tills du lägger till medlemmar (Trädgårdsinställningar › Medlemmar).','Alleen jij ziet hem tot je leden toevoegt (Tuininstellingen › Leden).'))+'</p>',{cls:'ab-card-due'})+
      '<div class="ab-list">'+abRow(esc(tr('Add your first planting','Lägg till din första plantering','Voeg je eerste aanplant toe')),'','›',{act:'ab-rec-plant'})+
      (g&&hasPt(g)?abRow(esc(tr('Look up the site values (1–2 min)','Hämta platsvärdena (1–2 min)','Zoek de locatiewaarden op (1–2 min)')),esc(tr('Winter lows, heat sum, soil','Vinterlägsta, värmesumma, jord','Winterminimum, warmtesom, grond')),'›',{act:'ab-st-look'}):'')+
      abRow(esc(tr('Draw the garden plan','Rita trädgårdsplanen','Teken het tuinplan')),esc(tr('Best on a laptop','Bäst på en dator','Het best op een laptop')),'›',{href:'#mplan'})+
      abRow(esc(tr('Open the garden','Öppna trädgården','Open de tuin')),'','›',{href:'#garden'})+'</div>';}
  box.innerHTML=h;
}
async function abStartMake(withPlace){
  const s=AB_ST;if(s.busy)return;s.busy=true;
  const doc={name:s.name.slice(0,80),description:'',country:'',szone:'',usda:'',places:[],createdAt:Date.now()};
  if(s.lat!==''){doc.lat=Number(s.lat);doc.lng=Number(s.lng)}
  if(withPlace){const P={name:($('#abPlName')||{}).value||'',kind:($('#abPlKind')||{}).value||'bed',sun:($('#abPlSun')||{}).value||'',m5:Number(($('#abPlM5')||{}).value)||0,soil:($('#abPlSoil')||{}).value||'',ph:($('#abPlPh')||{}).value||''};
    if(P.name.trim()){const pl={id:randHex(6),name:P.name.trim().slice(0,60),kind:P.kind,micro:{}};if(P.sun)pl.micro.sun=P.sun;if(P.m5){pl.micro.moist5=P.m5;pl.micro.moist=P.m5<=2?'dry':P.m5>=4?'wet':'normal'}if(P.soil)pl.soil=[P.soil];if(P.ph)pl.ph=P.ph;doc.places.push(pl)}}
  try{const id=await Data.saveRow('projects',null,doc);s.id=id;pjSet(id);if(!(state.projects||[]).filter(p=>p.id!==id).length)AB_PRIMARY=id;s.step=4;
    toast(tr('Garden created: ','Trädgård skapad: ','Tuin aangemaakt: ')+doc.name)}catch(e){toast(errMsg(e),'err')}
  s.busy=false;abStart();
}

/* ---------- Garden settings: the project page as tabs (Site · Places · Members · Notes) ---------- */
let abGtab='site';
function abGset(){
  const b=$('#pjBody');if(!b||!abNew())return;b.dataset.gtab=abGtab;
  let t=$('#abGtabs');if(!t){t=document.createElement('div');t.id='abGtabs';b.parentNode.insertBefore(t,b)}
  const g=pjActive();
  t.innerHTML='<div class="ab-head"><h1 class="ab-title">'+esc(tr('Garden settings','Trädgårdsinställningar','Tuininstellingen'))+'</h1>'+abBtn(g?pjName(g.id):'',{v:'quiet',href:'#garden'})+'</div>'+
    '<div class="ab-tabs" role="group">'+[['site',tr('Site','Plats','Locatie')],['places',tr('Places','Platser','Plekken')],['members',tr('Members','Medlemmar','Leden')],['notes',tr('Notes','Anteckningar','Notities')]].map(x=>'<button type="button" data-act="ab-gtab" data-k="'+x[0]+'" aria-pressed="'+(abGtab===x[0])+'">'+esc(x[1])+'</button>').join('')+'</div>';
}

/* ---------- More ---------- */
function abMore(){
  const box=$('#abMore');if(!box)return;const prim=abPrimary(),adm=isAdmin(),th=store.get('ab.theme')||'',z=String(Number(store.get('ab.zoom')||1));
  const gs=abGardens().map(g=>abRow(esc(pjName(g.id)),esc(roleName(projRole(g.id)||'viewer')),prim&&prim.id===g.id?abChip(tr('Primary','Huvud','Hoofd'),'forest'):'<button type="button" class="ab-btn ab-btn-quiet" data-act="ab-gprim" data-id="'+esc(g.id)+'">'+esc(tr('Make primary','Gör till huvud','Maak hoofdtuin'))+'</button>')).join('');
  const link=(href,t,meta,trail)=>abRow(esc(t),meta?esc(meta):'',trail||'›',{href});
  let h='<h1 class="ab-title" style="margin:12px 0">'+esc(abW('more'))+'</h1>'+
    abCard('<div class="ab-list" style="margin:0">'+gs+link('#gstart',tr('Start a garden','Starta en trädgård','Begin een tuin'))+link('#gset',tr('Garden settings','Trädgårdsinställningar','Tuininstellingen'),abCur()?pjName(abCur().id):'')+'</div>',{label:tr('Gardens','Trädgårdar','Tuinen')})+
    abCard('<div class="ab-list" style="margin:0">'+link('#plantings',tr('All planting records and encounters','Alla planteringar och möten','Alle aanplantingen en waarnemingen'))+link('#calendar',tr('Flowering and harvest calendar','Blom- och skördekalender','Bloei- en oogstkalender'))+link('#compare',tr('Compare species','Jämför arter','Soorten vergelijken'))+link('#lists',tr('Shared lists','Delade listor','Gedeelde lijsten'))+
      ((state.projects||[]).some(p=>gpPlan(p))?link('#plan',tr('Garden plan in metres (2.8)','Trädgårdsplan i meter (2.8)','Tuinplan in meters (2.8)')):'')+'</div>',{label:tr('Tools','Verktyg','Gereedschap')})+
    abCard('<div class="ab-list" style="margin:0">'+(CANW?link('#add',tr('Add a species','Lägg till en art','Soort toevoegen')):'')+(adm?link('#gaps',tr('Fill the gaps','Fyll luckorna','Vul de gaten')):'')+link('#autofill',tr('Ask Artie','Fråga Artie','Vraag Artie'))+(FAMILY?'':link('#me',tr('My contributions','Mina bidrag','Mijn bijdragen')))+(CANW||FAMILY?'':link('#join',tr('Become a contributor','Bli bidragsgivare','Word bijdrager')))+'</div>',{label:tr('Contribute','Bidra','Bijdragen')});
  if(adm)h+=abCard('<div class="ab-list" style="margin:0">'+link('#admin',abW('review'),'',abBadge()?'<i class="ab-tdot" style="position:static;display:inline-block"></i> ›':'›')+link('#admin',tr('Dashboard and service check','Översikt och tjänstekontroll','Dashboard en servicecontrole'))+link('#trash',tr('Trash','Papperskorg','Prullenbak'))+'</div>',{label:tr('Admin','Admin','Beheer')});
  else h+=abCard('<div class="ab-list" style="margin:0">'+link('#trash',tr('Trash','Papperskorg','Prullenbak'))+'</div>');
  h+=abCard('<p class="ab-label">'+esc(tr('Language','Språk','Taal'))+'</p><div class="ab-seg" role="group">'+[['en','English'],['sv','Svenska'],['nl','Nederlands']].map(l=>'<button type="button" data-lang="'+l[0]+'" aria-pressed="'+(state.lang===l[0])+'">'+l[1]+'</button>').join('')+'</div>'+
    '<p class="ab-label">'+esc(tr('Text size','Textstorlek','Tekstgrootte'))+'</p><div class="ab-seg" role="group">'+[['0.9','A−'],['1','A'],['1.12','A+']].map(o=>'<button type="button" data-zoom="'+o[0]+'" aria-pressed="'+(z===String(Number(o[0])))+'">'+o[1]+'</button>').join('')+'</div>'+
    '<p class="ab-label">'+esc(tr('Theme','Tema','Thema'))+'</p>'+abSeg([['',tr('Auto','Auto','Auto')],['light',tr('Light','Ljust','Licht')],['dark',tr('Dark','Mörkt','Donker')],['outdoor',tr('Outdoor','Utomhus','Buiten')]],th,'data-abtheme')+
    '<label class="chk" style="display:flex;gap:8px;align-items:center;min-height:var(--ab-touch)"><input type="checkbox" data-act="ab-old"'+(abNew()?'':' checked')+'> '+esc(tr('Use the old layout (2.14) on this device','Använd den gamla layouten (2.14) på den här enheten','Gebruik de oude indeling (2.14) op dit apparaat'))+'</label>'+
    '<div class="acts">'+'<button type="button" class="ab-btn ab-btn-secondary" data-act="install" id="installBtn2"'+(typeof installEvt!=='undefined'&&installEvt?'':' hidden')+'>'+esc(tr('Install as an app','Installera som app','Installeren als app'))+'</button>'+
      (SESSION&&SESSION.user?'<button type="button" class="ab-btn ab-btn-secondary" data-act="set-name">'+esc(tr('Change username','Ändra användarnamn','Gebruikersnaam wijzigen'))+'</button>':'')+'</div>',{label:tr('Settings','Inställningar','Instellingen')});
  h+=abCard('<div class="ab-list" style="margin:0">'+link('#help',tr('Help and manual','Hjälp och manual','Hulp en handleiding'))+'</div><p class="ab-note">'+esc(tr('Version ','Version ','Versie ')+APP_VERSION)+(SESSION&&SESSION.user?' · '+esc(PROFILES.get(SESSION.user.id)||''):'')+'</p>'+
    (SESSION&&SESSION.user?abBtn(tr('Sign out','Logga ut','Afmelden'),{act:'signout',v:'danger',block:true}).replace('data-act="signout"','data-act="signout"'):''));
  box.innerHTML=h;
}

/* ---------- Choose: start from my site, a place, or a described spot ---------- */
const AB_CH={from:'',place:''};
function abChooseHead(){
  const v=$('#v-pick');if(!v||!abNew())return;let el=$('#abChoose');if(!el){el=document.createElement('div');el.id='abChoose';v.insertBefore(el,v.firstChild)}
  const g=abCur(),pl=g?(g.places||[]):[];if(!AB_CH.from)AB_CH.from=g?'site':'describe';
  el.innerHTML='<h1 class="ab-title" style="margin:12px 0 8px">'+esc(abW('choose'))+'</h1><p class="ab-sub" style="margin-bottom:8px">'+esc(tr('Will it grow at your place? Start from your garden, one of its places, or describe a spot.','Växer den hos dig? Utgå från din trädgård, en av dess platser, eller beskriv en plats.','Groeit hij bij jou? Begin bij je tuin, een van de plekken, of beschrijf een plek.'))+'</p>'+
    abSeg([['site',tr('My site','Min plats','Mijn locatie')],['place',tr('A place','En plats','Een plek')],['describe',tr('Describe','Beskriv','Beschrijf')]],AB_CH.from,'data-abfrom')+
    (AB_CH.from==='place'?(pl.length?'<label class="ab-field">'+esc(tr('Place','Plats','Plek'))+'<select data-abplace><option value="">–</option>'+pl.map(x=>'<option value="'+esc(x.id)+'"'+(AB_CH.place===x.id?' selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label>':'<p class="ab-note">'+esc(tr('This garden has no places yet (Garden settings › Places).','Trädgården har inga platser än (Trädgårdsinställningar › Platser).','Deze tuin heeft nog geen plekken (Tuininstellingen › Plekken).'))+'</p>'):'')+
    (g&&AB_CH.from!=='describe'?'<p class="ab-note" style="margin-bottom:8px">'+esc(tr('Filled in from ','Ifyllt från ','Ingevuld vanuit ')+pjName(g.id)+(AB_CH.place?' › '+((pl.find(x=>x.id===AB_CH.place)||{}).name||''):'')+'. '+tr('Every value below stays editable.','Varje värde nedan går att ändra.','Elke waarde hieronder blijft aanpasbaar.'))+'</p>':'');
}
function abChooseSpot(){
  const g=abCur();if(!g||AB_CH.from==='describe')return {low:pickState.temp!==''?Number(pickState.temp):null,sun:pickState.light==='sun'?'full':pickState.light||'',moist5:pickState.moist?Number(pickState.moist):null,soil:[...(pickState.soil||[])][0]||'',szone:pickState.zone||''};
  const pl=AB_CH.from==='place'?(g.places||[]).find(x=>x.id===AB_CH.place):null;const s=abSpot(g,pl);
  // what the user changed in the form wins
  if(pickState.temp!=='')s.low=Number(pickState.temp);if(pickState.light)s.sun=pickState.light==='sun'?'full':pickState.light;if(pickState.moist)s.moist5=Number(pickState.moist);if(pickState.soil&&pickState.soil.size)s.soil=[...pickState.soil][0];
  return s;
}
const abPickRow0=pickRow;
pickRow=function(x,ev,tips,extra){
  if(!abNew())return abPickRow0(x,ev,tips,extra);
  const f=abFit(x,abChooseSpot(),x.isCv?x.cultivar||x.cv:'');
  return abPickRow0(x,ev,tips,(extra||'')+'<div class="ab-pills" style="margin-top:6px">'+abFitBadge(f)+' '+abEvBadges(x.sid,x.isCv?x.cultivar||x.cv:'')+'</div>');
};

/* ---------- clicks and changes ---------- */
function abClickGarden(act,a){
  if(act==='ab-gmenu'){AB_G.menu=!AB_G.menu;const m=$('#abGmenu');if(m)m.hidden=!AB_G.menu;return true}
  if(act==='ab-gopen'){AB_G.menu=false;pjSet(a.dataset.id);store.set('ab.lastgarden',a.dataset.id);abGarden();abNav();return true}
  if(act==='ab-gprim'){AB_G.menu=false;abSetPrimary(a.dataset.id);return true}
  if(act==='ab-gf'){AB_G.filter=a.dataset.k;if(AB_VIEW!=='garden')location.hash='garden';else abGarden();return true}
  if(act==='ab-gtab'){abGtab=a.dataset.k;abGset();return true}
  if(act==='ab-st-next'){const s=AB_ST;if(s.step===1){const n=String(($('#abStName')||{}).value||'').trim();if(!n){toast(tr('Give the garden a name.','Ge trädgården ett namn.','Geef de tuin een naam.'),'err');return true}s.name=n;s.step=2}
    else if(s.step===2){const g=String(($('#abStGeo')||{}).value||'').split(',').map(v=>parseFloat(v));if(g.length===2&&g.every(isFinite)){s.lat=g[0];s.lng=g[1]}s.step=3}abStart();return true}
  if(act==='ab-st-back'){AB_ST.step=Math.max(1,AB_ST.step-1);abStart();return true}
  if(act==='ab-st-skip'){AB_ST.lat='';AB_ST.lng='';AB_ST.step=3;abStart();return true}
  if(act==='ab-st-gps'){if(!navigator.geolocation){toast(tr('No location on this device.','Ingen position på den här enheten.','Geen locatie op dit apparaat.'),'err');return true}
    navigator.geolocation.getCurrentPosition(p=>{AB_ST.lat=Math.round(p.coords.latitude*1e5)/1e5;AB_ST.lng=Math.round(p.coords.longitude*1e5)/1e5;abStart()},()=>toast(tr('The location could not be found.','Positionen kunde inte hittas.','De locatie kon niet worden gevonden.'),'err'),{enableHighAccuracy:true,timeout:15000});return true}
  if(act==='ab-st-make'){abStartMake(true);return true}
  if(act==='ab-st-make0'){abStartMake(false);return true}
  if(act==='ab-st-look'){const g=pjById(AB_ST.id);if(g){pjSet(g.id);abGtab='site';location.hash='gset';setTimeout(()=>{if(typeof pjSiteLook==='function')pjSiteLook()},200)}return true}
  return false;
}
document.addEventListener('click',e=>{
  const th=e.target.closest('[data-abtheme]');if(th){abSetTheme(th.dataset.abtheme);abMore();return}
  const fr=e.target.closest('[data-abfrom]');if(fr){AB_CH.from=fr.dataset.abfrom;if(AB_CH.from!=='place')AB_CH.place='';abChooseApply();return}
});
document.addEventListener('change',e=>{
  const t=e.target;if(t.dataset&&t.dataset.act==='ab-old'){abSetLayout(t.checked?'old':'new');return}
  if(t.dataset&&t.dataset.abplace!==undefined){AB_CH.place=t.value;abChooseApply();return}
});
function abChooseApply(){
  const g=abCur();
  if(AB_CH.from==='describe'||!g){pickState.site=null;pickState.temp='';pickState.zone='';pickState.light='';pickState.moist=0;if(pickState.soil)pickState.soil.clear()}
  else{const pl=AB_CH.from==='place'?(g.places||[]).find(x=>x.id===AB_CH.place):null;pickFromSite(g,pl);if(pl){const m5=abMoist5(pl.micro);if(m5)pickState.moist=m5}}
  if(typeof pickSave==='function')pickSave();updatePick();abChooseHead();
}

// Old layout: Home › Display on this device › Use the new layout.
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act="ab-newui"]');if(b)abSetLayout('new')});
