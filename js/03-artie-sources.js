// Artblad: Outside sources pre-filled by Artie (the bot): labels and rules.
// Part 3 of 22; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';
/* ---------- outside sources (auto-fill by Artie, the bot) ----------
   An entry with "by" (e.g. by:'wcvp') was filled in automatically from an outside source. People always win:
   source values only fill fields that no person has filled in, and differences are listed separately.
   Text fields that collect notes (habitat, sources, ...) add the source text after the people's text. */
const SRC={
  rules:{en:'Artie (rule)',url:''},gbif:{en:'GBIF',url:'https://www.gbif.org'},wikidata:{en:'Wikidata',url:'https://www.wikidata.org'},
  wcvp:{en:'WCVP (Kew)',short:'WCVP',url:'https://powo.science.kew.org'},
  usda:{en:'USDA PLANTS',short:'USDA',url:'https://plants.usda.gov'},
  ellenberg:{en:'Ellenberg values (Tichý et al. 2023)',short:'Ellenberg',url:'https://doi.org/10.5281/zenodo.7427088'},
  grin:{en:'GRIN Taxonomy',short:'GRIN',url:'https://npgsweb.ars-grin.gov/gringlobal/taxon/taxonomysearch'},
  'slu-risk':{en:'SLU Artdatabanken risk list',short:'SLU',url:'https://doi.org/10.15468/apnp2q'},
  'eu-ias':{en:'EU invasive species list',short:'EU list',url:'https://doi.org/10.15468/7sk8se'},
  // 2.17.0: facts from supplier websites, approved one by one by an admin before Artie writes them (src.rights 'private-only').
  // PUBLIC-REVIEW: supplier values are private-only (register R2, R10); never copy entries with by 'suppliers' or 'pick' to a public site or database.
  suppliers:{en:'Supplier websites (admin-checked)',short:'Suppliers',url:''},
  // 2.17.0: an admin's choice between two outside sources that differ (entry id "pick-<sid>" or "pick-<sid>--<cultivar key>").
  pick:{en:'Admin choice between sources',short:'Admin choice',url:''},
  // 2.17.4: short word lists read from Plantuse articles (licence per article, mostly CC BY-NC-SA 3.0), approved by an
  // admin in the review screen before Artie writes them. src.rights 'private-only'.
  // PUBLIC-REVIEW: Plantuse values are private-only (register R11); never copy entries with by 'plantuse' to a public site, wiki, print for sale or export for others.
  plantuse:{en:'Plantuse articles (private use only)',short:'Plantuse',url:''}
};
// Later in this list wins when two sources give a different single value (people always win over all of them).
// 2.17.4 (Ruben): Plantuse right after suppliers: it wins over shop values, the botanical sources win over it.
// 2.17.0 (Ruben): supplier values come first, so the automatic sources win and suppliers only fill gaps; a difference is
// listed, and an admin can pick the other value ('pick', last, so it wins over every source; people still win over it).
const SRC_ORDER=['suppliers','plantuse','rules','gbif','wikidata','usda','ellenberg','wcvp','grin','slu-risk','eu-ias','pick'];
// Sources that do not count as "already filled in by Artie" (the request button stays).
const SRC_NOFILL=['suppliers','plantuse','pick'];
const srcRank=b=>{const i=SRC_ORDER.indexOf(b);return i<0?SRC_ORDER.length:i};
const srcName=b=>(SRC[b]&&SRC[b].en)||String(b||'');
const srcShort=b=>(SRC[b]&&(SRC[b].short||SRC[b].en))||String(b||'');
const isSrcEnt=e=>!!(e&&e.by);
const sameVal=(a,b)=>JSON.stringify(Array.isArray(a)?a.slice().sort():a)===JSON.stringify(Array.isArray(b)?b.slice().sort():b);
// base: values merged from people's entries. Returns the combined values, which source filled what, and differences.
function addSources(base,ents,keep){
  const m=Object.assign({},base),from={},diff=[],had={};
  ents.slice().sort((a,b)=>srcRank(a.by)-srcRank(b.by)||(a.date||'').localeCompare(b.date||'')).forEach(e=>{
    Object.keys(e.fields||{}).forEach(k=>{
      const d=DEF[k],v=e.fields[k];if(!d||k==='cultivar'||!keep(k)||isEmpty(v))return;
      if(RNG_MIN[k])return; // 2.17.8: lower ends travel with their upper end
      if(RNG[k]){const mine=rngVal(e.fields,k);
        if(!isEmpty(base[k])){const b=rngVal(base,k);if(!sameVal(b,mine))diff.push({k,v:mine,by:e.by,people:true});return}
        if(had[k]&&!sameVal(had[k].v,mine))diff.push({k,v:had[k].v,by:had[k].by,people:false});
        had[k]={v:mine,by:e.by};m[k]=v;if(isRngObj(mine))m[RNG[k]]=mine.min;else delete m[RNG[k]];from[k]=[e.by];return}
      if(d.t==='frost'){const n=fcNorm(v);if(!n)return;if(!isEmpty(base[k])){if(!sameVal(fcNorm(base[k]),n))diff.push({k,v:n,by:e.by,people:true});return}
        if(had[k]&&!sameVal(had[k].v,n))diff.push({k,v:had[k].v,by:had[k].by,people:false});had[k]={v:n,by:e.by};m[k]=n;from[k]=[e.by];return}
      const tag=()=>{(from[k]=from[k]||[]);if(from[k].indexOf(e.by)<0)from[k].push(e.by)};
      if(d.t==='text'&&d.cat){const p=m[k]?m[k].split(' · '):[];if(p.indexOf(v)<0){p.push(v);m[k]=p.join(' · ');tag()}return}
      if(!isEmpty(base[k])){if(!sameVal(base[k],v)&&!NOCONF[k])diff.push({k,v,by:e.by,people:true});return}
      if(d.t==='multi'||d.t==='cal'){m[k]=[...new Set((m[k]||[]).concat(v))];if(d.t==='cal')m[k].sort((a,b)=>a-b);tag();return}
      if(had[k]&&!sameVal(had[k].v,v)&&!NOCONF[k])diff.push({k,v:had[k].v,by:had[k].by,people:false});
      had[k]={v,by:e.by};m[k]=v;from[k]=[e.by];
    });
  });
  return{m,from,diff};
}
const labOf=(d,f,v)=>{if(!d||!d.o)return String(v);const all=Array.isArray(d.o)?d.o:[].concat(...Object.values(d.o));const o=optsOf(d,f).find(x=>x.k===v)||all.find(x=>x.k===v);return o?trs(o.en,o.sv):String(v)};
const srcTitle=b=>b==='suppliers'?tr('Facts from supplier websites, each approved by an admin before Artie (bot) saved them. Other outside sources and people’s entries take priority.','Uppgifter från leverantörers webbplatser, var och en godkänd av en admin innan Artie (bot) sparade dem. Andra externa källor och personers poster går före.','Gegevens van websites van leveranciers, elk goedgekeurd door een beheerder voordat Artie (bot) ze opsloeg. Andere externe bronnen en invoer van mensen gaan voor.')
  :b==='plantuse'?tr('Word lists read from a Plantuse article, each value approved by an admin before Artie (bot) saved it. Not verified botanical data; private use only. Botanical sources and people’s entries take priority.','Ordlistor lästa ur en Plantuse-artikel, varje värde godkänt av en admin innan Artie (bot) sparade det. Inte verifierade botaniska uppgifter; endast privat bruk. Botaniska källor och personers poster går före.','Woordlijsten uit een Plantuse-artikel, elke waarde goedgekeurd door een beheerder voordat Artie (bot) ze opsloeg. Geen geverifieerde botanische gegevens; alleen privégebruik. Botanische bronnen en invoer van mensen gaan voor.')
  :b==='pick'?tr('An admin chose this value where outside sources differ. People’s entries always take priority.','En admin valde detta värde där externa källor skiljer sig. Personers poster går alltid före.','Een beheerder koos deze waarde waar externe bronnen verschillen. Invoer van mensen gaat altijd voor.')
  :tr('Filled in automatically by Artie (bot). People’s entries always take priority.','Ifyllt automatiskt av Artie (bot). Personers poster går alltid före.','Automatisch ingevuld door Artie (bot). Invoer van mensen gaat altijd voor.');
// 2.17.4: the pill also shows the licence and a private-use mark when the entry carries them (Plantuse, suppliers).
const srcRights=e=>{const x=e.src||{},p=[];if(x.licence)p.push(String(x.licence));if(x.rights==='private-only')p.push(tr('private use only','endast privat bruk','alleen privégebruik'));return p.join(' · ')};
const srcPill=e=>{const u=safeUrl((e.src&&e.src.url)||(SRC[e.by]||{}).url),r=srcRights(e);return '<span class="pill srcp" title="'+esc(srcTitle(e.by)+(r?' ('+r+')':''))+'">'+esc(tr('From ','Från ','Uit '))+(u?'<a href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(srcName(e.by))+'</a>':esc(srcName(e.by)))+(r?' <small class="srcr">'+esc(r)+'</small>':'')+'</span>'};
const artieBtn=s=>(SB&&CANW&&!s.isCv&&!s.nAuto)?'<p class="artie w-only"><button type="button" class="btn sm" data-act="artie-req" data-sid="'+esc(s.sid)+'" data-latin="'+esc(s.latin)+'">'+esc(tr('Ask Artie (bot) to pre-fill this species','Be Artie (bot) att förifylla arten','Vraag Artie (bot) deze soort vooraf in te vullen'))+'</button></p>':'';
// Split one entry into the part for the species and the part for its cultivar (if any).
const entCv=e=>cvNorm(e.fields&&e.fields.cultivar);
const pickFields=(f,keep)=>{const o={};Object.keys(f||{}).forEach(k=>{if(k!=='cultivar'&&keep(k))o[k]=f[k]});return o};
// 2.17.8: a cultivar's own upper end brings its own lower end (or none); never the species' lower end with it.
function rngOwn(m,own){Object.keys(RNG).forEach(k=>{if(isEmpty(own[k]))return;if(isEmpty(own[RNG[k]]))delete m[RNG[k]];else m[RNG[k]]=own[RNG[k]]});return m}
function derive(){
  const by=new Map();
  // 2.18.1: admin priority records (by:'prio') are not entries of their own; they steer mergeEntries.
  const PRIO=new Map();state.entries.forEach(e=>{if(e.by==='prio'&&e.sid&&e.prio&&!e.deleted_at)PRIO.set(e.id,e.prio)});
  state.entries.forEach(e=>{if(!e.sid||e.by==='prio')return;let s=by.get(e.sid);if(!s){s={sid:e.sid,entries:[],obs:[],src:[],plantings:[]};by.set(e.sid,s)}s.entries.push(e)});
  state.obs.forEach(o=>{const s=by.get(o.sid);if(s)(o.kind==='source'?s.src:s.obs).push(o)});
  (state.plantings||[]).forEach(p=>{const s=by.get(p.sid);if(s)s.plantings.push(p)});
  by.forEach(s=>{
    s.entries.sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.createdAt||0)-(b.createdAt||0));
    s.obs.sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0));
    s.src.sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0));
    // Species values: entries without a cultivar, plus the species-only fields (names, type, origin) of cultivar entries.
    const human=s.entries.filter(e=>!isSrcEnt(e)),srcE=s.entries.filter(isSrcEnt);
    const spPart=human.map(e=>entCv(e)?{id:e.id,date:e.date,fields:pickFields(e.fields,k=>SPECIES_ONLY.indexOf(k)>=0)}:{id:e.id,date:e.date,snapshot:e.snapshot,fields:pickFields(e.fields,()=>true)});
    const r=mergeEntries(spPart,PRIO.get('prio-'+s.sid));s.hm=r.m;s.conf=r.conf;
    // 2.17.0: source entries for a cultivar (suppliers write those) belong to the cultivar only, not to the species.
    const srcSp=srcE.filter(e=>!entCv(e));
    const sx=addSources(r.m,srcSp,()=>true);s.m=sx.m;s.srcOf=sx.from;s.sconf=sx.diff;s.nSrc=srcE.length;
    s.nAuto=srcE.filter(e=>SRC_NOFILL.indexOf(e.by)<0).length;
    const last=human.length?human[human.length-1]:s.entries[s.entries.length-1];
    s.latin=last.latin;s.form=s.m.type?formOf(s.m.type):(last.form||'h');
    s.created=Math.min.apply(null,s.entries.map(e=>e.createdAt||0));
    s.updated=Math.max.apply(null,s.entries.map(e=>e.updatedAt||e.createdAt||0).concat(s.obs.map(o=>o.createdAt||0)));
    s.updatedDate=[last.date||''].concat(s.obs.map(o=>o.date||'')).sort().pop();
    s.ex=s.entries.every(e=>e.ex);
    // Cultivars: from entries, and from observations, sources, plantings and comments that name one.
    const cv=new Map(),addCv=(name,e)=>{const n=cvNorm(name),k=cvKey(n);if(!k)return null;let c=cv.get(k);if(!c){c={ck:k,cv:n,ents:[]};cv.set(k,c)}if(e){c.ents.push(e);c.cv=n}return c};
    s.entries.forEach(e=>{const n=entCv(e);if(n)addCv(n,e)});
    s.obs.concat(s.src,s.plantings,(state.comments||[]).filter(c=>c.sid===s.sid)).forEach(o=>{if(o.cultivar)addCv(o.cultivar)});
    s.cvs=[...cv.values()].map(c=>{
      // People's cultivar entries first; source entries for this cultivar (2.17.0, suppliers) only fill what people left
      // empty, and come before the species' values.
      const cvH=c.ents.filter(e=>!isSrcEnt(e)),cvS=c.ents.filter(isSrcEnt);
      const own0=mergeEntries(cvH.map(e=>({id:e.id,date:e.date,snapshot:e.snapshot,fields:pickFields(e.fields,k=>SPECIES_ONLY.indexOf(k)<0)})),PRIO.get('prio-'+s.sid+'--'+c.ck));
      const cx=addSources(own0.m,cvS,k=>SPECIES_ONLY.indexOf(k)<0),own={m:cx.m,conf:own0.conf};
      const mine=x=>cvKey(x.cultivar)===c.ck;
      const srcOf={};Object.keys(s.srcOf).forEach(k=>{if(isEmpty(own.m[k]))srcOf[k]=s.srcOf[k]});Object.keys(cx.from).forEach(k=>{srcOf[k]=cx.from[k]});
      const p={sid:s.sid,ck:c.ck,cv:c.cv,ref:s.sid+'--'+c.ck,isCv:true,parent:s,latin:s.latin,form:s.form,no:s.no,ex:s.ex,
        own:own.m,conf:own.conf,srcOf,sconf:cx.diff,m:rngOwn(Object.assign({},s.m,own.m,{cultivar:c.cv}),own.m),entries:c.ents,
        obs:s.obs.filter(mine),src:s.src.filter(mine),plantings:s.plantings.filter(mine),created:s.created,updated:s.updated};
      p.updatedDate=c.ents.map(e=>e.date||'').concat(p.obs.map(o=>o.date||'')).sort().pop()||s.updatedDate;
      const po=p.obs.find(o=>o.photo);p.cover=own.m.photo||(po&&po.photo)||null;
      return p;
    }).sort((a,b)=>a.cv.localeCompare(b.cv,'sv'));
    // 2.17.3 (Ruben): a field the species leaves empty takes its cultivars' value when every cultivar that has a value
    // agrees (one cultivar is enough). Counts everywhere (fit, filters, completeness, print); shown greyed with * .
    // Cultivars do not inherit these (their m was built above from the species' own values).
    s.fromCv={};
    if(s.cvs.length){const ks=new Set();s.cvs.forEach(c=>Object.keys(c.own).forEach(k=>ks.add(k)));
      ks.forEach(k=>{if(CV_SKIP[k]||k==='sources'||SPECIES_ONLY.indexOf(k)>=0||!DEF[k]||!isEmpty(s.m[k])||RNG_MIN[k])return;
        const cv=c=>RNG[k]?rngVal(c.own,k):c.own[k];
        const has=s.cvs.filter(c=>!isEmpty(c.own[k]));if(!has.length||!has.every(c=>sameVal(cv(c),cv(has[0]))))return;
        s.m[k]=Array.isArray(has[0].own[k])?has[0].own[k].slice():has[0].own[k];s.fromCv[k]=has.map(c=>c.cv);
        if(RNG[k]){const lo=rngLo(has[0].own,k);if(lo!=null){s.m[RNG[k]]=lo;s.fromCv[RNG[k]]=s.fromCv[k]}else delete s.m[RNG[k]]}})}
    const po=s.obs.find(o=>!o.cultivar&&o.photo)||s.obs.find(o=>o.photo);
    s.cover=s.m.photo||(po&&po.photo)||(s.cvs.find(c=>c.cover)||{}).cover||null;
    s.cvs.forEach(c=>{if(!c.cover)c.cover=s.cover});
    s.ref=s.sid;
  });
  species=[...by.values()].sort((a,b)=>a.created-b.created||a.sid.localeCompare(b.sid));
  // Species numbers: fixed numbers from the database (v8). Without them, the position in the list (as before 2.5.1).
  // A species saved since the last reload may not have its number yet: it shows the next one until then.
  {let next=SPNO?Math.max(0,...SPNO.values()):0;
   species.forEach((s,i)=>{const n=SPNO?(SPNO.get(s.sid)||++next):i+1;s.no=String(n).padStart(3,'0');s.cvs.forEach(c=>c.no=s.no)})}
  bySid=by;
  // After signing in again, the species named in the address comes back (not simply the first one).
  if(!selected||!bySid.has(selected)){const h=/^#s-(.+)$/.exec(location.hash||'');if(h)setSel(decodeURIComponent(h[1]));if(!selected||!bySid.has(selected)){selected=species.length?species[0].sid:null;selCv=''}}
  if(selCv&&!(bySid.get(selected).cvs||[]).some(c=>c.ck===selCv))selCv='';
}
// A reference is a species id, or "species--cultivar" for one cultivar.
function byRef(ref){const i=String(ref||'').indexOf('--');if(i<0)return bySid.get(ref)||null;const s=bySid.get(ref.slice(0,i));return s?(s.cvs.find(c=>c.ck===ref.slice(i+2))||null):null}
function setSel(ref){ref=String(ref||'');const i=ref.indexOf('--');selected=i<0?ref:ref.slice(0,i);selCv=i<0?'':ref.slice(i+2)}
const cur=()=>{const s=selected&&bySid.get(selected);if(!s)return null;return selCv&&s.cvs.find(c=>c.ck===selCv)||s};

/* ---------- 2.17.0: an admin picks between two outside sources that differ ----------
   One entry per species or cultivar, id "pick-<sid>" or "pick-<sid>--<cultivar key>", by:'pick', ranked last among the
   sources (so it wins over them; people still win). It copies the chosen value and remembers where it came from and its
   rights, so a value taken from a supplier stays private-only. */
const pickId=s=>'pick-'+(s.isCv?s.ref:s.sid);
/* 2.18.1 (Ruben 26 Dec): "Use this value" under "Entries disagree" (admins only): saves a new entry by the admin with
   the earlier value, so it becomes the newest and is used. A range is saved as its two fields; a cultivar entry keeps
   its cultivar. Undo: move that entry to the trash (or choose the other value the same way). */
// The choice is one small record per species or cultivar: entry id 'prio-<sid>[--<cultivar key>]', by:'prio', no
// fields, prio:{field: chosen entry id}. Choosing the newest value again removes the field from it.
const prioId=s=>'prio-'+(s.isCv?s.sid+'--'+s.ck:s.sid);
async function confUse(s,k,id){
  if(!isAdmin()||!DEF[k])return;
  const rid=prioId(s),old=state.entries.find(e=>e.id===rid&&!e.deleted_at),now=Date.now();
  const c=(s.conf||[]).find(x=>x.k===k),prio=Object.assign({},old&&old.prio||{});
  if(!id||(c&&c.newest===id))delete prio[k];else prio[k]=id;
  if(!Object.keys(prio).length&&!old)return; // an empty record is kept rather than trashed, so it can be reused
  await Data.saveEntry(rid,{sid:s.sid,latin:s.latin,date:today(),form:s.form,by:'prio',fields:{},prio,...(s.isCv?{cv:s.cv}:{}),createdAt:old&&old.createdAt||now,updatedAt:now});
}
async function srcPick(s,k,by,v){
  if(!isAdmin())return;
  const id=pickId(s),old=state.entries.find(e=>e.id===id&&!e.deleted_at),now=Date.now();
  const f=Object.assign({},old&&old.fields||{}),picks=Object.assign({},old&&old.src&&old.src.picks||{});
  if(by==null){delete f[k];delete picks[k];if(RNG[k])delete f[RNG[k]]}
  else if(RNG[k]){if(isRngObj(v)){f[k]=v.max;f[RNG[k]]=v.min}else{f[k]=v;delete f[RNG[k]]}picks[k]={from:by,at:today()}} // 2.17.8: a range is two fields
  else{f[k]=v;picks[k]={from:by,at:today()}}
  if(s.isCv)f.cultivar=s.cv;
  const keys=Object.keys(f).filter(x=>x!=='cultivar');
  const priv=Object.values(picks).some(p=>p.from==='suppliers'||p.from==='plantuse');
  if(!keys.length){if(old)await Data.delEntry(id);return}
  // PUBLIC-REVIEW: a pick copies the value of the chosen source; from suppliers it stays private-only (register R10).
  await Data.saveEntry(id,{sid:s.sid,latin:s.latin,date:today(),form:s.form,by:'pick',
    src:{name:'Admin choice between sources',rights:priv?'private-only':'unknown',picks},fields:f,createdAt:old&&old.createdAt||now,updatedAt:now});
}
