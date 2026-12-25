// Artblad: Browse species (2.15.3): one page with three modes, All species · Fit a site · Filter.
// Part 21i; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';
/* HANDOFF-2.15.3 section 4. Replaces the new-layout species list and Choose (Pick a plant). Name search in every mode
   (the 21f matching: no accents, every word, Latin/en/sv/nl/family/cultivar). Fit a site: values from the primary
   garden, a place, a map point (the existing open-map look-ups: climate, SGU soil and permeability) or by hand; every
   value from a source carries a tag until changed; results grouped by abFit (21b). Filter: every filter of the old
   Species page and Pick a plant. Filters set in Filter mode also apply in Fit a site ("Also filtered by"). Cards (or a
   compact list, Ruben 5 Dec) with a selection checkbox; selecting opens the action bar. Mode, filters, sort and view
   are remembered on this device (ab.browse.*). */

const brJ=(k,d)=>{try{const v=JSON.parse(store.get(k)||'null');return v==null?d:v}catch(e){return d}};
const BR_SETS=[['light','Light','Ljus','Licht',()=>LIGHT],['layer','Layer','Skikt','Laag',()=>LAYER],['uses','Uses','Användning','Gebruik',()=>USES_ALL],['type','Type','Typ','Type',()=>TYPES_ALL],
  ['role','Role','Roll','Rol',()=>ROLE],['struct','Structure','Struktur','Structuur',()=>STRUCT],['eco','Ecosystem functions','Ekosystemfunktioner','Ecosysteemfuncties',()=>ECO_ALL],
  ['tol','Tolerates','Tål','Verdraagt',()=>TOL],['effort','Effort','Arbetsinsats','Inspanning',()=>EFFORT],['estab','Establishes','Etablering','Vestiging',()=>ESTAB]];
const BR_MAIN=['light','layer','uses','type'];
function brFDefault(){return {sets:Object.fromEntries(BR_SETS.map(a=>[a[0],[]])),caut:[],inv:'',edib:0,verdict:0,fav:false,list:'',cv:false,strict:false,wishLoose:false,ann:true,obs:false,rng:{},v:2}}
const AB_BR={mode:store.get('ab.browse.mode')||'all',q:'',sort:store.get('ab.browse.sort')||'az',view:store.get('ab.browse.view')||'',
  f:Object.assign(brFDefault(),brJ('ab.browse.f',{})),sel:new Set(),n:60,poor:false,unk:false,sheet:false,more:false,open:{},menu:false,
  site:{src:'',place:'',garden:'',vals:{},tags:{},geo:'',busy:false,note:''},limit:store.get('ab.browse.limit')!=='0',target:''};
AB_BR.f.sets=Object.assign(brFDefault().sets,AB_BR.f.sets||{});
// 2.16.3 (Ruben 9 Dec): winter is ignored for annuals by default (also for filters stored before); Fit a site sorts by
// best fit by default (its own sort, ab.browse.ssort); sheets under 35 % complete are hidden in Fit a site unless shown.
if(!brJ('ab.browse.f',{}).v){AB_BR.f.ann=true;AB_BR.f.v=2}
AB_BR.ssort=store.get('ab.browse.ssort')||'fit';AB_BR.low=store.get('ab.browse.low')==='1';
// 2.16.4: laptop panels can be hidden so the results get the width (Ruben 9 Dec). Kept per browser.
AB_BR.hide=(()=>{try{return Object.assign({side:false,wish:false},JSON.parse(store.get('ab.browse.hide')||'{}'))}catch(e){return{side:false,wish:false}}})();
function brHideSave(){store.set('ab.browse.hide',JSON.stringify(AB_BR.hide))}
// 2.17.5 (Ruben): "Clear selection" under each Hide button (laptop windows).
function brClearBtn(act){return '<button type="button" class="ab-btn ab-btn-quiet ab-pclear" data-act="'+act+'">'+esc(tr('Clear selection','Rensa urvalet','Selectie wissen'))+'</button>'}
function brHeadBtns(k,act){return '<div class="ab-pbtns">'+brHideBtn(k)+brClearBtn(act)+'</div>'}
function brHideBtn(k){return '<button type="button" class="ab-btn ab-btn-quiet ab-phide" data-act="br-hide" data-k="'+k+'" aria-label="'+esc(tr('Hide this panel','Dölj panelen','Paneel verbergen'))+'">'+esc(tr('Hide','Dölj','Verbergen'))+'</button>'}
function brWishCount(){return BR_WISH.reduce((n,k)=>n+((AB_BR.f.sets[k]||[]).length),0)+(AB_BR.f.edib?1:0)}
const brSortKey=()=>AB_BR.mode==='site'?AB_BR.ssort:AB_BR.sort;
function brSetSort(v){if(AB_BR.mode==='site')AB_BR.ssort=v;else AB_BR.sort=v==='fit'?'az':v;AB_BR.n=60;AB_BR.pos=null;brSave()}
// Fit score on the four site factors Ruben named (winter, soil, moisture, light): fits 2, partly 1, unknown 0, poor -3.
const BR_F4=['cold','soil','moist','light'],BR_FS={ok:2,edge:1,unknown:0,no:-3};
const brScore=fit=>BR_F4.reduce((t,k)=>t+(BR_FS[fit.f[k]]!=null?BR_FS[fit.f[k]]:0),0);
// Completeness bins: 75 %+ | 50-75 % | 35-50 % | under 35 % (3, 2, 1, 0).
const brBin=c=>c>=75?3:c>=50?2:c>=35?1:0;
const brSave=()=>{store.set('ab.browse.f',JSON.stringify(AB_BR.f));store.set('ab.browse.mode',AB_BR.mode);store.set('ab.browse.sort',AB_BR.sort);if(AB_BR.ssort)store.set('ab.browse.ssort',AB_BR.ssort);store.set('ab.browse.low',AB_BR.low?'1':'0');if(AB_BR.view)store.set('ab.browse.view',AB_BR.view);store.set('ab.browse.limit',AB_BR.limit?'1':'0')};
function abBrowseMode(m,silent){if(['all','site','filter'].indexOf(m)<0)m='all';if(m!==AB_BR.mode){AB_BR.n=60;AB_BR.pos=null}AB_BR.mode=m;brSave();if(!silent&&AB_VIEW==='browse')abBrowse()}
const brLab=o=>tr(o.en,o.sv);

/* ---------- filters ---------- */
// Number of filter groups that are set (favourites and list included; options not counted).
function brFCount(){const f=AB_BR.f;return BR_SETS.reduce((t,a)=>t+(f.sets[a[0]].length?1:0),0)+(f.caut.length?1:0)+(f.inv?1:0)+(f.edib?1:0)+(f.verdict?1:0)+(f.fav?1:0)+(f.list?1:0)+brRngN()}
// Within a group any ticked option counts; groups combine; "Leave out" excludes. Returns false when filtered out.
// 2.17.6 (Ruben): in Fit a site the plant wishes need a filled-in, matching value by default (no data = no match);
// "Also show species without data" in the Plant wishes window turns that off. Filter mode keeps its own option.
function brStrict(k){const f=AB_BR.f;return AB_BR.mode==='site'&&(BR_WISH.indexOf(k)>=0||k==='edib')?!f.wishLoose:f.strict}
function brPass(s){
  const f=AB_BR.f,m=s.m;
  if(f.fav&&!Fav.has(s.sid))return false;
  if(f.list){const L=listById(f.list);if(!L||(L.sids||[]).indexOf(s.sid)<0)return false}
  for(const a of BR_SETS){const S=f.sets[a[0]];if(!S.length)continue;const v=m[a[0]];if(isEmpty(v)){if(brStrict(a[0]))return false;continue}if(![].concat(v).some(k=>S.indexOf(k)>=0))return false}
  if(f.caut.length&&(m.caut||[]).some(k=>f.caut.indexOf(k)>=0))return false;
  if(f.inv){const v=m.invasive;if(!v){if(f.strict)return false}else if(v==='high'||(f.inv==='none'&&v!=='none'))return false}
  if(f.edib){const v=m.edibility;if(isEmpty(v)){if(brStrict('edib'))return false}else if(Number(v)<f.edib)return false}
  if(f.verdict){const v=m.verdict;if(!v){if(f.strict)return false}else if(v<f.verdict)return false}
  for(const k of Object.keys(RNG))if(!brRngOk(m,k))return false;
  return true;
}
/* 2.17.8 (Ruben 25 Dec): range filters for "Sow to harvest" (days) and "Planting spacing" (cm). One number = species
   whose value or range includes it; two numbers = species whose range overlaps. Species without a value stay out. */
const BR_RNG=[['sowHarvest','Sow to harvest (days)','Sådd till skörd (dagar)','Zaai tot oogst (dagen)'],['spacing','Planting spacing (cm)','Plantavstånd (cm)','Plantafstand (cm)']];
const brRngGet=k=>{const r=(AB_BR.f.rng||{})[k]||[];const n=x=>x==null||x===''||!isFinite(Number(x))?null:Number(x);return [n(r[0]),n(r[1])]};
const brRngN=()=>BR_RNG.filter(x=>brRngGet(x[0]).some(v=>v!=null)).length;
function brRngOk(m,k){
  let [a,b]=brRngGet(k);if(a==null&&b==null)return true;if(isEmpty(m[k]))return false;
  const hi=Number(m[k]),lo=rngFrom(m,k);if(!isFinite(hi))return false;
  if(a!=null&&b!=null){if(a>b)[a,b]=[b,a];return lo<=b&&hi>=a}
  const v=a!=null?a:b;return lo<=v&&v<=hi;
}
const brRngTxt=k=>{const [a,b]=brRngGet(k);return a!=null&&b!=null?numTxt(a)+'–'+numTxt(b):numTxt(a!=null?a:b)};
// Name search (21f matching), optionally also in the species' observations.
function brHit(s,q){
  if(!q)return true;const ws=spcNorm(q).split(' ').filter(Boolean);if(!ws.length)return true;
  const hay=spcNames(s.sid,s.latin).map(spcNorm).join(' | ')+(AB_BR.f.obs?' | '+(s.obs||[]).map(o=>spcNorm(o.text||'')).join(' '):'');
  return ws.every(w=>hay.indexOf(w)>=0);
}
const brRank=(s,q)=>{const n=spcNorm(q);if(!n)return 0;const nm=spcNames(s.sid,s.latin).map(spcNorm);return nm.some(x=>x.indexOf(n)===0)?0:nm.some(x=>(' '+x).indexOf(' '+n.split(' ')[0])>=0)?1:2};

/* ---------- Fit a site: the site values and where they come from ---------- */
const BR_SRC={garden:['garden','trädgård','tuin'],place:['place','plats','plek'],map:['map','karta','kaart']};
function brSiteFrom(src,place){
  const S=AB_BR.site,g=brGarden();S.src=src;S.vals={};S.tags={};
  const put=(k,v)=>{if(v!=null&&v!==''&&!(typeof v==='number'&&!isFinite(v))){S.vals[k]=v;S.tags[k]=src}};
  // 2.16.0: any of my gardens (not only the primary), with the garden's own values (light, moisture, soil, pH, winter low)
  if(src==='garden'&&g){const sp=abSpot(g);put('sun',sp.sun?abSunK(sp.sun):'');put('moist5',sp.moist5||'');put('soil',sp.soil);put('ph',sp.ph);put('low',sp.low);put('gdd',sp.gdd);put('zone',g.szone||(g.site&&g.site.szone)||'');}
  if(src==='place'){const hit=brPlaces().find(x=>x.pl.id===place);S.place=place||'';if(hit){const sp=abSpot(hit.g,hit.pl);put('sun',abSunK(sp.sun));put('moist5',sp.moist5);put('soil',sp.soil);put('ph',sp.ph);put('low',sp.low);put('gdd',sp.gdd);put('zone',hit.g.szone||'')}}
  if(src==='map'&&!S.geo){const g2=abPrimary();if(g2&&hasPt(g2))S.geo=g2.lat+', '+g2.lng}
  AB_BR.n=60;AB_BR.pos=null;
}
// Every place (bed, zone, row, block) of every garden I am in.
function brPlaces(){const out=[];abGardens().forEach(g=>(g.places||[]).forEach(pl=>out.push({g,pl})));return out}
function brSpot(){const v=AB_BR.site.vals;return {sun:v.sun||'',moist5:v.moist5?Number(v.moist5):0,soil:v.soil||'',ph:v.ph||'',low:v.low!=null&&v.low!==''?Number(v.low):null,gdd:v.gdd!=null&&v.gdd!==''?Number(v.gdd):null,szone:v.zone||'',kind:brKind()}}
// The kind of the chosen place (a greenhouse gives the long hot summer a sheet may ask for).
function brKind(){const S=AB_BR.site;if(S.src!=='place')return '';const h=brPlaces().find(x=>x.pl.id===S.place);return h?abKind(h.pl.kind):''}
// The garden used as "Site values from": the one chosen in Browse, else the primary garden.
function brGarden(){const S=AB_BR.site;return (S.garden&&pjById(S.garden))||abPrimary()}
function brSiteName(){const S=AB_BR.site,g=brGarden();if(S.src==='garden'&&g)return pjName(g.id);if(S.src==='place'){const h=brPlaces().find(x=>x.pl.id===S.place);if(h)return h.pl.name}return ''}
// Fit of one species for the site; the options adjust it (annuals: no winter; limit tests off: winter edge/no hidden).
function brFit(s,spot){
  const fit=abFit(s,spot);if(AB_BR.f.ann&&isAnnualish(s.m)&&fit.f.cold!=='unknown'){fit.f.cold='unknown';fit.why.cold=tr('ignored for annuals','bortsett från för ettåriga','genegeerd voor eenjarigen');
    const vals=['cold','heat','light','moist','soil'].map(k=>fit.f[k]);fit.overall=vals.indexOf('no')>=0?'no':vals.indexOf('edge')>=0?'edge':vals.indexOf('ok')<0?'unknown':'fits';fit.worst=['cold','heat','light','moist','soil'].find(k=>fit.f[k]===(fit.overall==='no'?'no':'edge'))}
  return fit;
}
// Map point: the existing look-ups (no new service): winter climate, SGU soil and permeability → moisture guess.
async function brFromMap(){
  const S=AB_BR.site,v=String(S.geo||'').split(',').map(x=>parseFloat(x));
  if(v.length!==2||!v.every(isFinite)){toast(tr('Give a map position: lat, long','Ange en kartposition: lat, long','Geef een kaartpositie: lat, long'),'err');return}
  S.busy=true;S.note=tr('Looking up winter climate, soil type and permeability…','Hämtar vinterklimat, jordart och genomsläpplighet…','Winterklimaat, grondsoort en doorlatendheid opzoeken…');abBrowse();
  const [lat,lng]=v,[c,s,p]=await Promise.allSettled([climBest(lat,lng),sguSoil(lat,lng),sguPerm(lat,lng)]),ok=x=>x.status==='fulfilled'&&x.value!=null;
  ['low','soil','moist5'].forEach(k=>{if(S.tags[k]==='map'){delete S.vals[k];delete S.tags[k]}});
  const got=[];if(ok(c)){S.vals.low=Math.round(c.value.t);S.tags.low='map';got.push(tr('winter low','vinterlägsta','winterminimum'))}
  const sc=ok(s)?soilClass(s.value):null;if(sc&&sc.soil.length){S.vals.soil=sc.soil[0];S.tags.soil='map';got.push(tr('soil','jord','grond'))}
  const m=moistGuess(sc,ok(p)?p.value:null);if(m!=null){S.vals.moist5=m;S.tags.moist5='map';got.push(tr('moisture (rough guess)','fukt (grov uppskattning)','vocht (ruwe schatting)'))}
  S.busy=false;S.note=got.length?tr('From the map: ','Från kartan: ','Van de kaart: ')+got.join(', ')+'. '+tr('Light is not filled in.','Ljus fylls inte i.','Licht wordt niet ingevuld.'):tr('Nothing found for this point (no connection, or no map data here).','Inget hittades för den här punkten (ingen anslutning, eller inga kartdata här).','Niets gevonden voor dit punt (geen verbinding, of geen kaartgegevens hier).');
  AB_BR.n=60;AB_BR.pos=null;abBrowse();
}

/* ---------- the list of species shown ---------- */
let BR_SHOWN=[];
function abBrShown(){return BR_SHOWN.slice()}
// 2.17.8: sort by sow to harvest or spacing uses the lower end of a range (Ruben 25 Dec); no value last.
function brRngCmp(a,b,k){const x=rngFrom(a.m,k),y=rngFrom(b.m,k);if(x==null&&y==null)return byName(a,b);if(x==null)return 1;if(y==null)return -1;return x-y||Number(a.m[k])-Number(b.m[k])||byName(a,b)}
function brCompute(){
  const mode=AB_BR.mode,q=AB_BR.q.trim(),useF=mode!=='all';
  let L=species.filter(s=>brHit(s,q)),outside=0;
  if(useF){const before=L.length;L=L.filter(brPass);outside=q?before-L.length:0}
  const so=brSortKey(),byLat=(a,b)=>String(a.latin).localeCompare(String(b.latin)),cmpS=(a,b)=>so==='fav'?(Number(Fav.has(b.sid))-Number(Fav.has(a.sid)))||byName(a,b):so==='recent'?b.updated-a.updated:so==='verdict'?(b.m.verdict||0)-(a.m.verdict||0)||byName(a,b):so==='no'?a.created-b.created:so==='latin'?byLat(a,b):so==='sowH'||so==='spc'?brRngCmp(a,b,so==='sowH'?'sowHarvest':'spacing'):byName(a,b);
  L.sort((a,b)=>q&&(so==='az'||so==='fit')?brRank(a,q)-brRank(b,q)||cmpS(a,b):cmpS(a,b));
  let groups=null,low=0,lowShown=0;
  if(mode==='site'){
    const spot=brSpot();const G={fits:[],edge:[],no:[],unknown:[]};
    L.forEach(s=>{const c=completeness(s);if(c<35){if(!AB_BR.low){low++;return}lowShown++}
      const fit=brFit(s,spot);if(!AB_BR.limit&&(fit.f.cold==='edge'||fit.f.cold==='no'))return;G[fit.overall].push({s,fit,sc:brScore(fit),bin:brBin(c)})});
    // Best fit (default): within each group, the most of winter, soil, moisture and light that fit first, then the
    // more complete sheets (in bins), then the name. Other sorts keep their order inside the groups.
    if(so==='fit')Object.keys(G).forEach(k=>G[k].sort((a,b)=>b.sc-a.sc||b.bin-a.bin||(q?brRank(a.s,q)-brRank(b.s,q):0)||byName(a.s,b.s)));
    groups=G;L=G.fits.concat(G.edge,G.no,G.unknown).map(x=>x.s);
  }
  BR_SHOWN=L;return {L,groups,outside,low,lowShown};
}

/* ---------- pictograms (5 Dec: shade = cloud; moisture 2 and 4 drawn) ---------- */
const brTrack=c=>'<span class="ab-bcomp" title="'+esc(tr('How complete the fact sheet is','Hur ifyllt faktabladet är','Hoe volledig de fiche is'))+'"><span class="ab-btrack ab-bt-'+(c>=80?'hi':c>=60?'mid':'lo')+'"><i style="width:'+c+'%"></i></span>'+c+'%</span>';
const brPic=(k,t,sz)=>PIC[k]?'<svg class="pic" width="'+(sz||20)+'" height="'+(sz||20)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="'+esc(t)+'">'+PIC[k]+'</svg>':'';
const BR_MOIST=[['1','Dry','Torr','Droog'],['2','Rather dry','Ganska torr','Vrij droog'],['3','Fresh','Frisk','Fris'],['4','Rather wet','Ganska blöt','Vrij nat'],['5','Wet','Blöt','Nat']];
function brStrip(s){
  const m=s.m,parts=[];
  const L=(m.light||[]).map(k=>brPic('light:'+k,tr('Light','Ljus','Licht')+': '+brLab(LIGHT.find(o=>o.k===k)||{en:k,sv:k}),18)).join('');if(L)parts.push(L);
  if(m.moist)parts.push(brPic('moist:'+Math.max(1,Math.min(5,Math.round(m.moist))),tr('Moisture','Fukt','Vocht')+' '+m.moist+'/5',18));
  const Y=(m.layer||[]).slice(0,2).map(k=>brPic('layer:'+k,tr('Layer','Skikt','Laag')+': '+brLab(LAYER.find(o=>o.k===k)||{en:k,sv:k}),18)).join('');if(Y)parts.push(Y);
  return '<span class="ab-bstrip">'+parts.join('<i class="ab-bdiv" aria-hidden="true"></i>')+'</span>';
}
function brEvLine(s){
  const e=abEv(s.sid),n=e&&e.gardens||0;
  if(!n)return '<span class="ab-bev">'+esc(tr('No garden records yet','Inga trädgårdsnoteringar än','Nog geen tuinnotities'))+'</span>';
  if(n<3)return '<span class="ab-bev ab-bev-early">'+abIcon('warn',14)+esc(tr('Early evidence · ','Tidiga tecken · ','Eerste aanwijzing · ')+n+' '+(n===1?tr('garden','trädgård','tuin'):tr('gardens','trädgårdar','tuinen')))+'</span>';
  return '<span class="ab-bev">'+esc(tr('Grown in ','Odlad i ','Gekweekt in ')+n+' '+tr('gardens','trädgårdar','tuinen'))+'</span>';
}
const BR_FAC=[['cold','W','Winter','Vinter','Winter'],['heat','Su','Summer','Sommar','Zomer'],['light','L','Light','Ljus','Licht'],['moist','M','Moisture','Fukt','Vocht'],['soil','So','Soil','Jord','Grond']];
function brFitBoxes(fit,place){
  const st={ok:['ok',tr('fits','passar','past')],edge:['edge',tr('warning','varning','waarschuwing')],no:['no',tr('poor','dåligt','slecht')],unknown:['unk',tr('unknown','okänt','onbekend')]};
  const boxes=BR_FAC.map(a=>{const v=st[fit.f[a[0]]||'unknown'];return '<span class="ab-fbox ab-fbox-'+v[0]+'" title="'+esc(tr(a[2],a[3],a[4])+': '+v[1])+'"><span aria-hidden="true">'+a[1]+'</span><span class="sr">'+esc(tr(a[2],a[3],a[4])+': '+v[1])+'</span></span>'}).join('');
  const pill=fit.overall==='fits'?tr('Fits ','Passar ','Past bij ')+(place||tr('this site','den här platsen','deze plek')):fit.worst?(tr(BR_FAC.find(a=>a[0]===fit.worst)[2],BR_FAC.find(a=>a[0]===fit.worst)[3],BR_FAC.find(a=>a[0]===fit.worst)[4])+': '+(fit.why[fit.worst]||'')):tr('Not enough data','För lite data','Te weinig gegevens');
  const tone=fit.overall==='fits'?'forest':fit.overall==='edge'?'amber':fit.overall==='no'?'lingon':'neutral';
  return '<span class="ab-fboxes">'+boxes+'</span>'+abChip(pill,tone,{cls:'ab-bpill'});
}
function brCard(s,fit,o){
  o=o||{};const att=o.attr||'data-brsel',cm=commonName(s)||s.m.en||s.m.sv||'',other=state.lang==='en'?(s.m.sv||''):(s.m.en||''),on=o.on!=null?o.on:AB_BR.sel.has(s.sid),c=completeness(s);
  return '<article class="ab-bcard'+(on?' on':'')+'"><div class="ab-bph" style="--c:'+FCOL[s.form]+'"><a href="#s-'+esc(s.ref||s.sid)+'" tabindex="-1" aria-hidden="true">'+phInner(s,1)+'</a>'+
      '<label class="ab-bsel"><input type="checkbox" '+att+'="'+esc(s.sid)+'"'+(on?' checked':'')+' aria-label="'+esc(tr('Select ','Välj ','Selecteer ')+(cm||s.latin))+'"></label>'+starBtn(s.sid)+'</div>'+
    '<a class="ab-bbody" href="#s-'+esc(s.ref||s.sid)+'"><b class="ab-bname">'+esc(cm||s.latin)+'</b><span class="ab-blat"><i>'+esc(s.latin)+'</i>'+(other&&other!==cm?' · '+esc(other):'')+'</span>'+brSyn(s)+
      (fit?'<span class="ab-bfit">'+brFitBoxes(fit,brSiteName())+'</span>':'')+brEvLine(s)+
      '<span class="ab-bfoot">'+brStrip(s)+brTrack(c)+'</span></a></article>';
}
const brSyn=s=>{const x=AB_BR.q&&synHit(s,AB_BR.q);return x?'<span class="ab-bsyn">'+esc(tr('synonym: ','synonym: ','synoniem: ')+x)+'</span>':''};
function brRow(s,fit,o){
  o=o||{};const att=o.attr||'data-brsel',cm=commonName(s)||s.m.en||s.m.sv||'',other=state.lang==='en'?(s.m.sv||''):(s.m.en||''),on=o.on!=null?o.on:AB_BR.sel.has(s.sid);
  return '<div class="ab-brow'+(on?' on':'')+'"><div class="ab-rsw" style="--c:'+FCOL[s.form]+'"><a href="#s-'+esc(s.ref||s.sid)+'" tabindex="-1" aria-hidden="true">'+phInner(s,1)+'</a><label class="ab-rsel"><input type="checkbox" '+att+'="'+esc(s.sid)+'"'+(on?' checked':'')+' aria-label="'+esc(tr('Select ','Välj ','Selecteer ')+(cm||s.latin))+'"></label></div>'+
    '<a class="ab-rbody" href="#s-'+esc(s.ref||s.sid)+'"><b>'+esc(cm||s.latin)+'</b><span class="ab-blat"><i>'+esc(s.latin)+'</i>'+(other&&other!==cm?' · '+esc(other):'')+'</span>'+brSyn(s)+(fit?'<span class="ab-rfit">'+abFitBadge(fit)+'</span>':'')+brStrip(s)+'</a>'+
    '<div class="ab-rend">'+starBtn(s.sid)+brTrack(completeness(s))+'</div></div>';
}

/* ---------- panels ---------- */
const brChip=(lab,on,attrs,pic)=>'<button type="button" class="ab-chip'+(pic?' ab-pchip':'')+'" aria-pressed="'+(on?'true':'false')+'"'+attrs+'>'+(pic||'')+'<span>'+esc(lab)+'</span></button>';
function brFilterGroup(a,open){
  const f=AB_BR.f,S=f.sets[a[0]],opts=a[4]();
  const pk=k=>a[0]==='light'?'light:'+k:a[0]==='layer'?'layer:'+k:a[0]==='uses'&&PIC['uses:'+k]?'uses:'+k:'';
  const chips=opts.map(o=>brChip(brLab(o),S.indexOf(o.k)>=0,' data-brf="'+a[0]+'" data-v="'+esc(o.k)+'"',pk(o.k)?brPic(pk(o.k),'',18):'')).join('');
  const hint=a[0]==='type'?'<p class="ab-note">'+esc(tr('Woody: tree, shrub, climber, subshrub · herbaceous: the rest','Vedartade: träd, buske, klätterväxt, halvbuske · örtartade: resten','Houtig: boom, struik, klimplant, halfstruik · kruidachtig: de rest'))+'</p>':'';
  if(open)return '<div class="ab-fgrp"><p class="ab-label">'+esc(tr(a[1],a[2],a[3]))+'</p><div class="ab-wrap">'+chips+'</div>'+hint+'</div>';
  const isOpen=!!AB_BR.open[a[0]];
  return '<div class="ab-fgrp ab-fold"><button type="button" class="ab-foldbtn" data-act="br-fold" data-k="'+a[0]+'" aria-expanded="'+isOpen+'"><span>'+esc(tr(a[1],a[2],a[3]))+'</span>'+(S.length?'<b class="ab-count">'+S.length+'</b>':'')+'<span aria-hidden="true">'+(isOpen?'▴':'▾')+'</span></button>'+(isOpen?'<div class="ab-wrap">'+chips+'</div>'+hint:'')+'</div>';
}
function brFold(k,title,n,inner){const isOpen=!!AB_BR.open[k];return '<div class="ab-fgrp ab-fold"><button type="button" class="ab-foldbtn" data-act="br-fold" data-k="'+k+'" aria-expanded="'+isOpen+'"><span>'+esc(title)+'</span>'+(n?'<b class="ab-count">'+n+'</b>':'')+'<span aria-hidden="true">'+(isOpen?'▴':'▾')+'</span></button>'+(isOpen?inner:'')+'</div>'}
function brFilterPanel(){
  const f=AB_BR.f,sel=(id,opts,val)=>'<select data-brsel2="'+id+'">'+opts.map(o=>'<option value="'+esc(o[0])+'"'+(String(val)===String(o[0])?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select>';
  const opt=(k,lab)=>'<label class="ab-opt"><input type="checkbox" data-bropt="'+k+'"'+(f[k]?' checked':'')+'> <span>'+esc(lab)+'</span></label>';
  const ls=(state.lists||[]).slice().sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  let h='<div class="ab-fpanel"><div class="ab-frow">'+brChip('★ '+tr('Only my favourites','Bara mina favoriter','Alleen mijn favorieten'),f.fav,' data-act="br-fav"')+'<button type="button" class="ab-btn ab-btn-quiet" data-act="br-clear">'+esc(tr('Clear all','Rensa allt','Alles wissen'))+'</button></div>';
  h+=BR_SETS.filter(a=>BR_MAIN.indexOf(a[0])>=0).map(a=>brFilterGroup(a,true)).join('');
  const moreN=BR_SETS.filter(a=>BR_MAIN.indexOf(a[0])<0&&f.sets[a[0]].length).length+(f.caut.length?1:0)+(f.inv?1:0)+(f.edib?1:0)+(f.verdict?1:0)+(f.list?1:0)+brRngN();
  h+='<button type="button" class="ab-morefilters" data-act="br-more" aria-expanded="'+AB_BR.more+'">'+esc(tr('More filters','Fler filter','Meer filters'))+(moreN?' <b class="ab-count">'+moreN+'</b>':'')+' <span aria-hidden="true">'+(AB_BR.more?'▴':'▾')+'</span></button>';
  if(AB_BR.more){
    h+=BR_SETS.filter(a=>BR_MAIN.indexOf(a[0])<0).map(a=>brFilterGroup(a,false)).join('');
    h+=brFold('caut',tr('Leave out species with','Uteslut arter med','Laat soorten weg met'),f.caut.length,'<div class="ab-wrap">'+CAUT.map(o=>brChip(brLab(o),f.caut.indexOf(o.k)>=0,' data-brcaut="'+o.k+'"')).join('')+'</div>');
    h+=brFold('inv',tr('Invasive risk (Sweden)','Invasionsrisk (Sverige)','Invasierisico (Zweden)'),f.inv?1:0,sel('inv',[['',tr('Any','Alla','Alle')],['nohigh',tr('Leave out high risk','Uteslut hög risk','Hoog risico weglaten')],['none',tr('Only species with no risk','Bara arter utan risk','Alleen soorten zonder risico')]],f.inv));
    h+=brFold('edib',tr('Edibility at least','Ätlighet minst','Eetbaarheid minstens'),f.edib?1:0,sel('edib',[[0,tr('Any','Alla','Alle')]].concat([1,2,3,4,5].map(v=>[v,v+' / 5'])),f.edib));
    h+=brFold('verdict',tr('Use it? at least','Använda? minst','Gebruiken? minstens'),f.verdict?1:0,sel('verdict',[[0,tr('Any','Alla','Alle')]].concat([2,3,4,5].map(v=>[v,v+' / 5'])),f.verdict));
    h+=BR_RNG.map(x=>{const [a,b]=brRngGet(x[0]),bx=(i,v,ph)=>'<input type="number" inputmode="decimal" min="0" step="any" data-brrng="'+x[0]+'" data-end="'+i+'" value="'+(v==null?'':v)+'" placeholder="'+esc(ph)+'" aria-label="'+esc(tr(x[1],x[2],x[3])+': '+ph)+'">';
      return brFold('rng-'+x[0],tr(x[1],x[2],x[3]),a!=null||b!=null?1:0,'<div class="ab-rngf">'+bx(0,a,tr('from','från','van'))+'<span aria-hidden="true">–</span>'+bx(1,b,tr('to','till','tot'))+'</div><p class="ab-note">'+esc(tr('One number: species whose value or range includes it. Two numbers: ranges that overlap. Species without a value are left out.','Ett tal: arter vars värde eller intervall omfattar det. Två tal: intervall som överlappar. Arter utan värde utelämnas.','Eén getal: soorten waarvan de waarde of het bereik het omvat. Twee getallen: bereiken die overlappen. Soorten zonder waarde vallen weg.'))+'</p>')}).join('');
    h+=brFold('list',tr('From list','Från lista','Uit lijst'),f.list?1:0,sel('list',[['',tr('All species','Alla arter','Alle soorten')]].concat(ls.map(l=>[l.id,(l.name||'–')+' ('+(l.sids||[]).length+')'])),f.list));
    h+=brFold('opts',tr('Options','Alternativ','Opties'),0,'<div class="ab-optcol">'+opt('cv',tr('Show cultivars under each species','Visa sorter under varje art','Cultivars onder elke soort tonen'))+opt('strict',tr('Hide species without data for these filters','Dölj arter som saknar uppgifter för dessa filter','Soorten zonder gegevens voor deze filters verbergen'))+
      opt('ann',tr('Ignore growing zones for annuals','Bortse från odlingszoner för ettåriga','Groeizones negeren voor eenjarigen'))+opt('obs',tr('Include observations in the search','Sök även i observationer','Ook in waarnemingen zoeken'))+'</div>');
  }
  return h+'</div>';
}
function brSitePanel(){
  const S=AB_BR.site,g=brGarden(),v=S.vals,tag=k=>S.tags[k]?'<span class="ab-stag">· '+esc(tr(BR_SRC[S.tags[k]][0],BR_SRC[S.tags[k]][1],BR_SRC[S.tags[k]][2]))+'</span>':'';
  const src=[g?['garden',pjName(g.id)]:null,brPlaces().length?['place',tr('A place','En plats','Een plek')]:null,['map',tr('Map point','Kartpunkt','Kaartpunt')],['hand',tr('By hand','För hand','Met de hand')]].filter(Boolean);
  const prim=abPrimary(),srcLine=S.src==='garden'&&g?tr('From ','Från ','Uit ')+pjName(g.id)+(prim&&prim.id===g.id?' ('+tr('primary garden','huvudträdgård','hoofdtuin')+')':'')+'. '+tr('Change any value to override it.','Ändra ett värde för att ersätta det.','Wijzig een waarde om hem te vervangen.')
    :S.src==='place'?tr('From the place you choose. Change any value to override it.','Från platsen du väljer. Ändra ett värde för att ersätta det.','Uit de plek die je kiest. Wijzig een waarde om hem te vervangen.')
    :S.src==='map'?tr('Values from open maps for a point. Light is not filled in.','Värden från öppna kartor för en punkt. Ljus fylls inte i.','Waarden uit open kaarten voor een punt. Licht wordt niet ingevuld.'):tr('Fill in what you know about the spot.','Fyll i det du vet om platsen.','Vul in wat je over de plek weet.');
  let h='<div class="ab-fpanel"><p class="ab-label">'+esc(tr('Site values from','Platsvärden från','Plekgegevens uit'))+'</p><div class="ab-wrap">'+src.map(o=>brChip(o[1],S.src===o[0],' data-brsrc="'+o[0]+'"')).join('')+'</div><p class="ab-note">'+esc(srcLine)+'</p>';
  if(S.src==='garden'&&abGardens().length>1)h+='<label class="ab-field">'+esc(tr('Garden','Trädgård','Tuin'))+'<select data-brgarden>'+abGardens().map(x=>'<option value="'+esc(x.id)+'"'+(g&&g.id===x.id?' selected':'')+'>'+esc(pjName(x.id))+'</option>').join('')+'</select></label>';
  if(S.src==='place')h+='<label class="ab-field">'+esc(tr('Place','Plats','Plek'))+'<select data-brplace><option value="">–</option>'+brPlaces().map(x=>'<option value="'+esc(x.pl.id)+'"'+(S.place===x.pl.id?' selected':'')+'>'+esc(x.pl.name+' · '+pjName(x.g.id))+'</option>').join('')+'</select></label>';
  if(S.src==='map')h+='<div class="ab-brmap" id="abBrMap" role="application" aria-label="'+esc(tr('Tap the map to choose a point','Tryck på kartan för att välja en punkt','Tik op de kaart om een punt te kiezen'))+'"></div><label class="ab-field">'+esc(tr('Map position (lat, long)','Kartposition (lat, long)','Kaartpositie (lat, long)'))+'<input data-brgeo inputmode="decimal" value="'+esc(S.geo||'')+'"></label>'+
    '<div class="acts">'+abBtn(tr('Here','Här','Hier'),{act:'br-here'})+abBtn(tr('Fill in from the map','Fyll i från kartan','Invullen vanuit de kaart'),{act:'br-mapfill',v:'primary',disabled:S.busy})+'</div>'+(S.note?'<p class="ab-note">'+esc(S.note)+'</p>':'');
  h+='<div class="ab-fgrp"><p class="ab-label">'+esc(tr('Light','Ljus','Licht'))+'</p><div class="ab-wrap">'+LIGHT.map(o=>brChip(brLab(o),v.sun===o.k,' data-brval="sun" data-v="'+o.k+'"',brPic('light:'+o.k,'',18))+(v.sun===o.k?tag('sun'):'')).join('')+'</div></div>';
  h+='<div class="ab-fgrp"><p class="ab-label">'+esc(tr('Moisture','Fukt','Vocht'))+'</p><p class="ab-note">'+esc(tr('5 steps, from dry to wet','5 steg, från torrt till blött','5 stappen, van droog tot nat'))+'</p><div class="ab-wrap">'+BR_MOIST.map(o=>brChip(tr(o[1],o[2],o[3]),Number(v.moist5)===Number(o[0]),' data-brval="moist5" data-v="'+o[0]+'"',brPic('moist:'+o[0],'',18))+(Number(v.moist5)===Number(o[0])?tag('moist5'):'')).join('')+'</div></div>';
  h+='<div class="ab-fgrp"><p class="ab-label">'+esc(tr('Soil','Jord','Grond'))+'</p><div class="ab-wrap">'+SOIL.map(o=>brChip(brLab(o),v.soil===o.k,' data-brval="soil" data-v="'+o.k+'"')+(v.soil===o.k?tag('soil'):'')).join('')+'</div>'+
    '<div class="ab-wrap">'+[['acid',tr('Acid','Sur','Zuur')],['neutral',tr('Neutral','Neutral','Neutraal')],['alkaline',tr('Alkaline','Basisk','Basisch')]].map(o=>brChip('pH: '+o[1],v.ph===o[0],' data-brval="ph" data-v="'+o[0]+'"')+(v.ph===o[0]?tag('ph'):'')).join('')+'</div></div>';
  h+='<div class="ab-fgrp"><p class="ab-label">'+esc(tr('Climate','Klimat','Klimaat'))+'</p><div class="ab-climate"><label class="ab-field">'+esc(tr('Growing zone','Odlingszon','Groeizone'))+' '+tag('zone')+'<input data-brnum="zone" value="'+esc(v.zone!=null?v.zone:'')+'" inputmode="text"></label>'+
    '<label class="ab-field">'+esc(tr('Lowest winter (°C)','Lägsta vintertemperatur (°C)','Laagste wintertemperatuur (°C)'))+' '+tag('low')+'<input data-brnum="low" type="number" step="1" value="'+esc(v.low!=null?v.low:'')+'"></label></div>'+
    (v.gdd?'<p class="ab-note">'+esc(tr('Summer: heat sum ','Sommar: värmesumma ','Zomer: warmtesom ')+Math.round(v.gdd)+' °C·d, '+tr('compared with neighbour gardens','jämförd med närliggande trädgårdar','vergeleken met tuinen in de buurt'))+'</p>':'')+
    (v.low==null||v.low===''?'<p class="ab-note">'+esc(tr('Give the lowest winter temperature to compare winter hardiness.','Ange lägsta vintertemperatur för att jämföra härdighet.','Geef de laagste wintertemperatuur om de winterhardheid te vergelijken.'))+'</p>':'')+'</div>';
  h+='<div class="ab-fgrp"><p class="ab-label">'+esc(tr('Options','Alternativ','Opties'))+'</p><div class="ab-optcol">'+
    '<label class="ab-opt"><input type="checkbox" data-act="br-limit"'+(AB_BR.limit?' checked':'')+'> <span>'+esc(tr('Show limit tests (up to 3 °C colder)','Visa gränstester (upp till 3 °C kallare)','Grenstesten tonen (tot 3 °C kouder)'))+'</span></label>'+
    '<label class="ab-opt"><input type="checkbox" data-bropt="ann"'+(AB_BR.f.ann?' checked':'')+'> <span>'+esc(tr('Ignore winter for annuals','Bortse från vintern för ettåriga','Winter negeren voor eenjarigen'))+'</span></label>'+
    '<label class="ab-opt"><input type="checkbox" data-act="br-low"'+(AB_BR.low?' checked':'')+'> <span>'+esc(tr('Show species with sheets under 35 % complete','Visa arter med blad som är under 35 % ifyllda','Soorten tonen met bladen onder 35 % ingevuld'))+'</span></label>'+
    '<label class="ab-opt"><input type="checkbox" data-bropt="cv"'+(AB_BR.f.cv?' checked':'')+'> <span>'+esc(tr('Show cultivars under each species','Visa sorter under varje art','Cultivars onder elke soort tonen'))+'</span></label></div>'+
    '<button type="button" class="ab-btn ab-btn-quiet" data-act="br-mode" data-k="filter">'+esc(tr('Add plant filters','Lägg till växtfilter','Plantfilters toevoegen'))+' ›</button></div>';
  return h+'</div>';
}
/* 2.16.3 (Ruben 9 Dec): "Plant wishes", the second window beside "Your site" in Fit a site on a laptop: the most used
   plant filters for placement (layer), functions (role, ecosystem functions) and edibility (edible parts, edibility at
   least). Same filters as Filter mode, so they show as "Also filtered by" chips and carry over between modes. */
const BR_WISH=['layer','role','eco','uses'];
function brWishPanel(){
  const f=AB_BR.f,n=BR_WISH.filter(k=>f.sets[k].length).length+(f.edib?1:0);
  let h='<div class="ab-fpanel">';
  // 2.17.6 (Ruben): order Layer, Edible and other uses, Edibility at least, Ecosystem functions, Role.
  h+=BR_SETS.filter(a=>a[0]==='layer').map(a=>brFilterGroup(a,true)).join('');
  h+=BR_SETS.filter(a=>a[0]==='uses').map(a=>brFilterGroup(Object.assign(a.slice(),{1:'Edible and other uses',2:'Ätligt och annan användning',3:'Eetbaar en ander gebruik'}),true)).join('');
  h+='<div class="ab-fgrp"><p class="ab-label">'+esc(tr('Edibility at least','Ätlighet minst','Eetbaarheid minstens'))+'</p><select data-brsel2="edib">'+[[0,tr('Any','Alla','Alle')]].concat([1,2,3,4,5].map(v=>[v,v+' / 5'])).map(o=>'<option value="'+o[0]+'"'+(String(f.edib)===String(o[0])?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></div>';
  h+=BR_SETS.filter(a=>a[0]==='eco').map(a=>brFilterGroup(a,true)).join('');
  h+=BR_SETS.filter(a=>a[0]==='role').map(a=>brFilterGroup(a,true)).join('');
  h+='<label class="ab-opt"><input type="checkbox" data-bropt="wishLoose"'+(f.wishLoose?' checked':'')+'> <span>'+esc(tr('Also show species without data for a wish','Visa även arter utan uppgift för ett önskemål','Ook soorten zonder gegevens voor een wens tonen'))+'</span></label>';
  if(n)h+='<button type="button" class="ab-btn ab-btn-quiet" data-act="br-wclear">'+esc(tr('Clear plant wishes','Rensa växtönskemål','Plantwensen wissen'))+' ('+n+')</button>';
  return h+'</div>';
}
// The chips of active filters above the results (each removable).
function brActiveChips(){
  const f=AB_BR.f,out=[];
  BR_SETS.forEach(a=>f.sets[a[0]].forEach(k=>{const o=a[4]().find(x=>x.k===k);out.push(['f',a[0],k,o?brLab(o):k])}));
  f.caut.forEach(k=>{const o=CAUT.find(x=>x.k===k);out.push(['caut','',k,tr('Not: ','Inte: ','Niet: ')+(o?brLab(o):k)])});
  if(f.fav)out.push(['fav','','',tr('Favourites','Favoriter','Favorieten')]);
  if(f.list){const L=listById(f.list);out.push(['list','','',tr('List: ','Lista: ','Lijst: ')+(L?L.name:'')])}
  if(f.inv)out.push(['inv','','',tr('Invasive risk','Invasionsrisk','Invasierisico')]);if(f.edib)out.push(['edib','','',tr('Edibility ≥ ','Ätlighet ≥ ','Eetbaarheid ≥ ')+f.edib]);if(f.verdict)out.push(['verdict','','',tr('Use it? ≥ ','Använda? ≥ ','Gebruiken? ≥ ')+f.verdict]);
  BR_RNG.forEach(x=>{if(brRngGet(x[0]).some(v=>v!=null))out.push(['rng',x[0],'',tr(x[1],x[2],x[3]).replace(/ \(.*\)$/,'')+': '+brRngTxt(x[0])+(x[0]==='spacing'?' cm':' '+tr('days','dagar','dagen'))])});
  return out;
}
const brActiveHTML=lead=>{const A=brActiveChips();if(!A.length)return '';return '<div class="ab-active"><span class="ab-note">'+esc(lead)+'</span> '+A.map(x=>'<button type="button" class="ab-chip ab-xchip" data-act="br-rm" data-t="'+x[0]+'" data-g="'+esc(x[1])+'" data-v="'+esc(x[2])+'" aria-label="'+esc(tr('Remove filter ','Ta bort filtret ','Filter verwijderen ')+x[3])+'">'+esc(x[3])+' ✕</button>').join('')+' <button type="button" class="ab-btn ab-btn-quiet" data-act="br-mode" data-k="filter">'+esc(tr('Edit filters','Ändra filter','Filters bewerken'))+'</button></div>'};

/* ---------- the page ---------- */
function abBrowse(){
  const box=$('#abBrowse');if(!box||!abNew())return;
  const mode=AB_BR.mode,lap=abLaptop(),g=abPrimary();
  if(mode==='site'&&!AB_BR.site.src)brSiteFrom(g?'garden':'map');
  const {L,groups,outside,low,lowShown}=brCompute(),so=brSortKey(),fc=brFCount(),sn=brSiteName(),view=AB_BR.view||(lap?'cards':'list');
  const seg=abSeg([['all',tr('All species','Alla arter','Alle soorten')],['site',tr('Fit a site','Passa en plats','Past bij een plek')],['filter',tr('Filter','Filtrera','Filteren')]],mode,'data-brmode');
  const search='<label class="ab-search"><span class="sr">'+esc(tr('Search by name','Sök på namn','Zoeken op naam'))+'</span>'+abIcon('browse',18)+'<input type="search" id="abBrQ" value="'+esc(AB_BR.q)+'" placeholder="'+esc(tr('Name in Swedish, English or Latin','Namn på svenska, engelska eller latin','Naam in het Nederlands, Engels of Latijn'))+'" aria-describedby="abBrQh" autocomplete="off" enterkeyhint="search"><span id="abBrQh" class="sr">'+esc(tr('Latin, English, Swedish or Dutch; no accents needed','Latin, svenska, engelska eller nederländska; accenter behövs inte','Latijn, Nederlands, Engels of Zweeds; accenten zijn niet nodig'))+'</span></label>';
  const menuX=lap?'':'<button type="button" role="menuitemradio" aria-checked="'+(view==='cards')+'" data-brview="cards">'+esc(tr('Show as cards','Visa som kort','Toon als kaarten'))+'</button><button type="button" role="menuitemradio" aria-checked="'+(view==='list')+'" data-brview="list">'+esc(tr('Show as list','Visa som lista','Toon als lijst'))+'</button>'+
    (mode==='site'?[['fav','★ '+tr('Sort: favourites first','Sortera: favoriter först','Sorteren: favorieten eerst')]]:[]).concat([['latin',tr('Sort: Latin name','Sortera: latinskt namn','Sorteren: Latijnse naam')],['recent',tr('Sort: recent','Sortera: senast','Sorteren: recent')],['verdict',tr('Sort: Use it?','Sortera: Använda?','Sorteren: Gebruiken?')],['sowH',tr('Sort: sow to harvest, shortest first','Sortera: sådd till skörd, kortast först','Sorteren: zaai tot oogst, kortst eerst')],['spc',tr('Sort: spacing, smallest first','Sortera: plantavstånd, minst först','Sorteren: plantafstand, kleinst eerst')],['no',tr('Sort: number','Sortera: nummer','Sorteren: nummer')]]).map(o=>'<button type="button" role="menuitemradio" aria-checked="'+(so===o[0])+'" data-brsort="'+o[0]+'">'+esc(o[1])+'</button>').join('');
  const sortSel='<span class="ab-sort">'+(lap?'<span class="ab-sortlab">'+esc(tr('Sort','Sortera','Sorteren'))+'</span>':'')+(mode==='site'?brChip(tr('Best fit','Bäst passning','Beste match'),so==='fit',' data-brsort="fit" title="'+esc(tr('Winter, soil, moisture and light that fit first, then the most complete sheets','Vinter, jord, fukt och ljus som passar först, sedan de mest ifyllda bladen','Winter, grond, vocht en licht die passen eerst, dan de meest ingevulde bladen'))+'"'):'')+brChip(tr('A–Z','A–Ö','A–Z'),so==='az',' data-brsort="az"')+(lap||mode!=='site'?brChip('★ '+tr('Favourites','Favoriter','Favorieten'),so==='fav',' data-brsort="fav"'):'')+
    (lap?'<select data-brsortsel aria-label="'+esc(tr('Sort','Sortera','Sorteren'))+'"><option value="">'+esc(tr('More…','Mer…','Meer…'))+'</option>'+[['latin',tr('Latin name','Latinskt namn','Latijnse naam')],['recent',tr('Recent','Senast','Recent')],['verdict',tr('Use it?','Använda?','Gebruiken?')],['sowH',tr('Sow to harvest','Sådd till skörd','Zaai tot oogst')],['spc',tr('Spacing','Plantavstånd','Plantafstand')],['no',tr('No.','Nr','Nr.')]].map(o=>'<option value="'+o[0]+'"'+(so===o[0]?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select>'+
    abSeg([['cards',tr('Cards','Kort','Kaarten')],['list',tr('List','Lista','Lijst')]],view,'data-brview'):'')+
    '<span class="ab-bmenuw"><button type="button" class="ab-btn ab-btn-quiet ab-iconbtn" data-act="br-menu" aria-haspopup="menu" aria-expanded="'+AB_BR.menu+'" aria-label="'+esc(tr('Print, export, calendar','Skriv ut, exportera, kalender','Afdrukken, exporteren, kalender'))+'">'+abIcon('dots',20)+'</button>'+
    '<span class="ab-menu ab-bmenu" role="menu"'+(AB_BR.menu?'':' hidden')+'>'+menuX+'<button type="button" role="menuitem" data-act="br-print">'+esc(tr('Print all shown','Skriv ut alla som visas','Alle getoonde afdrukken'))+' ('+L.length+')</button><button type="button" role="menuitem" data-act="br-exp-sheets">'+esc(tr('Export all shown: sheets (.html)','Exportera alla som visas: blad (.html)','Alle getoonde exporteren: fiches (.html)'))+'</button>'+
    '<button type="button" role="menuitem" data-act="br-exp-csv">'+esc(tr('Export all shown: CSV','Exportera alla som visas: CSV','Alle getoonde exporteren: CSV'))+'</button><button type="button" role="menuitem" data-act="br-exp-json">'+esc(tr('Export all shown: JSON','Exportera alla som visas: JSON','Alle getoonde exporteren: JSON'))+'</button>'+
    '<button type="button" role="menuitem" data-act="br-cal">'+esc(tr('Calendar of the species shown','Kalender för arterna som visas','Kalender van de getoonde soorten'))+'</button>'+(isAdmin()&&species.some(s=>s.ex)?'<button type="button" role="menuitem" data-act="remove-examples">'+esc(tr('Remove examples','Ta bort exempel','Voorbeelden verwijderen'))+'</button>':'')+'</span></span></span>';
  const heading=mode==='site'?(sn?tr('Fits ','Passar ','Past bij ')+sn:tr('Fits this site','Passar den här platsen','Past bij deze plek')):mode==='filter'?tr('Filtered species','Filtrerade arter','Gefilterde soorten'):tr('All species','Alla arter','Alle soorten');
  let notes='';
  if(mode==='all'&&fc)notes+='<p class="ab-note">'+esc(fc+' '+(fc===1?tr('filter set, not used in All species','filter valt, används inte i Alla arter','filter ingesteld, niet gebruikt bij Alle soorten'):tr('filters set, not used in All species','filter valda, används inte i Alla arter','filters ingesteld, niet gebruikt bij Alle soorten')))+' · <button type="button" class="ab-linkbtn" data-act="br-mode" data-k="filter">'+esc(tr('use them','använd dem','gebruiken'))+'</button></p>';
  if(mode==='site'){const known=Object.keys(AB_BR.site.vals).filter(k=>AB_BR.site.vals[k]!==''&&AB_BR.site.vals[k]!=null).length;if(known<3)notes+='<p class="ab-note">'+esc(tr('Few site values are known, so most species show “Not enough data”. Add light, moisture, soil and the lowest winter temperature under ','Få platsvärden är kända, så de flesta arter visar ”För lite data”. Lägg till ljus, fukt, jord och lägsta vintertemperatur under ','Weinig plekgegevens zijn bekend, dus de meeste soorten tonen “Te weinig gegevens”. Voeg licht, vocht, grond en de laagste wintertemperatuur toe onder ')+(lap?tr('Your site.','Din plats.','Jouw plek.'):tr('Site.','Plats.','Plek.')))+'</p>'}
  if(mode==='site'&&low)notes+='<p class="ab-note ab-lownote">'+esc(low+' '+(low===1?tr('species with a sheet under 35 % complete is not shown','art med ett blad under 35 % ifyllt visas inte','soort met een blad onder 35 % ingevuld wordt niet getoond'):tr('species with sheets under 35 % complete are not shown','arter med blad under 35 % ifyllda visas inte','soorten met bladen onder 35 % ingevuld worden niet getoond')))+' · <button type="button" class="ab-linkbtn" data-act="br-lowshow">'+esc(tr('Show them','Visa dem','Toon ze'))+'</button></p>';
  // 2.17.5: once shown, thin sheets can be hidden again from the same place.
  if(mode==='site'&&AB_BR.low&&lowShown)notes+='<p class="ab-note ab-lownote">'+esc(lowShown+' '+(lowShown===1?tr('species with a sheet under 35 % complete is shown','art med ett blad under 35 % ifyllt visas','soort met een blad onder 35 % ingevuld wordt getoond'):tr('species with sheets under 35 % complete are shown','arter med blad under 35 % ifyllda visas','soorten met bladen onder 35 % ingevuld worden getoond')))+' · <button type="button" class="ab-linkbtn" data-act="br-lowhide">'+esc(tr('Hide them','Dölj dem','Verberg ze'))+'</button></p>';
  if(mode==='site'&&L.length)notes+='<p class="ab-note ab-legend">'+esc(tr('Card footer: light · moisture · layer, and how complete the fact sheet is.','Kortets fot: ljus · fukt · skikt, och hur ifyllt faktabladet är.','Onderaan de kaart: licht · vocht · laag, en hoe volledig de fiche is.'))+'<br>'+esc(tr('Fit letters: W winter, Su summer, L light, M moisture, So soil.','Bokstäverna: W vinter, Su sommar, L ljus, M fukt, So jord.','Letters: W winter, Su zomer, L licht, M vocht, So grond.'))+'</p>';
  if(mode==='site')notes+=brActiveHTML(tr('Also filtered by:','Även filtrerat på:','Ook gefilterd op:'));
  if(mode==='filter')notes+=brActiveHTML(tr('Filters:','Filter:','Filters:'));
  if(outside>0)notes+='<p class="ab-note">'+esc(outside+' '+tr('more matches outside your filters','fler träffar utanför dina filter','meer treffers buiten je filters'))+' · <button type="button" class="ab-linkbtn" data-act="br-clear">'+esc(tr('clear filters','rensa filter','filters wissen'))+'</button></p>';
  if(AB_BR.target){const T=listById(AB_BR.target);if(T)notes='<p class="ab-banner2">'+esc(tr('Choosing species for ','Väljer arter till ','Soorten kiezen voor ')+T.name)+' · <button type="button" class="ab-linkbtn" data-act="br-target-off">'+esc(tr('stop','sluta','stoppen'))+'</button></p>'+notes}
  // results
  const card=view==='list'?brRow:brCard,wrapC=view==='list'?'ab-blist':'ab-bgrid'+(lap&&(mode==='all'||AB_BR.hide.side&&(mode!=='site'||AB_BR.hide.wish))?' ab-bgrid4':'');
  let res='';const fitOf=new Map();if(groups)Object.values(groups).forEach(G=>G.forEach(x=>fitOf.set(x.s.sid,x.fit)));
  const cvBlock=s=>AB_BR.f.cv&&(s.cvs||[]).length?'<div class="ab-bcvs">'+s.cvs.map(c=>'<a class="ab-chip" href="#s-'+esc(c.ref)+'">'+esc(cvQ(c.cv))+'</a>').join('')+'</div>':'';
  const render=arr=>arr.map(s=>card(s,fitOf.get(s.sid))+cvBlock(s)).join('');
  if(!loaded)res='<p class="ab-note">'+esc(tr('Loading species…','Laddar arter…','Soorten laden…'))+'</p>';
  else if(!L.length)res='<div class="ab-empty"><p>'+esc(tr('No species match.','Inga arter matchar.','Geen soorten gevonden.'))+'</p></div>';
  else if(groups){
    let budget=AB_BR.n;const take=arr=>{const t=arr.slice(0,Math.max(0,budget));budget-=t.length;return t};
    const grp=(k,title,arr,fold)=>{if(!arr.length)return '';const open=!fold||(k==='no'?AB_BR.poor:AB_BR.unk);
      return '<section class="ab-bgroup"><h3 class="ab-bgh">'+esc(title)+' <span class="ab-note">'+arr.length+'</span></h3>'+(open?'<div class="'+wrapC+'">'+render(take(arr.map(x=>x.s)))+'</div>':'<button type="button" class="ab-btn ab-btn-secondary" data-act="br-unfold" data-k="'+k+'">'+esc(k==='no'?tr('Show ','Visa ','Toon ')+arr.length+' '+tr('poor fits (for limit tests)','som passar dåligt (för gränstester)','slecht passende (voor grenstesten)'):tr('Show ','Visa ','Toon ')+arr.length+' '+tr('without enough data','utan tillräckliga data','zonder genoeg gegevens'))+'</button>')+'</section>'};
    res=grp('fits',tr('Good matches','Bra matchningar','Goede treffers'),groups.fits)+grp('edge',tr('Partly fits','Passar delvis','Past deels'),groups.edge)+grp('no',tr('Poor fits: limit tests','Passar dåligt: gränstester','Past slecht: grenstesten'),groups.no,true)+grp('unknown',tr('Not enough data','För lite data','Te weinig gegevens'),groups.unknown,true);
  }else res='<div class="'+wrapC+'">'+render(L.slice(0,AB_BR.n))+'</div>';
  const more=!groups&&L.length>AB_BR.n||groups&&AB_BR.n<L.length?'<div id="abBrMore" class="ab-brmore"></div>':'';
  // panel (laptop: left; phone: bottom sheet)
  const panel=mode==='site'?brSitePanel():mode==='filter'?brFilterPanel():'';
  const phoneBtn=mode==='all'?'':'<button type="button" class="ab-fpill" data-act="br-sheet"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg><span>'+esc(mode==='site'?tr('Site','Plats','Plek')+(sn?' · '+sn:''):tr('Filters','Filter','Filters')+(fc?' · '+fc:''))+'</span></button>';
  const top=lap?'<div class="ab-brtop">'+abHead(abW('browse'))+seg+search+'</div>':abHead(abW('browse'))+seg+search+'<div class="ab-brbar">'+phoneBtn+sortSel+'</div>';
  const results='<div class="ab-brres"><div class="ab-bhrow"><h2 class="ab-bh">'+esc(heading)+' <span class="ab-note">'+L.length+'</span></h2>'+(lap?sortSel:'')+'</div>'+notes+res+more+'</div>';
  const keepFocus=document.activeElement&&document.activeElement.id==='abBrQ',pos=keepFocus?document.activeElement.selectionStart:0;
  const wishOn=lap&&mode==='site',wish=wishOn&&!AB_BR.hide.wish?'<section class="ab-brpanel" aria-label="'+esc(tr('Plant wishes','Växtönskemål','Plantwensen'))+'"><div class="ab-phead"><h2 class="ab-ptitle">'+esc(tr('Plant wishes','Växtönskemål','Plantwensen'))+'</h2>'+brHeadBtns('wish','br-wclear')+'</div><p class="ab-note" style="margin-top:0">'+esc(tr('Where it goes, what it should do, what you want to eat.','Var den ska stå, vad den ska göra, vad du vill äta.','Waar hij komt, wat hij moet doen, wat je wilt eten.'))+'</p>'+brWishPanel()+'</section>':'';
  const sideT=mode==='site'?tr('Your site','Din plats','Jouw plek'):tr('Filters','Filter','Filters'),sideOn=lap&&panel&&!AB_BR.hide.side;
  // hidden panels come back from a row of buttons above the results
  let shows='';
  if(lap&&panel&&AB_BR.hide.side)shows+='<button type="button" class="ab-chip ab-pshow" data-act="br-show" data-k="side">'+esc(tr('Show ','Visa ','Toon ')+sideT.toLowerCase()+(mode==='site'&&sn?' · '+sn:mode==='filter'&&fc?' · '+fc:''))+'</button>';
  if(wishOn&&AB_BR.hide.wish){const wn=brWishCount();shows+='<button type="button" class="ab-chip ab-pshow" data-act="br-show" data-k="wish">'+esc(tr('Show plant wishes','Visa växtönskemål','Toon plantwensen')+(wn?' · '+wn:''))+'</button>'}
  const results2=shows?results.replace('<div class="ab-brres">','<div class="ab-brres"><div class="ab-pshows">'+shows+'</div>'):results;
  const ncol=(sideOn?1:0)+(wish?1:0);
  box.innerHTML=top+(ncol?'<div class="ab-brcols'+(ncol===2?' ab-brcols3':'')+'">'+(sideOn?'<div class="ab-brside"><section class="ab-brpanel" aria-label="'+esc(sideT)+'"><div class="ab-phead"><h2 class="ab-ptitle">'+esc(sideT)+'</h2>'+brHeadBtns('side',mode==='site'?'br-sclear':'br-clear')+'</div>'+panel+'</section></div>':'')+(wish?'<div class="ab-brside ab-brwish">'+wish+'</div>':'')+results2+'</div>':results2)+
    (!lap&&panel&&AB_BR.sheet?'<div class="ab-scrim ab-brscrim" data-brscrim><div class="ab-sheet ab-brsheet" role="dialog" aria-modal="true" aria-label="'+esc(mode==='site'?tr('Your site','Din plats','Jouw plek'):tr('Filters','Filter','Filters'))+'"><div class="ab-sheethead"><b>'+esc(mode==='site'?tr('Your site','Din plats','Jouw plek'):tr('Filters','Filter','Filters'))+'</b>'+abBtn(tr('Show ','Visa ','Toon ')+L.length,{act:'br-sheet-close',v:'primary'})+'</div>'+panel+'</div></div>':'')+brBar();
  if(keepFocus){const q=$('#abBrQ');q.focus();try{q.setSelectionRange(pos,pos)}catch(e){}}
  brObserve();if(mode==='site'&&AB_BR.site.src==='map')brMapMount();
}
// More cards while scrolling (60 at a time).
let BR_IO=null;
function brObserve(){const m=$('#abBrMore');if(BR_IO)BR_IO.disconnect();if(!m||!('IntersectionObserver' in window))return;BR_IO=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)){AB_BR.n+=60;abBrowse()}},{rootMargin:'400px'});BR_IO.observe(m)}
// The small map for "Map point": tap to choose.
let BR_MAP=null;
function brMapMount(){
  const el=$('#abBrMap');if(!el)return;
  loadLeaflet().then(()=>{if(!document.body.contains(el))return;if(BR_MAP){BR_MAP.remove();BR_MAP=null}
    const v=String(AB_BR.site.geo||'').split(',').map(Number),has=v.length===2&&v.every(isFinite);
    BR_MAP=L.map(el,{zoomControl:true,attributionControl:true}).setView(has?v:[62,16],has?13:4);
    if(svcOn('tiles'))L.tileLayer(svcUrl('tiles'),{maxZoom:19,attribution:SERVICES.tiles.attr||''}).addTo(BR_MAP);
    let mk=has?L.marker(v).addTo(BR_MAP):null;
    BR_MAP.on('click',e=>{AB_BR.site.geo=e.latlng.lat.toFixed(5)+', '+e.latlng.lng.toFixed(5);const i=$('[data-brgeo]');if(i)i.value=AB_BR.site.geo;if(mk)mk.setLatLng(e.latlng);else mk=L.marker(e.latlng).addTo(BR_MAP)});
  }).catch(()=>{el.innerHTML='<p class="ab-note">'+esc(tr('Map not available offline','Kartan är inte tillgänglig offline','Kaart niet beschikbaar offline'))+'</p>'});
}

/* ---------- selection and the action bar ---------- */
function brBar(){
  const n=AB_BR.sel.size;if(!n)return '';const lap=abLaptop();
  const T=AB_BR.target&&listById(AB_BR.target);
  const acts=lap?[[T?'br-totarget':'br-cmp',T?tr('Add to ','Lägg till i ','Toevoegen aan ')+T.name:tr('Compare','Jämför','Vergelijken')],[T?'br-cmp':'br-addlist',T?tr('Compare','Jämför','Vergelijken'):tr('Add to list','Lägg till i lista','Aan lijst toevoegen')],['br-plant',tr('Plant in a garden','Plantera i en trädgård','In een tuin planten')],['br-printsel',tr('Print','Skriv ut','Afdrukken')],['br-expsel',tr('Export','Exportera','Exporteren')+' ▾']]
    :[[T?'br-totarget':'br-cmp',T?tr('Add to ','Lägg till i ','Toevoegen aan ')+T.name:tr('Compare','Jämför','Vergelijken')],[T?'br-cmp':'br-addlist',T?tr('Compare','Jämför','Vergelijken'):tr('Add to list','Lägg till i lista','Aan lijst toevoegen')],['br-barmore',tr('More','Mer','Meer')+' ▾']];
  return '<div class="ab-abar" role="region" aria-label="'+esc(tr('Selection','Urval','Selectie'))+'"><b>'+n+' '+esc(tr('selected','valda','geselecteerd'))+'</b>'+acts.map((a,i)=>'<button type="button" class="ab-abtn'+(i===0?' ab-abtn-p':'')+'" data-act="'+a[0]+'">'+esc(a[1])+'</button>').join('')+
    '<span class="ab-menu ab-abmenu" role="menu" hidden>'+(lap?'':'<button type="button" role="menuitem" data-act="br-plant">'+esc(tr('Plant in a garden','Plantera i en trädgård','In een tuin planten'))+'</button><button type="button" role="menuitem" data-act="br-printsel">'+esc(tr('Print','Skriv ut','Afdrukken'))+'</button>')+
      '<button type="button" role="menuitem" data-act="br-exp1" data-k="sheets">'+esc(tr('Export: sheets (.html)','Exportera: blad (.html)','Exporteren: fiches (.html)'))+'</button><button type="button" role="menuitem" data-act="br-exp1" data-k="csv">'+esc(tr('Export: CSV','Exportera: CSV','Exporteren: CSV'))+'</button><button type="button" role="menuitem" data-act="br-exp1" data-k="json">'+esc(tr('Export: JSON','Exportera: JSON','Exporteren: JSON'))+'</button></span>'+
    '<button type="button" class="ab-abtn ab-abx" data-act="br-selclear" aria-label="'+esc(tr('Clear the selection','Rensa urvalet','Selectie wissen'))+'">✕</button></div>';
}
const brSelList=()=>[...AB_BR.sel].map(sid=>bySid.get(sid)).filter(Boolean);
// Add the selected species to a list: choose a list (or a new one).
async function brAddToList(lid,sids){
  if(!sids.length)return;
  if(lid==='__new'){const name=prompt(tr('Name of the new list','Namn på den nya listan','Naam van de nieuwe lijst'),tr('New list','Ny lista','Nieuwe lijst'));if(!name)return;
    const id=await Data.saveRow('lists',null,{name:name.trim(),description:'',sids:sids.slice(),items:{},visibility:'private',createdAt:Date.now()});toast(tr('List made','Listan skapad','Lijst gemaakt'));AB_BR.sel.clear();location.hash='l-'+id;return}
  const Lx=listById(lid);if(!Lx)return;const doc=Object.assign({},Lx);delete doc.id;doc.sids=[...new Set((Lx.sids||[]).concat(sids))];doc.items=Object.assign({},Lx.items||{});sids.forEach(s=>{if(!doc.items[s])doc.items[s]={addedAt:today()}});
  try{await Data.saveRow('lists',lid,doc);toast(tr('Added to ','Tillagda i ','Toegevoegd aan ')+Lx.name);AB_BR.sel.clear();abBrowse()}catch(e){toast(errMsg(e),'err')}
}
function brListPicker(){
  const mine=(state.lists||[]).filter(l=>canEdit(l.id)).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  const box=document.createElement('div');box.className='ab-scrim';box.id='abBrPick';
  box.innerHTML='<div class="ab-sheet" role="dialog" aria-modal="true" aria-labelledby="abBrPickH"><h2 id="abBrPickH">'+esc(tr('Add to list','Lägg till i lista','Aan lijst toevoegen'))+'</h2><div class="ab-list">'+mine.map(l=>'<button type="button" class="ab-row" data-act="br-pickl" data-id="'+esc(l.id)+'"><span class="ab-row-main"><span class="ab-row-title">'+esc(l.name)+'</span><span class="ab-row-meta">'+(l.sids||[]).length+' '+esc(tr('species','arter','soorten'))+'</span></span></button>').join('')+
    '<button type="button" class="ab-row" data-act="br-pickl" data-id="__new"><span class="ab-row-main"><span class="ab-row-title">+ '+esc(tr('New list','Ny lista','Nieuwe lijst'))+'</span></span></button></div><div class="acts">'+abBtn(tr('Cancel','Avbryt','Annuleren'),{act:'br-pickx'})+'</div></div>';
  document.body.appendChild(box);
}

// Printing and downloading sheets is for contributors (as on the old Species page).
const brMayPrint=()=>{if(SB&&!CANW){toast(tr('Printing and downloading sheets is for contributors.','Utskrift och nedladdning av blad är för bidragsgivare.','Afdrukken en downloaden van fiches is voor bijdragers.'),'err');return false}return true};
/* ---------- events ---------- */
document.addEventListener('click',e=>{
  if(e.target&&e.target.matches&&e.target.matches('[data-brscrim]')){AB_BR.sheet=false;abBrowse();return}
  if(!abNew())return;const a=e.target.closest&&e.target.closest('[data-act],[data-brmode],[data-brf],[data-brsrc],[data-brval],[data-brcaut],[data-brsort],[data-brview]');if(!a)return;
  if(!a.closest('#abBrowse,#abBrPick,.ab-abar'))return;
  const act=a.dataset.act;
  if(a.dataset.brmode){abBrowseMode(a.dataset.brmode);return}
  if(a.dataset.brf){const S=AB_BR.f.sets[a.dataset.brf],v=a.dataset.v,i=S.indexOf(v);if(i>=0)S.splice(i,1);else S.push(v);AB_BR.n=60;AB_BR.pos=null;brSave();abBrowse();return}
  if(a.dataset.brcaut){const S=AB_BR.f.caut,v=a.dataset.brcaut,i=S.indexOf(v);if(i>=0)S.splice(i,1);else S.push(v);brSave();abBrowse();return}
  if(a.dataset.brsrc){const k=a.dataset.brsrc;if(k==='place'&&!AB_BR.site.place){const p=brPlaces()[0];brSiteFrom('place',p?p.pl.id:'')}else brSiteFrom(k,AB_BR.site.place);abBrowse();return}
  if(a.dataset.brval){const k=a.dataset.brval,v=a.dataset.v,S=AB_BR.site;if(String(S.vals[k])===String(v)){delete S.vals[k]}else S.vals[k]=k==='moist5'?Number(v):v;delete S.tags[k];AB_BR.n=60;AB_BR.pos=null;abBrowse();return}
  if(a.dataset.brsort){brSetSort(a.dataset.brsort);AB_BR.menu=false;abBrowse();return}
  if(a.dataset.brview){AB_BR.view=a.dataset.brview;AB_BR.menu=false;brSave();abBrowse();return}
  if(!act)return;
  if(act==='br-mode'){AB_BR.sheet=false;abBrowseMode(a.dataset.k);return}
  if(act==='br-fav'){AB_BR.f.fav=!AB_BR.f.fav;brSave();abBrowse();return}
  if(act==='br-clear'){const keep={cv:AB_BR.f.cv,ann:AB_BR.f.ann,obs:AB_BR.f.obs,strict:AB_BR.f.strict,wishLoose:AB_BR.f.wishLoose};AB_BR.f=Object.assign(brFDefault(),keep);brSave();abBrowse();return}
  if(act==='br-rm'){const t=a.dataset.t,f=AB_BR.f;if(t==='f'){const S=f.sets[a.dataset.g],i=S.indexOf(a.dataset.v);if(i>=0)S.splice(i,1)}else if(t==='caut'){f.caut=f.caut.filter(k=>k!==a.dataset.v)}else if(t==='fav')f.fav=false;else if(t==='list')f.list='';else if(t==='inv')f.inv='';else if(t==='edib')f.edib=0;else if(t==='verdict')f.verdict=0;else if(t==='rng'){f.rng=Object.assign({},f.rng);delete f.rng[a.dataset.g]}brSave();abBrowse();return}
  if(act==='br-more'){AB_BR.more=!AB_BR.more;abBrowse();return}
  if(act==='br-fold'){AB_BR.open[a.dataset.k]=!AB_BR.open[a.dataset.k];abBrowse();return}
  if(act==='br-unfold'){if(a.dataset.k==='no')AB_BR.poor=true;else AB_BR.unk=true;abBrowse();return}
  if(act==='br-lowshow'){AB_BR.low=true;AB_BR.n=60;AB_BR.pos=null;brSave();abBrowse();return}
  if(act==='br-hide'||act==='br-show'){AB_BR.hide[a.dataset.k]=act==='br-hide';brHideSave();abBrowse();return}
  if(act==='br-sclear'){AB_BR.site.vals={};AB_BR.site.tags={};AB_BR.n=60;AB_BR.pos=null;abBrowse();return}
  if(act==='br-lowhide'){AB_BR.low=false;AB_BR.n=60;AB_BR.pos=null;brSave();abBrowse();return}
  if(act==='br-wclear'){BR_WISH.forEach(k=>{AB_BR.f.sets[k]=[]});AB_BR.f.edib=0;AB_BR.n=60;AB_BR.pos=null;brSave();abBrowse();return}
  if(act==='br-sheet'){AB_BR.sheet=true;abBrowse();setTimeout(()=>{const b=document.querySelector('.ab-brsheet .ab-sheethead button');if(b)b.focus()},30);return}
  if(act==='br-sheet-close'){AB_BR.sheet=false;abBrowse();return}
  if(act==='br-menu'){AB_BR.menu=!AB_BR.menu;const m=a.parentNode.querySelector('.ab-bmenu');if(m)m.hidden=!AB_BR.menu;a.setAttribute('aria-expanded',AB_BR.menu);return}
  if(act==='br-print'){AB_BR.menu=false;if(brMayPrint())printSheets(abBrShown());return}
  if(act==='br-exp-sheets'){AB_BR.menu=false;if(brMayPrint())exportSheets(abBrShown(),'species_'+today());return}
  if(act==='br-exp-csv'){AB_BR.menu=false;exportCsv(abBrShown());return}
  if(act==='br-exp-json'){AB_BR.menu=false;exportJson(abBrShown());return}
  if(act==='br-cal'){AB_BR.menu=false;calState.set='browse';location.hash='calendar';return}
  if(act==='br-here'){if(!navigator.geolocation)return;navigator.geolocation.getCurrentPosition(p=>{AB_BR.site.geo=p.coords.latitude.toFixed(5)+', '+p.coords.longitude.toFixed(5);abBrowse()},()=>toast(tr('No position','Ingen position','Geen positie'),'err'),{timeout:10000});return}
  if(act==='br-mapfill'){brFromMap();return}
  if(act==='br-selclear'){AB_BR.sel.clear();abBrowse();return}
  if(act==='br-cmp'){const s=brSelList().map(x=>x.sid).slice(0,CMP_MAX);cmp.length=0;s.forEach(x=>cmp.push(x));saveCmp();if(AB_BR.sel.size>CMP_MAX)toast(tr('Compare shows at most ','Jämför visar högst ','Vergelijken toont hoogstens ')+CMP_MAX,'');location.hash='compare';return}
  if(act==='br-addlist'){if(!SB||!CANW){toast(tr('Lists are for contributors.','Listor är för bidragsgivare.','Lijsten zijn voor bijdragers.'),'err');return}brListPicker();return}
  if(act==='br-pickl'){const id=a.dataset.id;const p=$('#abBrPick');if(p)p.remove();brAddToList(id,brSelList().map(x=>x.sid));return}
  if(act==='br-pickx'){const p=$('#abBrPick');if(p)p.remove();return}
  if(act==='br-totarget'){brAddToList(AB_BR.target,brSelList().map(x=>x.sid));return}
  if(act==='br-target-off'){AB_BR.target='';abBrowse();return}
  if(act==='br-plant'){const s=brSelList()[0];if(!s)return;if(AB_BR.sel.size>1)toast(tr('One planting at a time: starting with ','En plantering i taget: börjar med ','Eén aanplant tegelijk: eerst ')+(commonName(s)||s.latin),'');location.hash='plantings';setTimeout(()=>plFormOpen(null,s.sid,''),50);return}
  if(act==='br-printsel'){if(brMayPrint())printSheets(brSelList());return}
  if(act==='br-expsel'||act==='br-barmore'){const m=a.parentNode.querySelector('.ab-abmenu');if(m)m.hidden=!m.hidden;return}
  if(act==='br-exp1'){const L=brSelList(),k=a.dataset.k;if(k==='sheets'){if(brMayPrint())exportSheets(L,'species_'+today())}else if(k==='csv')exportCsv(L);else exportJson(L);return}
});
document.addEventListener('change',e=>{
  if(!abNew())return;const t=e.target;if(!t.closest||!t.closest('#abBrowse'))return;
  if(t.dataset.brsel){const sid=t.dataset.brsel;if(t.checked)AB_BR.sel.add(sid);else AB_BR.sel.delete(sid);abBrowse();return}
  if(t.dataset.bropt){AB_BR.f[t.dataset.bropt]=t.checked;brSave();abBrowse();return}
  if(t.dataset.act==='br-limit'){AB_BR.limit=t.checked;brSave();abBrowse();return}
  if(t.dataset.brrng){const k=t.dataset.brrng,i=Number(t.dataset.end),f=AB_BR.f;f.rng=Object.assign({},f.rng);const r=(f.rng[k]||[null,null]).slice();const v=t.value.trim().replace(',','.');r[i]=v===''||!isFinite(Number(v))?null:Number(v);if(r[0]==null&&r[1]==null)delete f.rng[k];else f.rng[k]=r;AB_BR.n=60;AB_BR.pos=null;brSave();abBrowse();return}
  if(t.dataset.brsel2){const k=t.dataset.brsel2;AB_BR.f[k]=k==='edib'||k==='verdict'?Number(t.value):t.value;brSave();abBrowse();return}
  if(t.hasAttribute('data-brsortsel')){if(t.value){brSetSort(t.value);abBrowse()}return}
  if(t.dataset.act==='br-low'){AB_BR.low=t.checked;AB_BR.n=60;AB_BR.pos=null;brSave();abBrowse();return}
  if(t.hasAttribute('data-brplace')){brSiteFrom('place',t.value);abBrowse();return}
  if(t.hasAttribute('data-brgarden')){AB_BR.site.garden=t.value;brSiteFrom('garden');abBrowse();return}
  if(t.dataset.brnum){const k=t.dataset.brnum,v=t.value.trim();if(v==='')delete AB_BR.site.vals[k];else AB_BR.site.vals[k]=k==='low'?Number(v.replace(',','.')):v;delete AB_BR.site.tags[k];abBrowse();return}
  if(t.hasAttribute('data-brgeo')){AB_BR.site.geo=t.value.trim();return}
});
let BR_QT=0;
document.addEventListener('input',e=>{if(e.target&&e.target.id==='abBrQ'){AB_BR.q=e.target.value;AB_BR.n=60;AB_BR.pos=null;clearTimeout(BR_QT);BR_QT=setTimeout(abBrowse,120)}});

// Phone filter/site sheet (fix 6 Dec): Escape closes it; focus moves into it when it opens.
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&AB_BR.sheet&&document.querySelector('.ab-brscrim')){AB_BR.sheet=false;abBrowse()}});

/* 2.16.1 (Ruben 9 Dec): coming back to Browse lands where you left it. While Browse is shown, the first card or row
   at the top of the screen is remembered (with how many cards were drawn). Returning from a species page (or any other
   screen) draws at least as many cards again and scrolls that card back to the same height. Changing the mode, a
   filter, the site or the search forgets the place (the list is a different one then). */
let BR_RAF=0,BR_HOLD=false;
function brMark(){BR_RAF=0;if(BR_HOLD||AB_VIEW!=='browse'||AB_BR.sheet)return;const box=document.getElementById('abBrowse');if(!box||box.offsetParent===null)return;
  const top=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh'))||0;
  const items=box.querySelectorAll('.ab-bcard,.ab-brow');let hit=null;
  for(const el of items){const r=el.getBoundingClientRect();if(r.bottom>top+8){hit=el;break}}
  const inp=hit&&hit.querySelector('[data-brsel]');
  AB_BR.pos={y:scrollY,n:AB_BR.n,sid:inp?inp.getAttribute('data-brsel'):'',off:hit?hit.getBoundingClientRect().top:0};
}
addEventListener('scroll',()=>{if(AB_VIEW==='browse'&&!BR_RAF)BR_RAF=requestAnimationFrame(brMark)},{passive:true});
function brRestore(){const P=AB_BR.pos;if(!P||!P.y){BR_HOLD=false;return}
  if(AB_BR.n<P.n){AB_BR.n=P.n;abBrowse()}
  const go=()=>{const inp=P.sid&&document.querySelector('#abBrowse [data-brsel="'+(window.CSS&&CSS.escape?CSS.escape(P.sid):P.sid)+'"]');
    const el=inp&&inp.closest('.ab-bcard,.ab-brow');
    if(el)window.scrollTo(0,el.getBoundingClientRect().top+scrollY-P.off);else window.scrollTo(0,P.y)};
  go();requestAnimationFrame(()=>{go();requestAnimationFrame(()=>{BR_HOLD=false})});
}
{const s1=abShown;abShown=function(v){if(v==='browse'&&abNew())BR_HOLD=true;s1(v);if(v==='browse'&&abNew())setTimeout(brRestore,0)}}
