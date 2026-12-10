// Artblad: the species list chips, the species page (Will it grow here?, ⋯ menu, quiet verification) and the plant
// record (status, one "Log…" button, ⋯ menu, limit test, how it does elsewhere) in the 2.15.0 layout.
// Part 21d; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';

/* ---------- species list: quick filters and a fit chip for the primary garden ---------- */
const AB_LF={k:'all'};
function abGardenSids(){const s=new Set();(state.plantings||[]).forEach(p=>{if(!isEnc(p)&&p.project&&p.status!=='removed')s.add(p.sid)});return s}
function abListHead(){
  const v=$('#v-overview');if(!v||!abNew())return;let el=$('#abList');
  if(!el){el=document.createElement('div');el.id='abList';const t=v.querySelector('.tools');t.parentNode.insertBefore(el,t.nextSibling)}
  const g=abPrimary(),fl=[['all',tr('All','Alla','Alle')],['mine',tr('In my garden','I min trädgård','In mijn tuin')]].concat(g?[['fits',tr('Fits my site','Passar min plats','Past bij mijn locatie')]]:[]).concat([['ws',tr('Trees and shrubs','Träd och buskar','Bomen en struiken')]]);
  el.innerHTML='<div class="ab-filters" role="group" aria-label="'+esc(tr('Filter','Filter','Filter'))+'">'+fl.map(x=>abFChip(x[1],AB_LF.k===x[0],' data-act="ab-lf" data-k="'+x[0]+'"')).join('')+
    abFChip(tr('More filters','Fler filter','Meer filters'),!!($('#fltBox')||{}).open,' data-act="ab-lf-more"')+'</div>'+
    (g?'<p class="ab-note" style="margin:0 0 8px">'+esc(tr('Fit is shown for ','Passformen visas för ','De passing geldt voor ')+pjName(g.id)+' ('+tr('the whole site','hela platsen','de hele locatie')+').')+'</p>':
      '<div class="ab-card ab-card-due" style="margin:0 0 12px"><p class="ab-due-title">'+esc(tr('Will it grow at your place?','Växer den hos dig?','Groeit hij bij jou?'))+'</p><p class="ab-note">'+esc(tr('Start a garden to see how each species fits your site, from real growers’ records.','Starta en trädgård för att se hur varje art passar din plats, utifrån riktiga odlares noteringar.','Begin een tuin om te zien hoe elke soort bij je locatie past, op basis van echte kwekers.'))+'</p><a class="ab-action" href="#gstart">'+esc(tr('Start a garden','Starta en trädgård','Begin een tuin'))+' ›</a></div>');
}
const abMatches0=matches;
matches=function(s){
  if(!abMatches0.apply(this,arguments))return false;if(!abNew()||AB_LF.k==='all')return true;
  if(AB_LF.k==='mine')return abGardenSids().has(s.sid);
  if(AB_LF.k==='ws')return ['tree','shrub'].indexOf(s.m.type)>=0;
  if(AB_LF.k==='fits'){const g=abPrimary();if(!g)return true;return abFit(s,abSpot(g,null)).overall==='fits'}
  return true;
};
const abSpRow0=spRow;
spRow=function(s){
  const h=abSpRow0.apply(this,arguments);if(!abNew())return h;const g=abPrimary();
  const f=g?abFit(s,abSpot(g,null)):null,e=abEv(s.sid,''),hasEv=e&&(e.gardens||e.sGardens||e.seen);if((!f||f.overall==='unknown')&&!hasEv)return h;
  const extra='<div class="ab-pills ab-spfit" style="margin:4px 0 0 4px">'+(f&&f.overall!=='unknown'?abFitBadge(f):'')+' '+(hasEv?abEvBadges(s.sid,''):'')+'</div>';
  return h.replace(/<\/div>$/,extra+'</div>');
};

/* ---------- species page: Will it grow here? on top ---------- */
function abWigHTML(p){
  const x=p,cv=x.isCv?(x.cultivar||x.cv||''):'',g=abCur(),e=abEv(x.sid,cv),n=e?e.gardens:0,lvl=n>=3?'proven':n>=1?'early':'none';
  const safety='<p class="ab-safety">'+esc(tr('Safety: check edibility and toxicity in more than one source before eating any plant. This sheet is not medical advice.','Säkerhet: kontrollera ätlighet och giftighet i mer än en källa innan du äter en växt. Bladet är inte medicinsk rådgivning.','Veiligheid: controleer eetbaarheid en giftigheid in meer dan één bron voordat je een plant eet. Dit blad is geen medisch advies.'))+'</p>';
  if(!g)return '<section class="ab-wig"><div class="ab-wig-head"><p class="ab-label">'+esc(tr('Will it grow here?','Växer den här?','Groeit hij hier?'))+'</p></div><p class="ab-wig-verdict">'+esc(tr('Add your location to compare','Lägg till din plats för att jämföra','Voeg je locatie toe om te vergelijken'))+'</p>'+
    '<div class="ab-pills">'+abEvBadges(x.sid,cv)+'</div><p class="ab-note" style="margin-top:6px;font-size:12.5px">'+esc(tr('Evidence is sums from private gardens; no garden, place or person is shown.','Belägg är summor från privata trädgårdar; ingen trädgård, plats eller person visas.','Bewijs is sommen uit privétuinen; geen tuin, plek of persoon wordt getoond.'))+'</p>'+abBtn(tr('Start a garden','Starta en trädgård','Begin een tuin'),{href:'#gstart',v:'primary'})+'</section>'+safety;
  const sp=abSpot(g,null),fit=abFit(x,sp,cv),o=fit.overall;
  const verdict=o==='fits'?(n>=3?tr('Very likely to grow here','Växer med stor sannolikhet här','Groeit hier zeer waarschijnlijk'):tr('Fits on paper','Passar på papperet','Past op papier')):o==='edge'?tr('Partly fits: a limit test','Passar delvis: ett gränstest','Past deels: een grenstest'):o==='no'?tr('Poor fit: a strong warning, not a ban','Passar dåligt: en stark varning, inget förbud','Past slecht: een sterke waarschuwing, geen verbod'):tr('Not enough data to judge','För lite data för att bedöma','Te weinig gegevens om te oordelen');
  const ref=fit.ref,rows=[
    [tr('Your site','Din plats','Jouw locatie'),sp.low!=null?fmtC(sp.low)+' '+(sp.lowSrc==='station'?tr('(station)','(station)','(station)'):sp.lowSrc==='own'?tr('(your own)','(egen)','(eigen)'):''):tr('unknown','okänt','onbekend')],
    [tr('The species','Arten','De soort'),abHardParts(x,cv,ref)||tr('no hardiness data','inga härdighetsuppgifter','geen gegevens')]];
  {const z=String(sp.szone||'').match(/[1-8]/);if(z)rows[0][1]+=' · '+tr('zone ','zon ','zone ')+z[0]}
  if(sp.gdd!=null)rows.push([tr('Summer heat here','Sommarvärme här','Zomerwarmte hier'),Math.round(sp.gdd)+' °C·d']);
  return '<section class="ab-wig'+(lvl==='early'?' ab-wig-early':'')+'"><div class="ab-wig-head"><p class="ab-label">'+esc(tr('Will it grow here?','Växer den här?','Groeit hij hier?'))+'</p><span class="ab-row-meta">'+esc(tr('at ','vid ','bij ')+pjName(g.id))+'</span></div>'+
    '<p class="ab-wig-verdict">'+esc(verdict)+'</p>'+rows.map(r=>'<div class="ab-wig-row"><span>'+esc(r[0])+'</span><span>'+esc(r[1])+'</span></div>').join('')+
    '<div style="margin:8px 0">'+abFitBadge(fit,true)+'</div><div class="ab-pills">'+abEvBadges(x.sid,cv)+'</div>'+
    (lvl==='early'?'<div class="ab-wig-warn">'+abIcon('warn',18,2)+'<span>'+esc(tr('Based on fewer than 3 growers. Treat it as a first sign, not proof.','Bygger på färre än 3 odlare. Se det som ett första tecken, inte ett bevis.','Gebaseerd op minder dan 3 kwekers. Zie het als een eerste teken, geen bewijs.'))+'</span></div>':'')+
    '<p class="ab-note" style="margin-top:6px;font-size:12.5px">'+esc(tr('Evidence is sums from private gardens; no garden, place or person is shown.','Belägg är summor från privata trädgårdar; ingen trädgård, plats eller person visas.','Bewijs is sommen uit privétuinen; geen tuin, plek of persoon wordt getoond.'))+'</p>'+
    (CANW&&projCanEdit(g.id)?'<div class="acts" style="margin-top:8px">'+abBtn(tr('Plant this in my garden','Plantera den i min trädgård','Plant dit in mijn tuin'),{v:'primary',act:'ab-plant-this'})+'</div>':'')+'</section>'+safety;
}
function abSheetExtras(){
  const v=$('#v-sheet');if(!v||!abNew())return;const s=selected&&bySid.get(selected);
  let w=$('#abWig');if(!w){w=document.createElement('div');w.id='abWig';const bar=v.querySelector('.bar');bar.parentNode.insertBefore(w,bar.nextSibling)}
  if(!s){w.innerHTML='';return}
  const p=cur();w.innerHTML=abWigHTML(p);
  // the ⋯ menu stands in for the row of buttons; verification moves to a quiet place at the bottom
  const acts=v.querySelector('.bar .acts');if(acts&&!acts.dataset.ab){acts.dataset.ab='1';acts.classList.add('old-only');
    const m=document.createElement('div');m.className='ab-switch ab-only';m.style.cssText='margin-left:auto;align-self:flex-end';m.innerHTML='<button type="button" class="ab-btn ab-btn-secondary" data-menu="1" data-act="ab-sp-menu" aria-label="'+esc(tr('More actions','Fler åtgärder','Meer acties'))+'">'+abIcon('dots',20)+'</button><div class="ab-menu right" id="abSpMenu" hidden></div>';acts.parentNode.appendChild(m)}
  const rb=$('#revBox');if(rb&&!rb.dataset.ab){rb.dataset.ab='1';v.appendChild(rb)}
}
function abSpMenu(){
  const m=$('#abSpMenu');if(!m)return;const it=(act,t,cls)=>'<button type="button" data-proxy="'+act+'"'+(cls?' class="'+cls+'"':'')+'>'+esc(t)+'</button>';
  m.innerHTML=it('print-one',tr('Print card','Skriv ut kortet','Kaart afdrukken'))+it('compare-add',tr('Compare','Jämför','Vergelijken'))+(CANW?it('add-info',tr('Add info','Lägg till info','Info toevoegen')):'')+(SB&&meUid()?it('flag-open',tr('Flag for review','Flagga för granskning','Melden voor controle')):'')+it('export-one',tr('Download','Ladda ner','Downloaden'))+
    (isAdmin()?'<div class="ab-sep"></div><p class="ab-label" style="padding:4px 12px">'+esc(tr('Review','Granskning','Beoordeling'))+'</p>'+it('edit-sheet',tr('Edit sheet','Redigera blad','Blad bewerken'))+it('rename',tr('Rename','Byt namn','Hernoemen'))+'<a href="#autofill">'+esc(tr('Ask Artie','Fråga Artie','Vraag Artie'))+'</a><button type="button" data-act="ab-sp-verify">'+esc(tr('Verify sections','Verifiera avsnitt','Secties verifiëren'))+'</button>'+it('sp-trash',tr('Move to trash','Flytta till papperskorgen','Naar prullenbak')):'');
}

/* ---------- plant record: status, one Log… button, ⋯ menu, limit test, how it does elsewhere ---------- */
function abPlantExtras(){
  const box=$('#phBody');if(!box||!abNew())return;const p=(state.plantings||[]).find(x=>x.id===openPl);if(!p)return;
  const acts=box.querySelector('.phacts');if(acts)acts.classList.add('old-only');
  let bar=$('#abPhBar');if(!bar){bar=document.createElement('div');bar.id='abPhBar';const h=box.querySelector('.ovhead');if(h)h.parentNode.insertBefore(bar,h.nextSibling);else box.prepend(bar)}
  const ed=canEdit(p.id),se=abSeason(),x=bySid.get(p.sid);
  const order=se==='w'?['winter','note','harvest','summer']:se==='s'?['summer','harvest','note','winter']:['note','harvest','winter','summer'];
  const L={winter:tr('Log a winter','Notera en vinter','Winter noteren'),summer:tr('Log a summer','Notera en sommar','Zomer noteren'),harvest:tr('Log a harvest','Notera en skörd','Oogst noteren'),note:tr('Note or photo','Anteckning eller foto','Notitie of foto')};
  const opts=PSTAT.map(o=>'<option value="'+o.k+'"'+((p.status||'alive')===o.k?' selected':'')+'>'+esc(trs(o.en,o.sv))+'</option>').join('');
  bar.innerHTML='<div class="ab-pills" style="margin:8px 0">'+abStatus(p.status)+(p.limitTest?abLimitChip()+(ed?'<button type="button" class="ab-btn ab-btn-quiet" data-act="ab-limit-off" data-id="'+esc(p.id)+'">'+esc(tr('Not a limit test','Inget gränstest','Geen grenstest'))+'</button>':''):'')+'</div>'+
    (ed?'<div class="acts" style="margin:0 0 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">'+
      '<div class="ab-switch"><button type="button" class="ab-btn ab-btn-primary" data-menu="1" data-act="ab-log-menu">'+abIcon('plus',20)+'<span>'+esc(tr('Log…','Notera…','Noteer…'))+'</span></button><div class="ab-menu" id="abLogMenu" hidden>'+
        order.map(k=>k==='winter'?'<button type="button" data-proxy-id="'+esc(p.id)+'" data-proxy="pl-winter">'+esc(L.winter)+'</button>':'<button type="button" data-proxy="ph-open" data-k="'+k+'">'+esc(L[k])+'</button>').join('')+'</div></div>'+
      '<label class="ab-field" style="margin:0;flex:0 1 220px"><span class="sr-only" style="position:absolute;left:-9999px">'+esc(tr('Status','Status','Status'))+'</span><select data-plstat="'+esc(p.id)+'" aria-label="'+esc(tr('Change status','Ändra status','Status wijzigen'))+'">'+opts+'</select></label>'+
      '<div class="ab-switch"><button type="button" class="ab-btn ab-btn-secondary" data-menu="1" data-act="ab-ph-menu" aria-label="'+esc(tr('More actions','Fler åtgärder','Meer acties'))+'">'+abIcon('dots',20)+'</button><div class="ab-menu right" id="abPhMenu" hidden>'+
        '<button type="button" data-proxy="pl-edit" data-proxy-id="'+esc(p.id)+'">'+esc(tr('Edit','Redigera','Bewerken'))+'</button><button type="button" data-proxy="ph-open" data-k="spot">'+esc(tr('Spot details','Platsdetaljer','Plekdetails'))+'</button>'+
        (p.project?'<button type="button" data-proxy="ph-plan" data-proxy-id="'+esc(p.id)+'">'+esc(p.pos?tr('Show on the plan','Visa på planen','Op het plan tonen'):tr('Put on the plan','Lägg på planen','Op het plan zetten'))+'</button>':'')+
        '<button type="button" data-proxy="pl-mapplace" data-proxy-id="'+esc(p.id)+'">'+esc(tr('Place on the map','Placera på kartan','Op de kaart plaatsen'))+'</button><button type="button" data-act="ab-pl-trash" data-id="'+esc(p.id)+'">'+esc(tr('Move to trash','Flytta till papperskorgen','Naar prullenbak'))+'</button></div></div></div>':'')+
    (x?abCard('<div class="ab-pills">'+abEvBadges(p.sid,p.cultivar||'')+'</div><p class="ab-note" style="font-size:12.5px">'+esc(tr('Sums from private gardens; no garden, place or person is shown.','Summor från privata trädgårdar; ingen trädgård, plats eller person visas.','Sommen uit privétuinen; geen tuin, plek of persoon wordt getoond.'))+'</p>',{label:tr('How it does elsewhere','Hur den klarar sig på andra håll','Hoe hij het elders doet')}):'');
  if(phState.open){const f=box.querySelector('.phform,.obsform');if(f&&!f.dataset.abs){f.dataset.abs='1';setTimeout(()=>f.scrollIntoView({block:'center'}),80)}}
}

/* ---------- clicks ---------- */
function abProxy(act,id,k){
  // click the original (hidden) control, so every old function keeps one implementation
  const sel='[data-act="'+act+'"]'+(id?'[data-id="'+id+'"]':'')+(k?'[data-k="'+k+'"]':'');const el=document.querySelector('#v-sheet .bar '+sel)||document.querySelector('#phBody '+sel)||document.querySelector(sel);
  if(el){el.click();return true}return false;
}
function abClickSpecies(act,a){
  if(act==='ab-lf'){AB_LF.k=a.dataset.k;abListHead();updateOverview();return true}
  if(act==='ab-lf-more'){const f=$('#fltBox');if(f){f.open=!f.open;abListHead();if(f.open)f.scrollIntoView({block:'nearest'})}return true}
  if(act==='ab-sp-menu'){abSpMenu();const m=$('#abSpMenu');m.hidden=!m.hidden;return true}
  if(act==='ab-sp-verify'){const r=$('#revBox');if(r)r.scrollIntoView({block:'center'});return true}
  if(act==='ab-plant-this'){const s=selected&&bySid.get(selected);const g=abCur();if(!s||!g)return true;pjSet(g.id);go('plantings');setTimeout(()=>{plFormOpen(null,s.sid,selCv||'','');const pj=$('#plProj');if(pj){pj.value=g.id;pj.dispatchEvent(new Event('change',{bubbles:true}))}},80);return true}
  if(act==='ab-log-menu'){const m=$('#abLogMenu');m.hidden=!m.hidden;return true}
  if(act==='ab-ph-menu'){const m=$('#abPhMenu');m.hidden=!m.hidden;return true}
  if(act==='ab-limit-off'){abLimitOff(a.dataset.id);return true}
  if(act==='ab-pl-trash'){const id=a.dataset.id;if(confirm(tr('Move this planting record to the trash?','Flytta planteringen till papperskorgen?','Deze aanplant naar de prullenbak?'))){Data.trash('plantings',id,true).then(()=>{toast(tr('Moved to the trash','Flyttad till papperskorgen','Naar de prullenbak verplaatst'));location.hash='garden'}).catch(e=>toast(errMsg(e),'err'))}return true}
  return false;
}
document.addEventListener('click',e=>{
  const p=e.target.closest('[data-proxy]');if(!p)return;e.preventDefault();$$('.ab-menu').forEach(m=>m.hidden=true);
  abProxy(p.dataset.proxy,p.dataset.proxyId||'',p.dataset.k||'');
});

/* ---------- keep the new pieces after the old screens re-render ---------- */
const abUPH0=updatePlHist;updatePlHist=function(){abUPH0.apply(this,arguments);if(abNew())abPlantExtras()};
const abUSh0=updateSheet;updateSheet=function(){abUSh0.apply(this,arguments);if(abNew())abSheetExtras()};
const abUPj0=updateProjects;updateProjects=function(){abUPj0.apply(this,arguments);if(abNew())abGset()};

// 2.16.6: what the winter check weighs, in its order: proven records (temperature, Swedish zone), the sheet's Swedish
// zone, then its USDA or RHS zone.
function abHardParts(x,cv,ref){
  const m=x.m||{},pz=abZoneEv(x.sid,cv),h=hardOf(m),mz=zoneMax(m.szone),P=[];
  if(ref&&ref.kind!=='zone')P.push(tr('survived ','klarat ','overleefde ')+fmtC(ref.t)+' · '+abGrowers(ref.gardens));
  if(pz)P.push(tr('survived in zone ','klarat zon ','overleefde in zone ')+pz.z+' · '+abGrowers(pz.gardens));
  if(mz)P.push(tr('Swedish zone ','växtzon ','Zweedse zone ')+mz);
  if(h&&!h.open)P.push(tr('hardy to ','härdig till ','winterhard tot ')+fmtC(h.t)+' ('+h.label+')');
  return P.join(' · ');
}
