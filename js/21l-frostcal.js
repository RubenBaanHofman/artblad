// Artblad: sowing and planting dates from the last spring frost (2.18.0, Ruben 25 Dec).
// Part 21l; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';
/* Species (field frostCal, part 01): {in:[a,b], out:[a,b], dir:[a,b], minNight} in weeks.
     in  = weeks of indoor growing before planting out (sow-indoors dates = plant-out window minus these weeks;
           without a plant-out step, before the last frost itself);
     out = plant-out window in weeks after the last frost (negative = before), dir = the same for sowing outdoors;
     minNight = lowest night temperature for planting out, °C (shown only).
   Garden: the last spring frost is the garden's own date (p.man.lastFrost, MM-DD) or else the online lookup
   (p.site.lastFrost: mean of ERA5-Land years, about a 50 % date). p.frostRisk (50 | 25 | 10) moves it later by
   z × the year-to-year spread (p.site.lastFrostSd) for a 25 % or 10 % chance of a later frost; this assumes roughly
   normally spread dates and is approximate with 10 years. Without a spread (lookup older than 2.18.0) the risk
   choice has no effect and the garden settings say so.
   Seasons: the dates are for this year until July and for next year from August. */
const FC_RISK=[50,25,10],FC_Z={50:0,25:0.674,10:1.282},FC_SOON=14;
// 2.18.0 (Ruben 25 Dec): a step given as one date (e.g. "plant out after the last frost" = out [0, 0]) stays on the
// to-do list for 3 weeks after that date; the stored value stays as the source said it.
const FC_MARGIN=21;
const fcShowEnd=r=>r[0]===r[1]?isoAdd(r[1],FC_MARGIN):r[1];
const FC_STEPS=['in','out','dir'];
// A frostCal value in its one shape (sorted pairs, numbers), or null. A single number counts as [n, n].
function fcNorm(v){
  if(!v||typeof v!=='object'||Array.isArray(v))return null;
  const num=x=>x==null||x===''?NaN:Number(String(x).replace(',','.'));
  const pr=x=>{if(x==null||x==='')return null;if(!Array.isArray(x))x=[x,x];let a=num(x[0]),b=num(x[1]);
    if(!isFinite(a)&&isFinite(b))a=b;if(!isFinite(b))b=a;if(!isFinite(a))return null;if(a>b)[a,b]=[b,a];return [a,b]};
  const o={};FC_STEPS.forEach(k=>{const r=pr(v[k]);if(r)o[k]=r});
  const t=num(v.minNight);if(isFinite(t))o.minNight=t;
  return Object.keys(o).length?o:null;
}
// A problem with a frostCal value as a sentence, or ''.
function fcCheck(v){
  const n=fcNorm(v);if(!n)return '';
  if(n.in&&n.in[0]<0)return tr('Weeks indoors cannot be negative.','Veckor inomhus kan inte vara negativa.','Weken binnen kunnen niet negatief zijn.');
  if(n.in&&n.in[1]>40)return tr('More than 40 weeks indoors: check the number.','Mer än 40 veckor inomhus: kontrollera talet.','Meer dan 40 weken binnen: controleer het getal.');
  for(const k of ['out','dir'])if(n[k]&&(n[k][0]<-52||n[k][1]>52))return tr('Weeks from the last frost must be between −52 and 52.','Veckor från sista frosten måste vara mellan −52 och 52.','Weken vanaf de laatste vorst moeten tussen −52 en 52 liggen.');
  if(n.minNight!=null&&(n.minNight<-20||n.minNight>30))return tr('Night temperature must be between −20 and 30 °C.','Nattemperaturen måste vara mellan −20 och 30 °C.','Nachttemperatuur moet tussen −20 en 30 °C liggen.');
  return '';
}
const isoAdd=(iso,n)=>new Date(Date.UTC(+iso.slice(0,4),+iso.slice(5,7)-1,+iso.slice(8,10)+n)).toISOString().slice(0,10);
const isoDiff=(a,b)=>Math.round((Date.UTC(+b.slice(0,4),+b.slice(5,7)-1,+b.slice(8,10))-Date.UTC(+a.slice(0,4),+a.slice(5,7)-1,+a.slice(8,10)))/864e5);
const fcSeason=t=>{t=t||today();return +t.slice(0,4)+(+t.slice(5,7)>=8?1:0)};
const fcD=iso=>iso?mdTxt(iso.slice(5)):'';
const fcMD=v=>/^\d\d-\d\d$/.test(String(v||''))?String(v):'';
// The garden's last spring frost for the coming season (see the top of this part), or null.
function gFrost(g,t){
  if(!g)return null;const man=g.man||{},site=g.site||{},own=fcMD(man.lastFrost),base=own||fcMD(site.lastFrost);if(!base)return null;
  const risk=FC_RISK.indexOf(Number(g.frostRisk))>=0?Number(g.frostRisk):50,sd=Number(site.lastFrostSd),hasSd=isFinite(sd)&&sd>0;
  const Y=fcSeason(t),shift=risk!==50&&hasSd?Math.round(FC_Z[risk]*sd):0;
  return {date:isoAdd(Y+'-'+base,shift),base,own:!!own,risk,shift,sd:hasSd?sd:null,noSd:risk!==50&&!hasSd,Y,years:site.years||''};
}
// The date windows of one species for one frost date: {in, out, dir, buy} as [from, to] ISO dates.
function fcWin(fc,F){
  const w=n=>isoAdd(F,Math.round(n*7)),o={};
  if(fc.out)o.out=[w(fc.out[0]),w(fc.out[1])];
  if(fc.in){const r=o.out||[F,F];o.in=[isoAdd(r[0],-Math.round(fc.in[1]*7)),isoAdd(r[1],-Math.round(fc.in[0]*7))];
    const b=[isoAdd(o.in[1],1),fcShowEnd(r)];if(b[0]<=b[1])o.buy=b}
  if(fc.dir)o.dir=[w(fc.dir[0]),w(fc.dir[1])];
  return o;
}
const fcOf=x=>x?fcNorm((x.m||{}).frostCal):null;
const fcObj=(sid,cv)=>{const s=bySid.get(sid);if(!s)return null;const ck=cv?cvKey(cvNorm(cv)):'';const c=ck&&(s.cvs||[]).find(x=>x.ck===ck);return c||s};
/* ---------- words ---------- */
const fcWk=n=>{const a=Math.abs(n),u=a===1?tr('week','vecka','week'):tr('weeks','veckor','weken');return numTxt(a)+' '+u};
// "2 weeks before the last frost" / "at the last frost" / "from 2 weeks before to 4 weeks after the last frost"
function fcRel(r){
  const tail=tr(' the last frost',' sista frosten',' de laatste vorst'),bef=tr('before','före','voor'),aft=tr('after','efter','na');
  if(r[0]===r[1])return r[0]===0?tr('at','vid','bij')+tail:fcWk(r[0])+' '+(r[0]<0?bef:aft)+tail;
  if(r[0]>=0)return numTxt(r[0])+'–'+fcWk(r[1])+' '+aft+tail;
  if(r[1]<=0)return numTxt(-r[1])+'–'+fcWk(r[0])+' '+bef+tail;
  return tr('from ','från ','van ')+fcWk(r[0])+' '+bef+tr(' to ',' till ',' tot ')+fcWk(r[1])+' '+aft+tail;
}
const FC_LAB={in:['Sow indoors','Förodla inomhus','Binnen voorzaaien'],out:['Plant out','Plantera ut','Uitplanten'],dir:['Sow outdoors','Så direkt ute','Buiten zaaien'],buy:['Buy young plants','Köp småplantor','Jonge planten kopen']};
const fcLab=k=>tr(FC_LAB[k][0],FC_LAB[k][1],FC_LAB[k][2]);
function fcLines(fc){
  if(!fc)return [];const L=[];
  if(fc.in)L.push(fcLab('in')+' '+(fc.in[0]===fc.in[1]?fcWk(fc.in[0]):numTxt(fc.in[0])+'–'+fcWk(fc.in[1]))+' '+(fc.out?tr('before planting out','före utplantering','voor het uitplanten'):tr('before the last frost','före sista frosten','voor de laatste vorst')));
  if(fc.out)L.push(fcLab('out')+' '+fcRel(fc.out));
  if(fc.dir)L.push(fcLab('dir')+' '+fcRel(fc.dir));
  if(fc.minNight!=null){const t=numTxt(fc.minNight)+' °C';L.push(tr('Plant out when nights stay above '+t,'Plantera ut när nätterna håller sig över '+t,'Uitplanten als de nachten boven '+t+' blijven'))}
  return L;
}
const fcText=v=>fcLines(fcNorm(v)).join('; ');
// One line about the frost date a garden uses.
function gFrostTxt(F){
  if(!F)return '';
  const src=F.own?tr('your own date','ert eget datum','jullie eigen datum'):tr('online (ERA5-Land','online (ERA5-Land','online (ERA5-Land')+(F.years?', '+F.years:'')+')';
  const risk=F.risk===50?tr('usual date (50 %)','vanligt datum (50 %)','gebruikelijke datum (50 %)'):tr(F.risk+' % chance of a later frost',F.risk+' % risk för senare frost',F.risk+' % kans op latere vorst');
  return tr('Last spring frost ','Sista vårfrost ','Laatste voorjaarsvorst ')+F.Y+' ≈ '+fcD(F.date)+' · '+risk+' · '+src+(F.noSd?' · '+tr('look up site values again to use 25 % or 10 %','hämta platsvärden igen för att använda 25 % eller 10 %','zoek locatiewaarden opnieuw op om 25 % of 10 % te gebruiken'):'');
}
/* ---------- the garden: what is still to sow or plant ---------- */
// [{sid, cv}] still to be planted in a garden: planned records and plan shapes not linked to a planting record.
function abDueList(g){
  const out=new Map(),add=(sid,cv)=>{if(!sid)return;const n=cv?cvNorm(cv):'',k=sid+'|'+(n?cvKey(n):'');if(!out.has(k))out.set(k,{sid,cv:n})};
  pjPlantings(g.id).forEach(p=>{if(!isEnc(p)&&p.status==='planned')add(p.sid,p.cultivar)});
  (typeof mpPlans==='function'?mpPlans(g.id):[]).filter(x=>x.status!=='archived').forEach(pl=>(pl.shapes||[]).forEach(sh=>{if(sh&&sh.sid&&!sh.plantingId)add(sh.sid,sh.cultivar)}));
  return [...out.values()];
}
// Dated to-dos for today: steps open now, or opening within FC_SOON days (not "buy", which shows only in its period).
function abSowItems(g,t){
  t=t||today();const F=gFrost(g,t);if(!F)return [];const out=[];
  abDueList(g).forEach(d=>{const x=fcObj(d.sid,d.cv),fc=fcOf(x);if(!fc)return;const w=fcWin(fc,F.date),name=dispName(x);
    ['in','out','dir','buy'].forEach(k=>{const r=w[k];if(!r)return;const dd=isoDiff(t,r[0]);
      const end=k==='buy'?r[1]:fcShowEnd(r),st=t>=r[0]&&t<=end?'now':k!=='buy'&&dd>0&&dd<=FC_SOON?'soon':'';
      if(st)out.push({sid:d.sid,cv:d.cv,x,name,k,from:r[0],to:r[1],st})})});
  const rk={in:0,dir:1,out:2,buy:3};
  return out.sort((a,b)=>(a.st===b.st?0:a.st==='now'?-1:1)||rk[a.k]-rk[b.k]||a.from.localeCompare(b.from)||a.name.localeCompare(b.name));
}
// Species with dated steps in this garden (so the month-based "Plant" reminder leaves them out).
const abHasDates=(g,x)=>!!(gFrost(g)&&fcOf(x));
// "Sow indoors: Tomato, Pepper · Plant out: Bean" for the month line (steps open now; no buying hints there).
function abSowNowText(g){
  const it=abSowItems(g).filter(i=>i.st==='now'&&i.k!=='buy');if(!it.length)return '';
  return ['in','dir','out'].map(k=>{const n=[...new Set(it.filter(i=>i.k===k).map(i=>i.name))];return n.length?fcLab(k)+': '+n.join(', '):''}).filter(Boolean).join(' · ');
}
function abSowItemHTML(i){
  const nm='<a href="#s-'+esc(i.x.ref||i.x.sid)+'">'+esc(i.name)+'</a>';
  if(i.k==='buy')return '<li class="ab-sow-buy">'+esc(tr('No seedlings of your own? ','Inga egna plantor? ','Geen eigen zaailingen? '))+nm+esc(tr(': bought young plants can go out ',': köpta småplantor kan planteras ut ',': gekochte jonge planten kunnen uitgeplant worden van '))+esc(fcD(i.from)+'–'+fcD(i.to))+'.</li>';
  const when=i.st==='now'?(i.from===i.to?tr('now (from ','nu (från ','nu (vanaf ')+fcD(i.from)+')':tr('now, until ','nu, till ','nu, tot ')+fcD(i.to)):tr('from ','från ','vanaf ')+fcD(i.from);
  return '<li class="ab-sow-'+i.st+'"><b>'+esc(fcLab(i.k))+'</b> '+nm+' <span class="ab-note">'+esc(when)+'</span></li>';
}
// The block in the garden calendar card.
function abSowHTML(g,rows){
  const F=gFrost(g),due=abDueList(g),seen=new Set(),list=[];
  const addX=(x)=>{if(!x)return;const k=x.ref||x.sid;if(seen.has(k))return;seen.add(k);if(fcOf(x))list.push(x)};
  due.forEach(d=>addX(fcObj(d.sid,d.cv)));(rows||[]).forEach(r=>addX(r.x));
  if(!list.length)return '';
  if(!F)return '<div class="ab-sow"><p class="ab-note">'+esc(tr('Sowing and planting dates need the garden’s last spring frost: look up the site values or type your own date in Garden settings.','Datum för sådd och plantering behöver trädgårdens sista vårfrost: hämta platsvärdena eller skriv in ert eget datum i Trädgårdsinställningar.','Data voor zaaien en planten hebben de laatste voorjaarsvorst van de tuin nodig: zoek de locatiewaarden op of vul je eigen datum in bij Tuininstellingen.'))+' <a href="#gset">'+esc(tr('Garden settings','Trädgårdsinställningar','Tuininstellingen'))+'</a></p></div>';
  const it=abSowItems(g);
  const tab='<details class="ab-sow-all"><summary>'+esc(tr('All sowing and planting dates','Alla datum för sådd och plantering','Alle data voor zaaien en planten'))+' ('+list.length+')</summary><table class="ab-sow-tab"><thead><tr><th></th>'+['in','out','dir'].map(k=>'<th>'+esc(fcLab(k))+'</th>').join('')+'</tr></thead><tbody>'+
    list.map(x=>{const w=fcWin(fcOf(x),F.date);return '<tr><th><a href="#s-'+esc(x.ref||x.sid)+'">'+esc(dispName(x))+'</a></th>'+['in','out','dir'].map(k=>'<td>'+(w[k]?esc(fcD(w[k][0])+(w[k][0]!==w[k][1]?'–'+fcD(w[k][1]):'')):'')+'</td>').join('')+'</tr>'}).join('')+'</tbody></table></details>';
  return '<div class="ab-sow"><h3 class="ab-sow-h">'+esc(tr('Sowing and planting','Sådd och plantering','Zaaien en planten'))+'</h3>'+
    (it.length?'<ul class="ab-sow-list">'+it.map(abSowItemHTML).join('')+'</ul>':'<p class="ab-note">'+esc(tr('Nothing to sow or plant out in the next two weeks for the plants still to plant.','Inget att så eller plantera ut de närmaste två veckorna för plantorna som återstår.','Niets te zaaien of uit te planten in de komende twee weken voor de planten die nog geplant moeten worden.'))+'</p>')+
    tab+'<p class="ab-note">'+esc(gFrostTxt(F))+' · <a href="#gset">'+esc(tr('change','ändra','wijzigen'))+'</a></p></div>';
}
/* ---------- the species sheet ---------- */
// Where the months of a species come from: the entries that hold calendar months, with their calRef ("not stated").
function calRefsOf(ents){
  const refs=new Map();let none=0;
  (ents||[]).forEach(e=>{const f=e.fields||{};if(!CAL_ALL.some(k=>!isEmpty(f[k])))return;const r=String(f.calRef||'').trim();if(!r){none++;return}refs.set(r,(refs.get(r)||0)+1)});
  return {refs:[...refs.keys()],none};
}
function calRefsTxt(s){
  // a species: its entries without a cultivar; a cultivar: its own entries plus those of the species (both give months)
  const sp=bySid.get(s.sid),spE=((sp&&sp.entries)||[]).filter(e=>!entCv(e)),ents=s.isCv?(s.ents||[]).concat(spE):spE;
  const c=calRefsOf(ents);if(!c.refs.length&&!c.none)return '';
  return tr('Months apply to: ','Månaderna gäller för: ','Maanden gelden voor: ')+(c.refs.length?c.refs.join('; '):tr('not stated','inte angivet','niet vermeld'))+(c.refs.length&&c.none?' ('+c.none+' '+(c.none===1?tr('entry','post','invoer'):tr('entries','poster','invoeren'))+' '+tr('without a region','utan region','zonder regio')+')':'');
}
// Steps in words, plus the dates in the active garden when it has a frost date.
function fcSheetHTML(s){
  const fc=fcOf(s);if(!fc)return '';const g=typeof abCur==='function'?abCur():pjActive(),F=g&&gFrost(g);
  let h='<div class="fl" style="margin-top:6px">'+esc(tr('Sowing and planting by the last spring frost','Sådd och plantering efter sista vårfrosten','Zaaien en planten volgens de laatste voorjaarsvorst'))+'</div><ul class="fc-lines">'+fcLines(fc).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
  if(F){const w=fcWin(fc,F.date);h+='<p class="muted" style="font-size:13px;margin:2px 0 0">'+esc(tr('In ','I ','In ')+pjName(g.id)+' '+F.Y+': '+['in','out','dir'].filter(k=>w[k]).map(k=>fcLab(k).toLowerCase()+' '+fcD(w[k][0])+(w[k][0]!==w[k][1]?'–'+fcD(w[k][1]):'')).join(' · ')+' ('+tr('last frost ≈ ','sista frost ≈ ','laatste vorst ≈ ')+fcD(F.date)+', '+F.risk+' %)')+'</p>'}
  return h;
}
// Under the month bars: what "Sow / plant" means, and where the months apply.
function calNoteHTML(s){
  const p=[];if(s.form==='h'&&(s.m.cal1||[]).length)p.push(sowAny(s.m)?tr('Months with “kind not given” may be sowing indoors, planting out or sowing outdoors.','Månader med ”typ inte angiven” kan vara förodling inomhus, utplantering eller direktsådd.','Maanden met “soort niet opgegeven” kunnen binnen voorzaaien, uitplanten of buiten zaaien zijn.'):tr('Sow / plant = any of sowing indoors, planting out or sowing outdoors.','Så / plantera = förodling inomhus, utplantering eller direktsådd.','Zaaien / planten = binnen voorzaaien, uitplanten of buiten zaaien.'));
  const r=calRefsTxt(s);if(r)p.push(r);
  return p.length?'<p class="muted" style="font-size:13px;margin:4px 0 0">'+esc(p.join(' '))+'</p>':'';
}
/* ---------- garden settings: own frost date and risk ---------- */
const gFrState={edit:''};
function gFrostSetHTML(p,ed){
  const site=p.site||{},man=p.man||{},F=gFrost(p),open=ed&&gFrState.edit===p.id,risk=FC_RISK.indexOf(Number(p.frostRisk))>=0?Number(p.frostRisk):50;
  let h='<div class="pjfrost" style="margin-top:10px"><p style="margin:0"><b>'+esc(tr('Last spring frost (sowing calendar)','Sista vårfrost (såkalender)','Laatste voorjaarsvorst (zaaikalender)'))+'</b></p>';
  const on=fcMD(site.lastFrost)?tr('Online: ≈ ','Online: ≈ ','Online: ≈ ')+mdTxt(site.lastFrost)+(site.lastFrostSd?' ± '+numTxt(site.lastFrostSd)+' '+tr('days','dagar','dagen'):'')+(site.years?' ('+site.years+', ERA5-Land)':''):tr('Online: not looked up yet','Online: inte hämtat än','Online: nog niet opgezocht');
  h+='<p class="muted" style="font-size:13px;margin:2px 0 0">'+esc(on+' · '+(fcMD(man.lastFrost)?tr('Your own date: ','Ert eget datum: ','Jullie eigen datum: ')+mdTxt(man.lastFrost)+tr(' (used instead)',' (används i stället)',' (wordt gebruikt)'):tr('No own date','Inget eget datum','Geen eigen datum')))+'</p>';
  if(F)h+='<p class="muted" style="font-size:13px;margin:2px 0 0">'+esc(gFrostTxt(F))+'</p>';
  h+='<fieldset class="pjfr-risk"'+(ed?'':' disabled')+'><legend class="fl">'+esc(tr('Frost risk for sowing dates','Frostrisk för sådatum','Vorstrisico voor zaaidata'))+'</legend>'+
    [[50,tr('50 % (usual, as on seed packets)','50 % (vanligt, som på fröpåsar)','50 % (gebruikelijk, zoals op zaadzakjes)')],[25,tr('25 % (a little safer, later)','25 % (lite säkrare, senare)','25 % (iets veiliger, later)')],[10,tr('10 % (safest, latest)','10 % (säkrast, senast)','10 % (veiligst, laatst)')]].map(o=>
      '<label class="ab-opt"><input type="radio" name="pjFrRisk" data-frrisk="'+o[0]+'" value="'+o[0]+'"'+(risk===o[0]?' checked':'')+'> <span>'+esc(o[1])+'</span></label>').join('')+'</fieldset>';
  if(ed&&!open)h+='<div class="acts" style="margin-top:6px"><button type="button" class="btn sm" data-act="pj-fr" data-id="'+esc(p.id)+'">'+esc(fcMD(man.lastFrost)?tr('Change own frost date','Ändra eget frostdatum','Eigen vorstdatum wijzigen'):tr('Type your own frost date','Skriv in eget frostdatum','Eigen vorstdatum invullen'))+'</button></div>';
  if(open){const v=fcMD(man.lastFrost)?'2001-'+man.lastFrost:'';
    h+='<form class="obsform" onsubmit="return false" style="margin:6px 0 10px"><label class="f"><span class="fl">'+esc(tr('Usual last spring frost (day and month; the year does not matter)','Vanlig sista vårfrost (dag och månad; året spelar ingen roll)','Gebruikelijke laatste voorjaarsvorst (dag en maand; het jaar doet er niet toe)'))+'</span><input id="pjFrDate" type="date" value="'+esc(v)+'"></label>'+
      '<p class="muted" style="grid-column:1/-1;font-size:13px;margin:0">'+esc(tr('Type the date a frost is as likely before as after (the usual 50 % date). The risk choice above moves it later using the online spread.','Skriv det datum då frost är lika trolig före som efter (vanligt 50 %-datum). Riskvalet ovan flyttar det senare med hjälp av spridningen online.','Vul de datum in waarop vorst even waarschijnlijk ervoor als erna is (de gebruikelijke 50 %-datum). De risicokeuze hierboven schuift die later op met de spreiding online.'))+'</p>'+
      '<div class="acts" style="grid-column:1/-1"><button type="button" class="btn sm primary" data-act="pj-fr-save" data-id="'+esc(p.id)+'">'+esc(tr('Save','Spara','Opslaan'))+'</button>'+(fcMD(man.lastFrost)?'<button type="button" class="btn sm" data-act="pj-fr-clear" data-id="'+esc(p.id)+'">'+esc(tr('Use the online date','Använd datumet online','Gebruik de datum online'))+'</button>':'')+'<button type="button" class="btn sm" data-act="pj-fr" data-id="">'+esc(tr('Cancel','Avbryt','Annuleren'))+'</button></div></form>'}
  return h+'</div>';
}
async function gFrostSave(id,clear){
  const p=pjById(id)||pjActive();if(!p)return;const man=Object.assign({},p.man||{});
  if(clear)delete man.lastFrost;else{const v=(($('#pjFrDate')||{}).value||'').trim();if(!/^\d{4}-\d\d-\d\d$/.test(v)){toast(tr('Choose a date first.','Välj ett datum först.','Kies eerst een datum.'),'err');return}man.lastFrost=v.slice(5)}
  gFrState.edit='';await pjSaveDoc(p,{man},tr('Frost date saved','Frostdatum sparat','Vorstdatum opgeslagen'));
}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-act]');if(!a)return;const act=a.dataset.act;
  if(act==='pj-fr'){gFrState.edit=a.dataset.id||'';updateProjects()}
  else if(act==='pj-fr-save')gFrostSave(a.dataset.id,false);
  else if(act==='pj-fr-clear')gFrostSave(a.dataset.id,true)});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.frrisk)return;const p=pjActive();if(!p)return;
  pjSaveDoc(p,{frostRisk:Number(t.dataset.frrisk)},tr('Frost risk saved','Frostrisk sparad','Vorstrisico opgeslagen'))});
/* ---------- the species form: the frostCal editor ---------- */
function fcFieldHTML(d){
  const v=fcNorm(draft.frostCal)||{},b=(k,i,ph,min)=>'<input type="number" inputmode="decimal" step="any"'+(min!=null?' min="'+min+'"':'')+' data-fc="'+k+'" data-end="'+i+'" value="'+(v[k]?esc(String(v[k][i])):'')+'" placeholder="'+esc(ph)+'" aria-label="'+esc(fcLab(k)+': '+ph)+'">';
  const row=(k,tail,min)=>'<div class="fc-row"><span class="fc-l">'+esc(fcLab(k))+'</span><span class="lenin rngin">'+b(k,0,tr('from','från','van'),min)+'<span aria-hidden="true">–</span>'+b(k,1,tr('to','till','tot'),min)+'<span class="rngu">'+esc(tail)+'</span></span></div>';
  return '<div class="fg wide fc-edit"><div class="fl">'+trh(d.en,d.sv)+'</div>'+
    row('in',tr('weeks before planting out','veckor före utplantering','weken voor het uitplanten'),0)+
    row('out',tr('weeks after the last frost','veckor efter sista frosten','weken na de laatste vorst'))+
    row('dir',tr('weeks after the last frost','veckor efter sista frosten','weken na de laatste vorst'))+
    '<div class="fc-row"><span class="fc-l">'+esc(tr('Nights at least','Nätter minst','Nachten minstens'))+'</span><span class="lenin rngin"><input type="number" inputmode="decimal" step="any" data-fc="minNight" value="'+(v.minNight!=null?esc(String(v.minNight)):'')+'" aria-label="'+esc(tr('Lowest night temperature for planting out (°C)','Lägsta nattemperatur för utplantering (°C)','Laagste nachttemperatuur voor uitplanten (°C)'))+'"><span class="rngu">°C</span></span></div>'+
    '<span class="hint" data-fch="1">'+esc(fcCheck(draft.frostCal)||tr('Use a minus for weeks before the last frost (−2 = two weeks before). One number: fill in “from” only. Every step is optional.','Använd minus för veckor före sista frosten (−2 = två veckor före). Ett tal: fyll bara i ”från”. Varje steg är frivilligt.','Gebruik een min voor weken voor de laatste vorst (−2 = twee weken ervoor). Eén getal: vul alleen “van” in. Elke stap is optioneel.'))+'</span></div>';
}
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.fc||!t.closest('#form'))return;
  const f=Object.assign({},draft.frostCal&&typeof draft.frostCal==='object'?draft.frostCal:{}),k=t.dataset.fc,v=t.value.trim();
  if(k==='minNight'){if(v==='')delete f.minNight;else f.minNight=v}
  else{const r=Array.isArray(f[k])?f[k].slice():[f[k]==null?'':f[k],f[k]==null?'':f[k]];r[Number(t.dataset.end)]=v;if(r[0]===''&&r[1]==='')delete f[k];else f[k]=r}
  // raw values while typing; fcNorm on save
  draft.frostCal=Object.keys(f).length?f:null;const h=$('[data-fch]');if(h)h.textContent=fcCheck(draft.frostCal)||' ';});
