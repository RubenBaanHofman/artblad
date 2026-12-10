// Artblad: evidence wording, the five-factor fit check, limit tests, snapshots at planting and the planting minimum (2.15.0).
// Part 21b; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';
/* Rules (decisions of 29 Nov 2026, HANDOFF-2.15.0 §4; design system FitBadge, EvidenceBadge):
   Evidence counts GARDENS (growers). From 3: "proven"; 1–2: shown with a warning ("early evidence"); failures like successes;
   always sums from private gardens. Fit compares a spot with a species on winter, summer, light, moisture and soil; the worst
   factor decides; nothing is hidden or blocked. The comparison runs here in the browser, so a typed or located spot never
   leaves the device. */

/* ---------- moisture in 5 steps, place kinds, pH ---------- */
const AB_M5={dry:2,normal:3,wet:4};
const abMoist5=m=>{if(!m)return null;const v=Number(m.moist5);if(v>=1&&v<=5)return v;return AB_M5[m.moist]||null};
const AB_M5LAB=[['1','Dry','Torr','Droog'],['2','Rather dry','Ganska torr','Vrij droog'],['3','Moist','Fuktig','Vochtig'],['4','Rather wet','Ganska blöt','Vrij nat'],['5','Wet','Blöt','Nat']];
const AB_KINDS=[['bed','Bed','Bädd','Bed'],['zone','Zone','Zon','Zone'],['row','Row or planting line','Rad eller planteringsrad','Rij of plantrij'],['block','Block','Block','Blok'],['other','Other','Annat','Anders']];
const abKind=k=>k==='area'?'zone':k==='guild'?'other':['bed','zone','row','block','greenhouse','other'].indexOf(k)>=0?k:(k?'other':'bed');
const AB_PH=[['acid','Acid','Sur','Zuur'],['neutral','Neutral','Neutral','Neutraal'],['alkaline','Alkaline','Basisk','Basisch']];
const abT3=a=>tr(a[1],a[2],a[3]);

/* ---------- evidence (v13 artblad_evidence_v2; without v13 the older planting counts) ---------- */
// One species (or cultivar): sums over its rows. For a cultivar its own rows from 3 gardens, else the whole species.
function abEv(sid,cv){
  const rows=EV2?(EV2.get(sid)||[]):null;
  if(rows){
    const own=cv?rows.filter(r=>cvKey(r.cultivar)===cvKey(cv)):[],useOwn=own.length&&own.reduce((a,r)=>a+(r.gardens||0),0)>=3,R=useOwn?own:rows;
    const sum=k=>R.reduce((a,r)=>a+(Number(r[k])||0),0),mn=k=>{const v=R.map(r=>r[k]).filter(v=>v!=null&&isFinite(Number(v))).map(Number);return v.length?Math.min.apply(null,v):null},mx=k=>{const v=R.map(r=>r[k]).filter(v=>v!=null&&isFinite(Number(v))).map(Number);return v.length?Math.max.apply(null,v):null};
    const base=R.find(r=>!r.cultivar)||null;
    return {gardens:sum('gardens'),surv:sum('survived_gardens'),died:sum('died_gardens'),tSurv:mn('t_coldest_survived'),tDied:mx('t_warmest_died'),
      t80:base&&base.t80!=null&&!useOwn?Number(base.t80):useOwn&&own[0].t80!=null?Number(own[0].t80):null,
      sGardens:sum('summer_gardens'),mat:sum('matured_gardens'),part:sum('partly_gardens'),fail:sum('failed_gardens'),gddMat:mn('gdd_matured_min'),gddFail:mx('gdd_failed_max'),
      seen:sum('seen_established'),level:useOwn?'cultivar':'species',v2:true};
  }
  if(EVID){const R=(EVID.get(sid)||[]).filter(r=>!cv||cvKey(r.cultivar)===cvKey(cv));const s=R.reduce((a,r)=>a+(r.survived||0),0),d=R.reduce((a,r)=>a+(r.died||0),0);
    const ts=R.map(r=>r.t_survived).filter(v=>v!=null).map(Number),td=R.map(r=>r.t_died).filter(v=>v!=null).map(Number);
    return {gardens:s+d,surv:s,died:d,tSurv:ts.length?Math.min.apply(null,ts):null,tDied:td.length?Math.max.apply(null,td):null,t80:null,sGardens:0,mat:0,part:0,fail:0,seen:0,level:'species',v2:false}}
  return null;
}
const abGrowers=n=>n+' '+(n===1?tr('grower','odlare','kweker'):tr('growers','odlare','kwekers'));
// Badges: outcome · value · count. 3+ gardens "proven" (sky); 1–2 "early" (amber, dashed, warning icon); failures alike.
function abEvBadges(sid,cv){
  const e=abEv(sid,cv);if(!e||(!e.gardens&&!e.sGardens&&!e.seen))return '<span class="ab-chip ab-ev ab-ev-none">'+esc(tr('No records yet','Inga noteringar än','Nog geen notities'))+'</span>';
  const lvl=e.gardens>=3?'proven':'early',chip=(t,l)=>'<span class="ab-chip ab-ev ab-ev-'+l+' ab-tone-'+(l==='early'?'amber':'sky')+'">'+(l==='early'?abIcon('warn',14,2):'')+esc(t)+'</span>',pre=lvl==='early'?tr('Early evidence · ','Tidiga tecken · ','Eerste aanwijzing · '):'';
  const out=[];
  if(e.surv&&e.tSurv!=null)out.push(chip(pre+tr('Survived ','Överlevde ','Overleefde ')+fmtC(e.tSurv)+' · '+abGrowers(e.surv),lvl));
  if(e.died&&e.tDied!=null)out.push(chip(pre+tr('Died at ','Dog vid ','Doodgegaan bij ')+fmtC(e.tDied)+' · '+abGrowers(e.died),lvl));
  const sl=e.sGardens>=3?'proven':'early';
  if(e.mat)out.push(chip((sl==='early'?tr('Early evidence · ','Tidiga tecken · ','Eerste aanwijzing · '):'')+tr('Ripened','Mognade','Rijpte')+(e.gddMat!=null?' '+tr('from ','från ','vanaf ')+Math.round(e.gddMat)+' °C·d':'')+' · '+abGrowers(e.mat),sl));
  if(e.fail)out.push(chip((sl==='early'?tr('Early evidence · ','Tidiga tecken · ','Eerste aanwijzing · '):'')+tr('Did not ripen','Mognade inte','Rijpte niet')+(e.gddFail!=null?' '+tr('up to ','upp till ','tot ')+Math.round(e.gddFail)+' °C·d':'')+' · '+abGrowers(e.fail),sl));
  if(e.seen)out.push(abChip(tr('Seen established · ','Sedd etablerad · ','Gezien, gevestigd · ')+e.seen,'sky'));
  return out.join(' ')||'<span class="ab-chip ab-ev ab-ev-none">'+esc(tr('No records yet','Inga noteringar än','Nog geen notities'))+'</span>';
}
// The winter reference: t80 (10+ gardens) → coldest survived → the sheet's zone (USDA/RHS in °C).
function abRef(x,cv){
  const e=abEv(x.sid,cv);
  if(e&&e.t80!=null&&e.gardens>=10)return {t:e.t80,kind:'t80',gardens:e.gardens};
  if(e&&e.tSurv!=null)return {t:e.tSurv,kind:'survived',gardens:e.surv};
  const h=hardOf(x.m||{});if(h&&!h.open)return {t:h.t,kind:'zone',label:h.label,gardens:0};
  return null;
}

// 2.16.6: the highest Swedish zone a species (or the cultivar, when it has its own record) survived in (v23).
function abZoneEv(sid,cv){
  const R=EVZ?(EVZ.get(sid)||[]):[];if(!R.length)return null;
  const own=cv?R.filter(r=>cvKey(r.cultivar)===cvKey(cv)):[],use=own.length?own:R;
  const z=Math.max.apply(null,use.map(r=>Number(r.z_survived)||0));if(!z)return null;
  return {z,gardens:use.filter(r=>Number(r.z_survived)===z).reduce((a,r)=>a+(Number(r.gardens)||0),0)};
}

/* ---------- the spot: a garden, one place, or a described spot ---------- */
/* 2.16.0 (Ruben 6 Dec): the garden has its own values typed by hand (p.man: sun, moist5, soil, ph, low) next to the
   values looked up online (p.site); a place may have its own lowest winter temperature (pl.tmin, e.g. a sheltered
   corner or a greenhouse). Order for the winter low: the place's own > the garden's own > own measured lows > online.
   Light, moisture, soil and pH: the place's value > the garden's own > online soil class. */
const abNum=x=>x!=null&&x!==''&&isFinite(Number(x))?Number(x):null;
function abSpot(p,place){
  if(!p)return {};const v=p.site||{},man=p.man||{},mx=typeof ownMix==='function'?ownMix(p):null,pl=place||null,m=(pl&&pl.micro)||{};
  const soil=pl&&pl.soil?(Array.isArray(pl.soil)?pl.soil[0]:pl.soil):(man.soil||(Array.isArray(v.soilCls)?v.soilCls[0]:v.soilCls)||'');
  const pt=pl?abNum(pl.tmin):null,gt=abNum(man.low);
  const low=pt!=null?pt:gt!=null?gt:mx?Number(mx.t):v.winterLow!=null?Number(v.winterLow):null;
  const lowSrc=pt!=null?'place':gt!=null?'manual':mx?'own':v.winterSrc?v.winterSrc.kind:'';
  return {low,lowSrc,gdd:v.gdd!=null?Number(v.gdd):null,
    sun:m.sun||man.sun||'',moist5:abMoist5(m)||abNum(man.moist5)||0,soil:soil||'',ph:(pl&&pl.ph)||man.ph||'',szone:p.szone||'',pid:p.id,place:pl?pl.id:'',kind:pl?abKind(pl.kind):''};
}

/* ---------- summer neighbours (v13): gardens with a similar heat sum, fetched once per heat sum ---------- */
const AB_NB=new Map();
function abNeighbours(gdd){
  if(!gdd||!SB)return null;const k=Math.round(gdd);if(AB_NB.has(k))return AB_NB.get(k);AB_NB.set(k,null);
  SB.rpc('artblad_summer_neighbours',{p_gdd:k}).then(r=>{if(r.error)return;const m=new Map();(r.data||[]).forEach(x=>m.set(x.sid,x));AB_NB.set(k,m);if(typeof abRefresh==='function')abRefresh()}).catch(()=>{});
  return null;
}

/* ---------- fit: five factors, the worst one decides ---------- */
const AB_LIGHT=['sun','part','shade'],abSunK=s=>s==='full'?'sun':s;
function abFit(x,spot,cv){
  const m=(x&&x.m)||{},T=m.tol||[],f={},why={};spot=spot||{};let fby='';
  // Winter (2.16.6, Ruben 10 Dec): proven records first (the coldest low survived, and the highest Swedish zone
  // survived in), then the sheet's Swedish zone, then its USDA or RHS zone. A proven record is no guarantee of the
  // limit (the plant may never have been tested colder), so when it does not reach the site but the sheet's Swedish
  // zone covers the site's zone, the winter still fits, with a note.
  const ref=abRef(x,cv),hz=hardOf(m),zs=Number(String(spot.szone||'').match(/[1-8]/)||0),mz=zoneMax(m.szone),pz=abZoneEv(x.sid,cv);
  const lv=d=>d>=0?'ok':d>=-1?'edge':'no',tv=d=>d>=0?'ok':d>=-3?'edge':'no',best=(a,b)=>!a?b:!b?a:['ok','edge','no'].indexOf(a)<=['ok','edge','no'].indexOf(b)?a:b;
  const pt=spot.low!=null&&ref&&ref.kind!=='zone'?tv(spot.low-ref.t):null,pzv=zs&&pz?lv(pz.z-zs):null,proven=best(pt,pzv);
  const se=zs&&mz?lv(mz-zs):null,us=spot.low!=null&&hz&&!hz.open?tv(spot.low-hz.t):null;
  const seTxt=()=>tr('Swedish zone ','Växtzon ','Zweedse zone ')+mz+' / '+zs;
  const tOk=tr('as cold as growers’ plants survived','lika kallt som odlares plantor klarat','zo koud als kwekers’ planten overleefden'),
    tNo=()=>tr('colder than any survivor','kallare än någon överlevare','kouder dan elke overlever')+' ('+fmtC(spot.low)+' / '+fmtC(ref.t)+')',
    zOk=()=>tr('survived in gardens in zone ','överlevt i trädgårdar i zon ','overleefd in tuinen in zone ')+pz.z,
    zNo=()=>tr('survived only up to zone ','överlevt bara upp till zon ','alleen overleefd tot zone ')+pz.z+' / '+zs;
  const pTxt=()=>pt==='ok'?tOk:pzv==='ok'?zOk():pt?tNo():zNo();
  if(proven==='ok'){f.cold='ok';fby='proven';why.cold=pTxt()}
  else if(proven&&se==='ok'){f.cold='ok';fby='se';why.cold=seTxt()+' · '+tr('colder than any recorded survivor, a record is no proof of the limit','kallare än någon noterad överlevare, en notering visar inte gränsen','kouder dan elke genoteerde overlever, een notitie bewijst de grens niet')}
  else if(proven){f.cold=proven;fby='proven';why.cold=pTxt()+(proven==='edge'?', '+tr('a test planting','en testplantering','een testaanplant'):'')}
  else if(se){f.cold=se;fby='se';why.cold=seTxt()+(se==='edge'?', '+tr('a test planting','en testplantering','een testaanplant'):'')}
  else if(us){f.cold=us;fby='zone';why.cold=(us==='ok'?tr('within its hardiness zone','inom härdighetszonen','binnen de winterhardheidszone'):tr('colder than its zone','kallare än zonen','kouder dan de zone')+' ('+fmtC(spot.low)+' / '+fmtC(hz.t)+')')+(us==='edge'?', '+tr('a test planting','en testplantering','een testaanplant'):'')}
  if(!f.cold){f.cold='unknown';why.cold=spot.low==null?tr('the winter low of the site is unknown','platsens vinterlägsta är okänd','het winterminimum van de plek is onbekend'):tr('no hardiness data','inga härdighetsuppgifter','geen winterhardheidsgegevens')}
  // Summer: only from growers' summer records at sites with a similar heat sum (±10 %), from 3 gardens
  const nb=spot.gdd?abNeighbours(spot.gdd):null,r=nb&&nb.get(x.sid);
  if(r&&r.gardens>=3){if(r.ripe_gardens>0){f.heat='ok';why.heat=tr('ripens at ','mognar på ','rijpt op ')+abGrowers(r.ripe_gardens)+' '+tr('with similar summers','med liknande somrar','met vergelijkbare zomers')}
    else{f.heat='edge';why.heat=abGrowers(r.gardens)+' '+tr('with similar summers report no ripening','med liknande somrar rapporterar ingen mognad','met vergelijkbare zomers melden geen rijping')}}
  else{f.heat='unknown';why.heat=spot.gdd?tr('not enough summer records at similar sites','för få sommarnoteringar på liknande platser','te weinig zomernotities op vergelijkbare plekken'):tr('the heat sum of the site is unknown','platsens värmesumma är okänd','de warmtesom van de plek is onbekend')}
  // 2.16.0: a sheet that says "needs a long hot summer" warns unless growers with similar summers report ripening
  // or the spot is a greenhouse. Never "poor": the summer factor only warns.
  const hs=m.hotsum||[];
  if(hs.length&&f.heat!=='ok'){if(spot.kind==='greenhouse'){if(f.heat==='unknown'){f.heat='ok';why.heat=tr('needs a long hot summer; a greenhouse gives it','behöver en lång varm sommar; ett växthus ger det','heeft een lange warme zomer nodig; een kas geeft die')}}
    else{f.heat='edge';why.heat=(hs.indexOf('ripen')>=0?tr('needs a long hot summer to ripen fruit or seed','behöver en lång varm sommar för att mogna frukt eller frö','heeft een lange warme zomer nodig om vrucht of zaad te laten rijpen'):tr('needs a long hot summer to mature','behöver en lång varm sommar för att mogna','heeft een lange warme zomer nodig om volgroeid te raken'))+(f.heat==='edge'&&r&&r.gardens>=3?'; '+why.heat:'')}}
  // Light
  const L=(m.light||[]).map(k=>AB_LIGHT.indexOf(k)).filter(i=>i>=0),s=AB_LIGHT.indexOf(abSunK(spot.sun));
  if(L.length&&s>=0){const d=Math.min.apply(null,L.map(i=>Math.abs(i-s))),shadier=s>Math.max.apply(null,L),tol=shadier&&T.indexOf('shade')>=0;
    f.light=d===0?'ok':d===1||tol?'edge':'no';why.light=d===0?tr('in its light range','inom dess ljusbehov','binnen zijn lichtbehoefte'):tol?tr('shadier than it likes, but it tolerates shade','skuggigare än den vill, men den tål skugga','schaduwrijker dan hij wil, maar hij verdraagt schaduw'):(shadier?tr('shadier than it likes','skuggigare än den vill','schaduwrijker dan hij wil'):tr('sunnier than it likes','soligare än den vill','zonniger dan hij wil'))}
  else{f.light='unknown';why.light=s<0?tr('the light of the spot is unknown','platsens ljus är okänt','het licht van de plek is onbekend'):tr('no light data on the sheet','inga ljusuppgifter','geen lichtgegevens')}
  // Moisture: the sheet's 1–5 value ±1 is its range
  const v=Number(m.moist),sp=spot.moist5;
  if(v&&sp){const d=sp-v,a=Math.abs(d),tol=(d<0&&T.indexOf('drought')>=0)||(d>0&&T.indexOf('wet')>=0);
    f.moist=a<=1?'ok':a===2||tol?'edge':'no';why.moist=a<=1?tr('moisture suits it','fukten passar','het vocht past'):(d<0?tr('drier than it likes','torrare än den vill','droger dan hij wil'):tr('wetter than it likes','blötare än den vill','natter dan hij wil'))+(a>1&&tol?' ('+tr('it tolerates that','den tål det','hij verdraagt dat')+')':'')}
  else{f.moist='unknown';why.moist=!sp?tr('the moisture of the spot is unknown','platsens fukt är okänd','het vocht van de plek is onbekend'):tr('no moisture data on the sheet','inga fuktuppgifter','geen vochtgegevens')}
  // Soil: texture and pH; only ever warns
  const S=m.soil||[],P=m.ph||[],ph=spot.ph==='alkaline'?'alk':spot.ph,ts=spot.soil&&S.length?S.indexOf(spot.soil)>=0:null,tp=ph&&P.length?P.indexOf(ph)>=0:null;
  if(ts===null&&tp===null){f.soil='unknown';why.soil=tr('soil of the spot or the sheet unknown','jorden på platsen eller i bladet okänd','grond van de plek of het blad onbekend')}
  else{f.soil=ts===false||tp===false?'edge':'ok';why.soil=f.soil==='ok'?tr('soil suits it','jorden passar','de grond past'):(ts===false?tr('soil type outside its range','jordarten utanför dess spann','grondsoort buiten zijn bereik'):tr('pH outside its range','pH utanför dess spann','pH buiten zijn bereik'))+' · '+tr('soil can be improved','jord kan förbättras','grond kan verbeterd worden')}
  const vals=['cold','heat','light','moist','soil'].map(k=>f[k]),overall=vals.indexOf('no')>=0?'no':vals.indexOf('edge')>=0?'edge':vals.indexOf('ok')<0?'unknown':'fits';
  const order=['no','edge'],worst=['cold','heat','light','moist','soil'].find(k=>f[k]===(overall==='no'?'no':'edge'));
  return {f,why,overall,ref,worst,known:vals.filter(x=>x!=='unknown').length,coldBy:fby};
}
const AB_FITLAB={fits:['forest','Fits','Passar','Past'],edge:['amber','Partly fits','Passar delvis','Past deels'],no:['lingon','Poor fit','Passar dåligt','Past slecht'],unknown:['neutral','Not enough data','För lite data','Te weinig gegevens']};
const AB_FAC=[['cold','Winter','Vinter','Winter','snow'],['heat','Summer','Sommar','Zomer','thermo'],['light','Light','Ljus','Licht','light:sun'],['moist','Moisture','Fukt','Vocht','moist:3'],['soil','Soil','Jord','Grond','layer:ground']];
// Compact: one chip with the worst factor's reason. Detail: the chip, one mini chip per factor and the reasons.
function abFitBadge(fit,detail){
  if(!fit)return '';const l=AB_FITLAB[fit.overall],txt=tr(l[1],l[2],l[3])+(fit.worst&&!detail?' · '+fit.why[fit.worst]:'');
  const chip=abChip(txt,l[0],{cls:'ab-fitc'});if(!detail)return chip;
  const mk={ok:'✓',edge:'~',no:'✕',unknown:'?'},ml={ok:tr('fits','passar','past'),edge:tr('borderline','gränsfall','grensgeval'),no:tr('does not fit','passar inte','past niet'),unknown:tr('unknown','okänt','onbekend')};
  return '<span class="ab-fit">'+chip+'<span class="ab-fit-row">'+AB_FAC.map(a=>{const st=fit.f[a[0]]||'unknown';return '<span class="ab-fit-f ab-fit-'+st+'" title="'+esc(tr(a[1],a[2],a[3])+': '+ml[st])+'">'+abIcon(a[4],16)+'<span>'+esc(tr(a[1],a[2],a[3]))+'</span><span class="ab-fit-mark" aria-label="'+esc(ml[st])+'">'+mk[st]+'</span></span>'}).join('')+'</span>'+
    '<ul class="ab-fit-why">'+AB_FAC.map(a=>'<li><b>'+esc(tr(a[1],a[2],a[3]))+':</b> '+esc(fit.why[a[0]]||'')+'</li>').join('')+'</ul>'+
    (fit.known<5?'<span class="ab-fit-note">'+esc(tr('Based on ','Baserat på ','Gebaseerd op ')+fit.known+' '+tr('of 5 factors','av 5 faktorer','van 5 factoren'))+'</span>':'')+
    (fit.ref&&fit.ref.kind==='t80'?'<span class="ab-fit-note">'+esc(tr('Stricter rule: the coldest low with 80 % survival, from ','Strängare regel: den kallaste lägsta med 80 % överlevnad, från ','Strengere regel: het koudste minimum met 80 % overleving, van ')+abGrowers(fit.ref.gardens))+'</span>':'')+'</span>';
}

/* ---------- snapshots at planting, limit tests and the planting minimum (on every save of a planting record) ---------- */
function abPlaceOf(p,doc){return doc.placeId&&p?(p.places||[]).find(x=>x.id===doc.placeId)||null:null}
function abSupportNear(doc){
  // a plant placed on a plan within 1.5 m of a support shape (trellis, wires, fence) counts as "against a support"
  try{if(!doc.plan||!doc.plan.id)return false;const q=(state.plans||[]).find(x=>x.id===doc.plan.id);if(!q)return false;const s=(q.shapes||[]).find(y=>y.id===doc.plan.shape);if(!s)return false;
    const c=mpPts(s)[0];if(!c)return false;const o=MP.o;MP.o=MP.o||{lat:c[1],lng:c[0]};const P=mpXY(c);
    const r=(q.shapes||[]).filter(y=>y.kind==='support').some(y=>mpPtLine(P,mpPts(y).map(mpXY))<=1.5);MP.o=o;return r}catch(e){return false}
}
function abSnapshot(doc){
  const p=doc.project?pjById(doc.project):null,pl=abPlaceOf(p,doc),sp=abSpot(p,pl),x=bySid.get(doc.sid);
  const micro=Object.assign({},(pl&&pl.micro)||{},doc.micro||{});const m5=abMoist5(micro);if(m5)micro.moist5=m5;
  if(doc.micro&&abMoist5(doc.micro))sp.moist5=abMoist5(doc.micro);if(doc.micro&&doc.micro.sun)sp.sun=doc.micro.sun;
  const fit=x?abFit(x,sp,doc.cultivar):null;
  const ap={date:doc.date||today(),siteLow:sp.low,lowSrc:sp.lowSrc||'',gdd:sp.gdd,micro,soil:sp.soil||'',ph:sp.ph||'',support:abSupportNear(doc)||micro.shel==='wall'&&false,fit:fit?fit.f:null,ref:fit&&fit.ref?fit.ref.t:null};
  Object.keys(ap).forEach(k=>{if(ap[k]==null||ap[k]==='')delete ap[k]});
  return {ap,fit,sp};
}
// The planting minimum: species only when the garden has a site point; otherwise species + place, or species + zone + soil.
function abMinimumOk(doc){
  if(isEnc(doc)||!doc.project)return true;const p=pjById(doc.project);if(!p)return true;
  if(hasPt(p)||doc.placeId||(doc.lat!=null&&doc.lat!==''&&isFinite(doc.lat)))return true;
  return !!(p.szone&&((p.site&&p.site.soilCls)||(doc.micro&&doc.micro.soil)));
}
const abSaveRow1=Data.saveRow;
Data.saveRow=async function(table,id,doc){
  if(table==='plantings'&&doc&&!isEnc(doc)){
    if(!id&&abNew()&&!abMinimumOk(doc))throw new Error(tr('Choose a place in the garden, or give the garden a site point (or its zone and soil) first.','Välj en plats i trädgården, eller ge trädgården en platspunkt (eller zon och jord) först.','Kies een plek in de tuin, of geef de tuin eerst een locatie (of zone en grond).'));
    if(!doc.atPlanting&&doc.status!=='planned'&&doc.sid){const s=abSnapshot(doc);doc=Object.assign({},doc,{atPlanting:s.ap});
      if(s.fit&&(s.fit.overall==='edge'||s.fit.overall==='no')&&!doc.limitOff)doc.limitTest={factors:['cold','heat','light','moist','soil'].filter(k=>s.fit.f[k]==='edge'||s.fit.f[k]==='no'),ref:s.fit.ref?s.fit.ref.t:null,siteLow:s.sp.low,at:today()}}
  }
  return abSaveRow1.call(Data,table,id,doc);
};
async function abLimitOff(id){
  const p=(state.plantings||[]).find(x=>x.id===id);if(!p)return;
  await plPatch(id,d=>{delete d.limitTest;d.limitOff=true},tr('Limit test mark removed','Gränstestmärket borttaget','Grenstestmarkering verwijderd'));
}
