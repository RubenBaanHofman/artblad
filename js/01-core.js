// Artblad: Helpers, option lists, field schema, cultivars, app state.
// Part 1 of 22; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';
// The version shown on Home. Also change ?v= on every script tag in index.html (dev/check_version.py checks this).
const APP_VERSION='2.18.2';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const O=s=>s.split('|').map(x=>{const p=x.split(':');return{k:p[0],en:p[1],sv:p[2]}});
const D=(k,t,en,sv,x)=>Object.assign({k,t,en,sv},x||{});

/* ---------- option lists (key:English:Svenska) ---------- */
const REGIONS=O('eur:Europe:Europa|nas:N Asia:Norra Asien|eas:E Asia:Östasien|sas:S/SE Asia:Syd-/Sydostasien|was:W/C Asia:Väst-/Centralasien|nam:N America:Nordamerika|sam:C/S America:Central-/Sydamerika|afr:Africa:Afrika|oce:Australasia:Oceanien');
const SUCC=O('pio:Pioneer:Pionjär|mid:Mid:Mellan|cli:Climax:Klimax');
const TYPES_W=O('tree:Tree:Träd|shrub:Shrub:Buske|climber:Climber:Klätterväxt|subshrub:Subshrub:Halvbuske');
// Herbaceous type = life cycle only. Bulb/tuber, root crop and groundcover were moved: see normFields().
const TYPES_H=O('annual:Annual:Ettårig|biennial:Biennial:Tvåårig|perennial:Perennial:Flerårig');
const TYPES_ALL=TYPES_W.concat(TYPES_H);
const STATUS=O('wish:Wish:Önskelista|seed:Have seed:Har frö|planted:Planted:Planterad|thriving:Thriving:Trivs|failed:Failed:Misslyckad');
const CROWN=O('columnar:Columnar:Kolumnär|round:Round:Rund|spreading:Spreading:Utbredd|vase:Vase:Vasformad|weeping:Weeping:Hängande|multistem:Multi-stem:Flerstammig|suckering:Suckering:Rotskott|climbing:Climbing:Klättrande');
const HABIT=O('clump:Clump:Tuva|runner:Runner:Utlöpare|rosette:Rosette:Rosett|upright:Upright:Upprätt|trailing:Trailing:Krypande|bulbous:Bulb/tuber:Lök/knöl|selfseeds:Self-seeds:Sår sig|diesback:Dies back:Vissnar');
const ROOTS_W=O('tap:Tap:Pålrot|fibrous:Fibrous:Finrot|shallow:Shallow:Ytlig|suckering:Suckering:Rotskott');
const ROOTS_H=O('shallow:Shallow:Ytlig|medium:Medium:Medel|deep:Deep:Djup|tuber:Tuber:Knöl');
const LEAF=O('decid:Deciduous:Lövfällande|everg:Evergreen:Städsegrön|semi:Semi:Halv');
const DORM=O('winter:Winter:Vinter|summer:Summer:Sommar|everg:Evergreen:Städsegrön');
const LIGHT=O('sun:Sun:Sol|part:Part shade:Halvskugga|shade:Shade:Skugga');
const SOIL=O('sand:Sand:Sand|loam:Loam:Mojord|clay:Clay:Lera|humus:Humus:Mull');
const PH=O('acid:Acid:Sur|neutral:Neutral:Neutral|alk:Alkaline:Basisk');
const TOL=O('wind:Wind:Vind|frost:Frost:Frost|drought:Drought:Torka|wet:Wet feet:Blöt jord|salt:Salt:Salt|shade:Shade:Skugga');
const PROP_W=O('seed:Seed:Frö|cutting:Cutting:Stickling|graft:Graft:Ympning|layer:Layer:Avläggare|sucker:Sucker:Rotskott|division:Division:Delning');
const PROP_H=O('seed:Seed:Frö|division:Division:Delning|cutting:Cutting:Stickling|bulbs:Bulb/tuber:Lök/knöl|runner:Runner:Utlöpare|selfsows:Self-sows:Sår sig');
const POLL=O('selff:Self-fertile:Självfertil|partner:Partner needed:Behöver partner|dioec:Dioecious:Tvåbyggare');
// 2.18.2 (Ruben 26 Dec): where a plant is grown (supplier wording such as "odlas i växthus" → cover).
const GROWN=O('open:Open ground:Friland|cover:Greenhouse or tunnel:Växthus eller tunnel|pot:Container:Kruka|indoor:Indoors:Inomhus');
const SOWING=O('direct:Direct:Direkt|indoors:Indoors:Inomhus|cold:Cold strat.:Kallstrat.|succ:Succession:Succession');
const EFFORT=O('low:Low:Låg|med:Medium:Medel|high:High:Hög');
const ESTAB=O('easy:Easy:Lätt|fussy:Fussy:Kinkig');
const USES_W=O('fruit:Fruit:Frukt|seed:Nut/seed:Nöt/frö|leaf:Leaf:Blad|shoot:Shoot/bud:Skott/knopp|flower:Flower:Blomma|root:Root/tuber:Rot/knöl|sap:Sap:Sav|medicinal:Medicinal:Medicinsk|fibre:Fibre:Fiber|dye:Dye:Färg|timber:Timber/fuel:Virke/ved|craft:Craft:Slöjd|fodder:Fodder:Foder|soap:Soap:Tvål|ornamental:Ornamental:Prydnad|other:Other:Annat');
const USES_H=O('fruit:Fruit:Frukt|seed:Seed/grain:Frö/spannmål|leaf:Leaf:Blad|shoot:Shoot/stem:Skott/stjälk|flower:Flower:Blomma|root:Root/tuber:Rot/knöl|bulb:Bulb:Lök|herb:Culinary herb:Kryddväxt|tea:Tea/infusion:Te|medicinal:Medicinal:Medicinsk|fibre:Fibre:Fiber|dye:Dye:Färg|craft:Craft:Slöjd|fodder:Fodder:Foder|soap:Soap:Tvål|ornamental:Ornamental:Prydnad');
const YIELD=O('low:Low:Låg|med:Medium:Medel|high:High:Hög');
const ECO_W=O('nfix:N-fixer:Kvävefixerare|accum:Dyn. accumulator:Dyn. ackumulator|nec1:Nectar early:Nektar tidigt|nec2:Nectar mid:Nektar mitt|nec3:Nectar late:Nektar sent|host:Host plant:Värdväxt|food:Bird food:Fågelföda|habitat:Habitat:Livsmiljö|mulch:Chop & drop:Hacka & släpp|erosion:Erosion control:Erosionsskydd|riparian:Wet/riparian:Våtmark/strand|deadwood:Deadwood:Död ved|redlist:Red-list support:Rödlistade');
// Structure: the physical job a plant does in a design (moved here from ecosystem functions and plant types).
const STRUCT=O('screen:Screen / hedge:Insynsskydd / häck|wind:Windbreak:Vindskydd|shade:Shade provider:Skuggivare|climb:Climbing cover:Klätterväxt för spaljé/vägg|ground:Ground cover:Marktäckare|edge:Edging:Kantväxt');
const fmtC=t=>String(Math.round(t)).replace('-','−')+' °C';
// British hardiness ratings (RHS), each with its minimum winter temperature in °C.
const RHS=[['H1a',15,null],['H1b',10,15],['H1c',5,10],['H2',1,5],['H3',-5,1],['H4',-10,-5],['H5',-15,-10],['H6',-20,-15],['H7',null,-20]].map(r=>{const t=r[1]==null?'< '+fmtC(r[2]):r[2]==null?'> '+fmtC(r[1]):String(r[1]).replace('-','−')+'…'+fmtC(r[2]);return{k:r[0],lo:r[1],hi:r[2],en:r[0]+' · '+t,sv:r[0]+' · '+t}});
const ECO_H=O('nfix:N-fixer:Kvävefixerare|accum:Dyn. accumulator:Dyn. ackumulator|nec1:Nectar early:Nektar tidigt|nec2:Nectar mid:Nektar mitt|nec3:Nectar late:Nektar sent|host:Host plant:Värdväxt|food:Bird/seed food:Fågel/fröföda|habitat:Habitat:Livsmiljö|mulch:Chop & drop:Hacka & släpp|weeds:Weed suppressor:Ogräshämmare|erosion:Erosion control:Erosionsskydd|pest:Pest confuser:Skadedjursförvirr.|riparian:Wet/riparian:Våtmark/strand|soil:Soil builder:Jordbyggare|redlist:Red-list support:Rödlistade|cover:Winter cover:Vinterskydd');
const uniqOpts=(...ls)=>{const m=new Map();ls.forEach(l=>l.forEach(o=>{if(!m.has(o.k))m.set(o.k,o)}));return[...m.values()]};
const ECO_ALL=uniqOpts(ECO_W,ECO_H), USES_ALL=uniqOpts(USES_W,USES_H);
const LAYER=O('canopy:Canopy:Krontak|sub:Sub-canopy:Undervåning|shrub:Shrub:Buskskikt|herb:Herb:Fältskikt|ground:Groundcover:Marktäckare|root:Root:Rotskikt|vert:Vertical:Vertikal');
const ROLE=O('yield:Yield:Skörd|support:Support:Stöd|pioneer:Pioneer:Pionjär|nurse:Nurse:Ammaväxt');
const INV=O('none:None:Ingen|low:Low:Låg|high:High:Hög');
const CAUT=O('thorns:Thorns:Taggar|toxic:Toxic:Giftig|allelo:Allelopathic:Allelopatisk|aggr:Aggressive:Aggressiv|partner:Needs partner:Behöver partner');
const MONTHS='JFMAMJJASOND'.split('');
const MONTH_NAMES=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

/* ---------- field schema ---------- */
const CAL_LAB={
  cal1:{w:['Plant / graft','Plantera / ympa'],h:['Sow / plant','Så / plantera']},
  cal2:{w:['Flower','Blomning'],h:['Flower','Blomning']},
  cal3:{w:['Fruit / harvest','Frukt / skörd'],h:['Harvest','Skörd']},
  cal4:{w:['Prune','Beskärning'],h:['Cut / divide','Skär / dela']},
  // 2.18.0 (Ruben 25 Dec): sowing months by kind (herbaceous); cal1 stays for months whose kind is not given.
  calIn:{w:['Sow indoors','Förodla inomhus'],h:['Sow indoors','Förodla inomhus']},
  calDir:{w:['Sow outdoors','Så direkt ute'],h:['Sow outdoors','Så direkt ute']},
  calOut:{w:['Plant out','Plantera ut'],h:['Plant out','Plantera ut']}
};
// All month fields in display order, and the planting/sowing kinds that the "Plant / sow" activity collects.
const CAL_ALL=['calIn','calDir','calOut','cal1','cal2','cal3','cal4'],CAL_PLANT=['cal1','calIn','calDir','calOut'];
// Months of an activity: for cal1 (Plant / sow) the union of all planting and sowing months.
function calMo(m,k){if(!m)return [];if(k!=='cal1')return [].concat(m[k]||[]);const u=new Set();CAL_PLANT.forEach(x=>[].concat(m[x]||[]).forEach(n=>u.add(Number(n))));return [...u].sort((a,b)=>a-b)}
const IDENT=[
  D('en','text','English name','Engelskt namn'),
  D('sv','text','Swedish name','Svenskt namn'),
  D('nl','text','Dutch name','Nederländskt namn'),
  D('family','text','Family','Familj'),
  D('syn','text','Other names and synonyms (only for search; separate with commas)','Andra namn och synonymer (bara för sökning; skilj med kommatecken)'),
  D('cultivar','text','Cultivar / variety','Sort'),
  D('type','single','Type','Typ',{o:TYPES_ALL}),
  D('status','single','Status','Status',{o:STATUS,hide:1}) // retired in 2.7.0 (row 7): not shown or asked any more; old values stay stored
];
const SEC=[
 {id:'origin',en:'Origin & native form',sv:'Ursprung & naturlig form',f:[
  D('region','multi','Native region','Ursprungsregion',{o:REGIONS}),
  D('succession','single','Succession role','Succession',{o:SUCC}),
  D('habitat','text','Native habitat','Naturlig miljö',{cat:1}),
  D('nativeH','num','Native height','Naturlig höjd',{unit:'m'}),
  D('nativeW','num','Native width','Naturlig bredd',{unit:'m'}),
  D('range','text','Range / notes','Utbredning / anm.',{cat:1})]},
 {id:'size',en:'Size & form',sv:'Storlek & form',f:[
  D('crown','multi','Crown / habit','Kronform',{o:CROWN,only:'w'}),
  D('habit','multi','Habit','Växtsätt',{o:HABIT,only:'h'}),
  D('height','num','Height','Höjd',{unit:{w:'m',h:'cm'}}),
  D('spread','num','Spread','Bredd',{unit:{w:'m',h:'cm'}}),
  D('spacing','num','Planting spacing','Plantavstånd',{unit:'cm',only:'h'}),
  // 2.17.8 (Ruben 25 Dec): lower end of a range; the field above stays the upper end (or the single value).
  D('spacingMin','num','Planting spacing, from','Plantavstånd, från',{unit:'cm',only:'h',hide:1,minOf:'spacing'}),
  D('roots','multi','Roots','Rötter',{o:{w:ROOTS_W,h:ROOTS_H}}),
  D('leaf','single','Foliage','Lövverk',{o:LEAF,only:'w'}),
  D('dormant','single','Dormant in','Vilar',{o:DORM,only:'h'}),
  D('lifespan','num','Lifespan','Livslängd',{unit:'yr'}),
  D('firstYield','num','First yield after','Första skörd efter',{unit:'yr'}), // 2.18.2: herbaceous perennials too (Ruben 26 Dec)
  D('sowHarvest','num','Sow to harvest','Sådd till skörd',{unit:'days',only:'h'}),
  D('sowHarvestMin','num','Sow to harvest, from','Sådd till skörd, från',{unit:'days',only:'h',hide:1,minOf:'sowHarvest'}),
  D('product','text','Main product','Huvudprodukt'),
  D('asAnnual','multi','Can be grown as','Kan odlas som',{o:O('annual:Annual:Ettårig'),only:'h'})]},
 {id:'site',en:'Site & tolerance',sv:'Plats & tålighet',f:[
  D('light','multi','Light','Ljus',{o:LIGHT}),
  D('moist','scale','Moisture','Fuktighet',{cap:[['dry','torr'],['wet','blöt']]}),
  D('soil','multi','Soil','Jord',{o:SOIL}),
  D('ph','multi','pH','pH',{o:PH}),
  D('tol','multi','Tolerates','Tål',{o:TOL}),
  D('grownIn','multi','Grown in','Odlas i',{o:GROWN}),
  D('usda','text','USDA zone','USDA-zon',{zone:'usda'}),
  D('szone','text','Swedish zone','Växtzon',{zone:'se'}),
  D('rhs','text','British hardiness (RHS)','Brittisk härdighet (RHS)',{zone:'rhs'}),
  D('hotsum','multi','Needs a long hot summer','Behöver en lång varm sommar',{o:O('ripen:To ripen fruit or seed:För att mogna frukt eller frö|mature:To mature and grow well:För att mogna och växa bra')})]},
 {id:'cal',en:'Calendar & care',sv:'Kalender & skötsel',f:[
  // 2.18.0: kinds of sowing month, edited and shown inside the "Sow / plant" row (one row, a pattern per kind)
  D('calIn','cal','','',{lab:CAL_LAB.calIn,only:'h',hide:1,sowOf:'cal1'}),D('calDir','cal','','',{lab:CAL_LAB.calDir,only:'h',hide:1,sowOf:'cal1'}),D('calOut','cal','','',{lab:CAL_LAB.calOut,only:'h',hide:1,sowOf:'cal1'}),
  D('cal1','cal','','',{lab:CAL_LAB.cal1}),D('cal2','cal','','',{lab:CAL_LAB.cal2}),
  D('cal3','cal','','',{lab:CAL_LAB.cal3}),D('cal4','cal','','',{lab:CAL_LAB.cal4}),
  // 2.18.0 (Ruben 25 Dec): where the months of this entry apply (a place, region or Swedish zone). Kept per entry and
  // listed under the calendar (calRefsOf), since the months of several entries are combined.
  D('calRef','text','Months apply to (place, region or zone)','Månaderna gäller för (plats, region eller zon)',{noList:1}),
  D('prop','multi','Propagation','Förökning',{o:{w:PROP_W,h:PROP_H}}),
  D('poll','multi','Pollination','Pollinering',{o:POLL,only:'w'}),
  D('sowing','multi','Sowing','Sådd',{o:SOWING,only:'h'}),
  // 2.18.0 (Ruben 25 Dec): sowing and planting in weeks relative to the last spring frost (part 21l):
  // {in:[a,b] weeks of indoor growing before planting out, out:[a,b] and dir:[a,b] weeks after the last frost
  // (negative = before), minNight: °C}. Each part optional; one value per entry (newest wins, like single fields).
  D('frostCal','frost','Sowing and planting by the last spring frost','Sådd och plantering efter sista vårfrosten',{only:'h'}),
  D('effort','single','Effort','Arbetsinsats',{o:EFFORT}),
  D('estab','single','Establishes','Etablering',{o:ESTAB}),
  D('watch','text','Watch-outs (pests, disease)','Att se upp med',{cat:1})]},
 {id:'uses',en:'Uses',sv:'Användning',f:[
  D('uses','multi','Uses','Användning',{o:{w:USES_W,h:USES_H}}),
  D('yield','single','Yield','Skörd',{o:YIELD}),
  D('edibility','scale','Edibility','Ätlighet',{cap:[['barely edible','knappt ätlig'],['excellent food','utmärkt föda']],none:['Inedible','Oätlig']}),
  D('edible','text','Edible part / notes','Ätlig del / anm.',{cat:1})]},
 {id:'eco',en:'Ecosystem functions',sv:'Ekosystemfunktioner',f:[
  D('eco','multi','Functions','Funktioner',{o:{w:ECO_W,h:ECO_H}}),
  D('ecoNotes','text','Notes','Anteckningar',{cat:1})]},
 {id:'place',en:'Placement',sv:'Placering',f:[
  D('layer','multi','Layer','Skikt',{o:LAYER}),
  D('role','multi','Role','Roll',{o:ROLE}),
  D('struct','multi','Structure','Struktur',{o:STRUCT}),
  D('goodWith','text','Good with','Passar med',{cat:1}),
  D('avoid','text','Avoid near','Undvik nära',{cat:1}),
  D('plantedAt','text','Planted at (map ref)','Planterad vid',{cat:1,hide:1})]},
 {id:'verdict',en:'Verdict & cautions',sv:'Omdöme & varningar',f:[
  D('verdict','scale','Use it?','Använda?',{cap:[['skip','hoppa över'],['must-have','måste ha']]}),
  D('invasive','single','Invasive risk (Sweden)','Invasionsrisk (Sverige)',{o:INV}),
  D('caut','multi','Cautions','Varningar',{o:CAUT}),
  D('sources','text','Sources','Källor',{cat:1})]}
];
const DEF={};
IDENT.concat(...SEC.map(s=>s.f)).forEach(d=>DEF[d.k]=d);
DEF.photo=D('photo','single','Photo','Foto');
const formOf=t=>TYPES_W.some(o=>o.k===t)?'w':'h';
const FCOL={w:'var(--woody)',h:'var(--herb)'};
const optsOf=(d,f)=>Array.isArray(d.o)?d.o:(d.o?d.o[f]:[]);
const unitOf=(d,f)=>d.unit&&typeof d.unit==='object'?d.unit[f]:d.unit;
/* ---------- lengths (2.6.0): stored in centimetres, shown in cm below 2 m and in metres from 2 m ----------
   Entries saved since 2.6.0 carry lu:'cm'. Older entries (and Artie's) used metres for woody height and spread and for
   native size; lenNorm converts those when the data is loaded, so the rest of the app only ever sees centimetres. */
const LEN_KEYS=['height','spread','nativeH','nativeW','spacing','spacingMin'];
function lenNorm(e){
  if(!e||e.lu==='cm'||!e.fields)return e;
  const f=e.fields,form=e.form||(f.type?formOf(f.type):'h');
  LEN_KEYS.forEach(k=>{const v=f[k];if(v==null||v==='')return;const n=Number(v);if(!isFinite(n))return;if(unitOf(DEF[k],form)==='m')f[k]=Math.round(n*1000)/10});
  e.lu='cm';return e;
}
const decSep=()=>state.lang==='en'?'.':',';
const numTxt=n=>String(Math.round(n*10)/10).replace('.',decSep());
// One length: "80 cm", "2,5 m". Two lengths (height × spread) share one unit, chosen by the larger.
/* ---------- ranges (2.17.8, Ruben 25 Dec) ----------
   "Sow to harvest" and "Planting spacing" can be a range. The existing field holds the upper end (or the single value);
   <field>Min holds the lower end, only when it is lower. The two always travel together (merge, sources, cultivars). */
const RNG={spacing:'spacingMin',sowHarvest:'sowHarvestMin'};
const RNG_MIN=Object.fromEntries(Object.entries(RNG).map(([a,b])=>[b,a]));
// Lower end of a range, or null for a single value (or no value).
function rngLo(m,k){const hi=Number(m&&m[k]),lo=Number(m&&m[RNG[k]]);if(!m||isEmpty(m[k])||isEmpty(m[RNG[k]])||!isFinite(hi)||!isFinite(lo)||!(lo>0)||!(lo<hi))return null;return lo}
// The value a range filter and the "from" sort use: lower end, else the single value.
function rngFrom(m,k){const lo=rngLo(m,k);if(lo!=null)return lo;const v=Number(m&&m[k]);return m&&!isEmpty(m[k])&&isFinite(v)?v:null}
// A pair as one value: a number, or {min,max} (the shape Artie uses in src.facts and the staging table).
function rngVal(m,k){if(!m||isEmpty(m[k]))return null;const lo=rngLo(m,k);return lo==null?m[k]:{min:lo,max:Number(m[k])}}
const isRngObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&'max' in v;
// Text for a value of these fields: "70–90 days", "30–40 cm", "1.5–2.5 m"; a single value as before.
function fmtRng(k,v,unit){
  const one=x=>LEN_KEYS.indexOf(k)>=0?fmtLen(x):numTxt(Number(x))+(unit?' '+unit:'');
  if(!isRngObj(v))return v==null||v===''?'':one(v);
  if(LEN_KEYS.indexOf(k)>=0){const a=fmtLen(v.min),b=fmtLen(v.max),ua=a.split(' ').pop(),ub=b.split(' ').pop();return ua===ub?a.replace(/ \S+$/,'')+'–'+b:a+'–'+b}
  return numTxt(Number(v.min))+'–'+numTxt(Number(v.max))+(unit?' '+unit:'');
}
// A value from src.facts or the staging table as text (a number, a {min,max} range, a list, a word).
const factTxt=v=>v&&typeof v==='object'&&!Array.isArray(v)&&('in' in v||'out' in v||'dir' in v||'minNight' in v)?fcText(v):isRngObj(v)?(v.min!=null?numTxt(Number(v.min))+'–':'')+numTxt(Number(v.max)):Array.isArray(v)?v.join(', '):String(v==null?'':v);
function fmtLen(cm){const n=Number(cm);if(cm==null||cm===''||!isFinite(n))return '';return Math.abs(n)<200?numTxt(n)+' cm':numTxt(n/100)+' m'}
function fmtSize(a,b){
  const x=Number(a),y=Number(b),hx=a!=null&&a!==''&&isFinite(x),hy=b!=null&&b!==''&&isFinite(y);if(!hx&&!hy)return '';
  const big=Math.max(hx?Math.abs(x):0,hy?Math.abs(y):0)>=200,f=v=>big?numTxt(v/100):numTxt(v);
  return (hx?f(x):'?')+' × '+(hy?f(y):'?')+(big?' m':' cm');
}
// The unit offered first in the form: metres for woody height and spread and for native size, else centimetres.
const lenUnitDefault=(k,form)=>unitOf(DEF[k],form)==='m'?'m':'cm';
const isEmpty=v=>v==null||v===''||(Array.isArray(v)&&!v.length);
// Latin names: genus with a capital, species epithet, hybrid sign and ranks (var., subsp., f.) in lower case.
// Later words keep the capitals they were typed with (cultivar groups, grex, 'Cultivar' in quotes); "group" becomes "Group".
// Only the display changes: species ids (slug) are lower case anyway.
const LATIN_RANKS=['var.','subsp.','ssp.','f.','cv.','agg.','s.l.','s.str.','nothosubsp.','nothovar.'];
const canon=s=>{
  const w=String(s||'').trim().replace(/\s+/g,' ').split(' ').filter(Boolean);
  const cap=x=>x.charAt(0).toUpperCase()+x.slice(1).toLowerCase(),hyb=x=>x==='×'||x.toLowerCase()==='x';
  let g=0;if(w.length>1&&hyb(w[0]))g=1; // a hybrid genus: "× Sorbaronia"
  let epi=g+1;if(w[epi]&&hyb(w[epi]))epi++; // "Malus × domestica"
  return w.map((x,i)=>{
    if(i<g)return x.toLowerCase();
    if(i===g)return cap(x);
    if(i<=epi||hyb(x)||LATIN_RANKS.indexOf(x.toLowerCase())>=0||LATIN_RANKS.indexOf(String(w[i-1]).toLowerCase())>=0)return x.toLowerCase();
    if(/^['"‘’“”]/.test(x))return x;
    if(x.toLowerCase()==='group')return 'Group';
    return x;
  }).join(' ');
};
const slug=s=>canon(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
/* ---------- cultivars ----------
   An entry with fields.cultivar belongs to that cultivar. Names, family, type and origin always describe the whole species;
   every other field in a cultivar entry applies only to that cultivar. A cultivar shows its own values and inherits the rest
   from the species. Names follow the cultivated-plant code: written in single quotes, never translated. */
const SPECIES_ONLY=['en','sv','nl','family','syn','type','region','succession','habitat','nativeH','nativeW','range'];
const cvNorm=s=>{let v=String(s||'').replace(/[‘’'"“”]/g,'').replace(/^\s*cv\.?\s+/i,'').replace(/\s+/g,' ').trim();if(v&&v===v.toLowerCase())v=v.replace(/(^|[\s-])(\S)/g,(a,b,c)=>b+c.toUpperCase());return v.slice(0,80)};
const cvKey=s=>cvNorm(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const cvQ=n=>'‘'+n+'’';
const lev=(a,b)=>{const m=[];for(let i=0;i<=a.length;i++){m[i]=[i]}for(let j=1;j<=b.length;j++)m[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return m[a.length][b.length]};

/* ---------- state ---------- */
const LAYOUTS_OK=v=>['card','form'].indexOf(v)>=0?v:'card';
const state={plantings:[],lists:[],comments:[],projects:[],trashPj:[],plans:[],trashPlan:[],members:[],listId:'',withLog:store.get('ab.withlog')!=='0',withGenus:store.get('ab.withgenus')==='1',withCv:store.get('ab.withcv')==='1',entries:[],obs:[],layout:LAYOUTS_OK(store.get('ab.layout')),lang:(['en','sv','nl'].indexOf(store.get('ab.lang'))>=0?store.get('ab.lang'):'en'),side:'front',q:'',fForm:'',flt:new Set(),favOnly:false,sort:'name'};
const cfg=Object.assign({},window.ARTBLAD_CONFIG||{});
try{cfg.SUPABASE_URL=new URL(String(cfg.SUPABASE_URL||'').trim()).origin}catch(e){}
cfg.SUPABASE_ANON_KEY=String(cfg.SUPABASE_ANON_KEY||'').trim();
// 2.6.0: which installation this is. "family" (the default, also when config.js does not say) hides My contributions and
// Become a contributor, and shows Help fill the gaps only to admins. "public" shows them to everyone.
const FAMILY=String(cfg.MODE||'family').trim().toLowerCase()!=='public';
let species=[],bySid=new Map(),selected=null,selCv='',SB=null,SESSION=null,ASSETS=null,CANW=true,MYROLE='viewer',loaded=false,curUid=undefined,RT=null;
// Row metadata kept by the database (who added, who changed, trash). Kept apart from the documents so exports and saves are unchanged.
const META=new Map(),PROFILES=new Map();
const isAdmin=()=>MYROLE==='admin',meUid=()=>SESSION&&SESSION.user?SESSION.user.id:null;
// A record in a project (v9) is changed by that project's owner and editors, admins included only when they are members.
const projRole=pid=>{const u=meUid(),m=(state.members||[]).find(x=>x.project_id===pid&&x.user_id===u);return m?m.role:''};
const projCanEdit=pid=>['owner','editor'].indexOf(projRole(pid))>=0;
const canEdit=id=>{if(!SB)return true;const m=META.get(id)||{};if(m.project)return projCanEdit(m.project);if(m.kind==='project')return projCanEdit(id);return isAdmin()||(CANW&&!!meUid()&&m.author===meUid())};
const mem={entries:[],obs:[],n:0};
const errMsg=e=>{const c=e&&(e.code||e.statusCode),m=String((e&&e.message)||'');if(c==='42501'||/row-level security|not authorized|unauthorized|permission/i.test(m))return trs('You do not have permission to change this.','Du har inte behörighet att ändra detta.');if(/exceeded|too large|payload|413|quota/i.test(m))return trs('That file is too large or storage is full.','Filen är för stor eller lagringen är full.');if(/mime|not supported|invalid.*type/i.test(m))return trs('That file type is not supported.','Filtypen stöds inte.');if(c==='23505'&&/profiles/.test(m))return trs('That username is already taken. Choose another.','Användarnamnet är redan upptaget. Välj ett annat.');if(/profiles_reserved/.test(m))return trs('That username is reserved. Choose another.','Användarnamnet är reserverat. Välj ett annat.','Die gebruikersnaam is gereserveerd. Kies een andere.');if(/profiles_not_email/.test(m))return trs('Use a name, not an email address.','Använd ett namn, inte en e-postadress.');return m||trs('Something went wrong.','Något gick fel.')};
let lastLoad=0;
let tt;function toast(msg,kind){const t=$('#toast');t.textContent=msg;t.className='toast show'+(kind?' '+kind:'');clearTimeout(tt);tt=setTimeout(()=>{t.className='toast'},3800)}
/* ---------- outside services (2.6.0): every address in one place, one way to call them ----------
   Each service can be swapped or switched off in config.js without touching the code, e.g.
     SERVICES: { tiles: { url: "https://tiles.example.org/{z}/{x}/{y}.png", attr: "© Example" }, gbif: false }
   svcFetch records the last result per service; the admin page "Service check" shows it and can test each one.
   The app's core (reading and saving species) needs only Supabase; every service below is optional. */
const SERVICE_DEFAULTS={
  gbif:{name:'GBIF name check',url:'https://api.gbif.org/v1',test:'/species/match?kingdom=Plantae&name=Betula%20pendula',for:['Latin name check while typing','Kontroll av latinskt namn']},
  tiles:{name:'Map tiles (OpenStreetMap)',url:'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',attr:'© OpenStreetMap',test:'0/0/0',for:['Map of plantings','Karta över planteringar']},
  climate:{name:'Climate model (Open-Meteo, ERA5-Land)',url:'https://archive-api.open-meteo.com/v1/archive',test:'?latitude=63.8&longitude=20.3&start_date=2020-01-01&end_date=2020-01-02&daily=temperature_2m_min&models=era5_land&timezone=GMT',for:['Winter climate of a map position','Vinterklimat för en kartposition']},
  // 2.9.0: measured winter lows from weather stations (js/19a-svc-stations.js). Frost needs a free client ID: FROST_CLIENT_ID in config.js.
  smhiObs:{name:'Weather stations Sweden (SMHI)',url:'https://opendata-download-metobs.smhi.se/api/version/1.0',test:'/parameter/19/station/140480.json',for:['Measured winter lows in Sweden','Uppmätta vinterlägsta i Sverige']},
  frost:{name:'Weather stations Norway (MET Norway Frost)',url:'https://frost.met.no',test:'/sources/v0.jsonld?ids=SN18700',for:['Measured winter lows in Norway','Uppmätta vinterlägsta i Norge']},
  fmi:{name:'Weather stations Finland (FMI)',url:'https://opendata.fmi.fi/wfs',test:'?service=WFS&version=2.0.0&request=describeStoredQueries&storedquery_id=fmi::observations::weather::daily::simple',for:['Measured winter lows in Finland','Uppmätta vinterlägsta i Finland']},
  // 2.10.0: the Netherlands (KNMI Data Platform, EDR API). Needs a free API key: KNMI_API_KEY in config.js.
  knmi:{name:'Weather stations Netherlands (KNMI)',url:'https://api.dataplatform.knmi.nl/edr/v1',test:'/collections/daily-in-situ-meteorological-observations-validated',for:['Measured winter lows in the Netherlands','Uppmätta vinterlägsta i Nederländerna']},
  // 2.13.0: the Dutch national aerial photo (8 cm), live tiles from PDOK (Kadaster, Beeldmateriaal.nl, CC BY 4.0).
  pdokAerial:{name:'Aerial photo Netherlands (PDOK)',url:'https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/{z}/{x}/{y}.jpeg',maxZoom:19,attr:'Luchtfoto © Beeldmateriaal.nl / Kadaster (CC BY 4.0)',test:'6/32/21',for:['Aerial photo in garden plans in the Netherlands','Flygbild i trädgårdsplaner i Nederländerna']},
  // 2.13.0: aerial photo outside the Netherlands: Esri World Imagery through ArcGIS Location Platform (free tier 2M tiles a
  // month, pay-as-you-go off). Needs ESRI_API_KEY in config.js; without it there is no aerial photo there.
  esriImagery:{name:'Aerial photo (Esri World Imagery)',url:'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',maxZoom:19,attr:'Powered by <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a> · Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',test:'6/18/35',for:['Aerial photo in garden plans (Sweden, Norway, Finland and elsewhere)','Flygbild i trädgårdsplaner (Sverige, Norge, Finland och annat)']},
  sguSoil:{name:'Soil map (SGU)',url:'https://maps3.sgu.se/geoserver/jord/ows',layer:'jord:SE.GOV.SGU.JORD.GRUNDLAGER.25K',test:'?SERVICE=WMS&REQUEST=GetCapabilities',for:['Soil type in Pick a plant','Jordart i Välj en växt']},
  sguPerm:{name:'Soil permeability (SGU)',url:'https://api.sgu.se/oppnadata/genomslapplighet/ogc/features/v1',test:'/collections?f=json',for:['Moisture guess in Pick a plant','Fuktuppskattning i Välj en växt']}
};
const SERVICES={};
Object.keys(SERVICE_DEFAULTS).forEach(id=>{
  const o=cfg.SERVICES&&Object.prototype.hasOwnProperty.call(cfg.SERVICES,id)?cfg.SERVICES[id]:undefined;
  SERVICES[id]=o===false?Object.assign({},SERVICE_DEFAULTS[id],{off:true}):Object.assign({},SERVICE_DEFAULTS[id],o&&typeof o==='object'?o:{},{custom:!!(o&&typeof o==='object')});
});
const SVC_ST=new Map(); // id → {ok, at, msg}: the last call of this session
const svcOn=id=>!!SERVICES[id]&&!SERVICES[id].off;
const svcUrl=id=>SERVICES[id]?SERVICES[id].url:'';
function svcNote(id,ok,msg){SVC_ST.set(id,{ok,at:Date.now(),msg:msg||''})}
async function svcFetch(id,url,opts){
  if(!svcOn(id)){const e=new Error('service off');e.why='off';throw e}
  let r;try{r=await fetch(url,opts)}catch(e){svcNote(id,false,e&&e.name==='AbortError'?'timeout':'connection');throw e}
  svcNote(id,r.ok||r.type==='opaque'||(r.status>=400&&r.status<500&&r.status!==404),r.ok?'':'HTTP '+r.status);
  return r;
}
