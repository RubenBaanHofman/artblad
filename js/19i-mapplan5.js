// Artblad: Garden plan on the map, 2.15.0: places are features (bed, zone, row, block), the block kind, the one-time
// "Link your plan features" list, one plan menu, and the tape measure on the phone.
// Part 19i; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';
/* A bed, zone, planting line (row) or block on the plan and a place of the garden are ONE feature (decision 29 Nov):
   drawing one asks its name and makes the place (place.shape {plan, id}; shape.placeId), so records, microsite facts and
   the fit check all use it. Features drawn before 2.15 are offered once per garden: link to the place with the same name,
   create a new place, or skip. */
MPK.block={g:'Polygon',c:'#8a6a3e',f:.2,en:'Block',sv:'Block',nl:'Blok',key:'K'};
MP_KINDS.splice(MP_KINDS.indexOf('zone')+1,0,'block');
const MP_FEAT={bed:'bed',zone:'zone',pline:'row',block:'block'};
const mpFeatDefault=k=>{const n=MP.shapes.filter(s=>s.kind===k).length;return tr(MPK[k].en,MPK[k].sv,MPK[k].nl)+' '+n};
async function mpPlaceFor(s,name){
  const q=mpPlan(),p=q&&pjById(q.project);if(!p||!projCanEdit(p.id))return;
  const id=randHex(6),pl={id,name:String(name).trim().slice(0,60),kind:MP_FEAT[s.kind],micro:{},shape:{plan:q.id,id:s.id}};
  s.placeId=id;s.name=pl.name;mpChanged();
  await pjSaveDoc(p,{places:(p.places||[]).concat([pl])},tr('Place created: ','Plats skapad: ','Plek aangemaakt: ')+pl.name);
}
const mpAddShape0=mpAddShape;
mpAddShape=function(s){
  const before=MP.shapes.length;mpAddShape0(s);
  if(MP.shapes.length===before||!MP_FEAT[s.kind]||s.placeId||!mpCanEdit())return;
  const n=window.prompt(tr('Name of this ','Namn på ','Naam van deze ')+tr(MPK[s.kind].en,MPK[s.kind].sv,MPK[s.kind].nl).toLowerCase()+' '+tr('(it becomes a place of the garden)','(den blir en plats i trädgården)','(het wordt een plek van de tuin)'),s.name||mpFeatDefault(s.kind));
  if(n&&n.trim())mpPlaceFor(s,n);
};
// The one-time list: unlinked features of all of the garden's plans, with a same-named place when there is one.
function mpUnlinked(){
  const q=mpPlan(),p=q&&pjById(q.project);if(!p)return [];const skip=new Set(p.linkSkip||[]),ids=new Set((p.places||[]).map(x=>x.id));
  return MP.shapes.filter(s=>MP_FEAT[s.kind]&&(!s.placeId||!ids.has(s.placeId))&&!skip.has(s.id));
}
function mpLinkHTML(){
  const q=mpPlan();if(!q||!mpCanEdit()||q.status==='archived')return '';const p=pjById(q.project),list=mpUnlinked();if(!p||!list.length)return '';
  const same=s=>(p.places||[]).find(x=>s.name&&String(x.name).trim().toLowerCase()===String(s.name).trim().toLowerCase());
  return '<div class="mplink ab-card" style="border-color:var(--sky)"><p class="ab-label">'+esc(tr('Link your plan features','Koppla planens ytor','Koppel de vlakken van je plan'))+'</p><p class="ab-note">'+esc(tr('Beds, zones, rows and blocks are places of the garden. Link each once; then records and the fit check use them.','Bäddar, zoner, rader och block är platser i trädgården. Koppla var och en en gång; sedan används de av planteringar och passformen.','Bedden, zones, rijen en blokken zijn plekken van de tuin. Koppel ze één keer; daarna gebruiken aanplantingen en de passingscheck ze.'))+'</p>'+
    list.map(s=>{const m=same(s);return '<div class="ent" style="flex-wrap:wrap"><span><b>'+esc(s.name||mpK(s.kind))+'</b> · '+esc(mpK(s.kind))+'</span><span class="acts">'+
      (m?'<button type="button" class="btn sm primary" data-act="mp-link" data-id="'+esc(s.id)+'" data-place="'+esc(m.id)+'">'+esc(tr('Link to ','Koppla till ','Koppel aan ')+m.name)+'</button>':'')+
      '<button type="button" class="btn sm" data-act="mp-link-new" data-id="'+esc(s.id)+'">'+esc(tr('Create a new place','Skapa en ny plats','Nieuwe plek maken'))+'</button><button type="button" class="btn sm" data-act="mp-link-skip" data-id="'+esc(s.id)+'">'+esc(tr('Skip','Hoppa över','Overslaan'))+'</button></span></div>'}).join('')+'</div>';
}
async function mpLink(id,placeId){
  const s=MP.shapes.find(x=>x.id===id),q=mpPlan(),p=q&&pjById(q.project);if(!s||!p)return;
  if(placeId){const pl=(p.places||[]).find(x=>x.id===placeId);mpPush();s.placeId=placeId;if(pl&&!s.name)s.name=pl.name;mpChanged();
    await pjSaveDoc(p,{places:(p.places||[]).map(x=>x.id===placeId?Object.assign({},x,{shape:{plan:q.id,id:s.id},kind:x.kind&&['bed','zone','row','block','other'].indexOf(x.kind)>=0?x.kind:MP_FEAT[s.kind]}):x)},tr('Linked','Kopplad','Gekoppeld'))}
  else await mpPlaceFor(s,s.name||mpFeatDefault(s.kind));
}
async function mpLinkSkip(id){const q=mpPlan(),p=q&&pjById(q.project);if(!p)return;await pjSaveDoc(p,{linkSkip:(p.linkSkip||[]).concat([id])})}
const mpSide0=mpSide;
mpSide=function(){mpSide0();const el=$('#mpSide');if(!el||MP.sel||MP.tool==='tape')return;const h=mpLinkHTML();if(h)el.insertAdjacentHTML('afterbegin',h)};
// One plan menu (new layout): new, copy, lock, archive, delete, the 2.8 plan, print and export.
const mpTop0=mpTop;
mpTop=function(){
  mpTop0();if(typeof abNew!=='function'||!abNew())return;const el=$('#mpTop');if(!el)return;
  const btns=[...el.querySelectorAll('[data-act="mp-new"],[data-act="mp-copy"],[data-act="mp-lock"],[data-act="mp-archive"],[data-act="mp-trash"],[data-act="mp-convert"]')].filter(b=>!b.closest('form'));
  const q=mpPlan(),exp=q&&mpCanExport(q.project);if(!btns.length&&!exp)return;
  const w=document.createElement('span');w.className='ab-switch';w.innerHTML='<button type="button" class="ab-btn ab-btn-secondary" data-menu="1" data-act="mp-planmenu">'+esc(tr('Plan','Plan','Plan'))+' ▾</button><div class="ab-menu" id="mpPlanMenu" hidden></div>';
  const m=w.querySelector('.ab-menu');btns.forEach(b=>{b.className='';m.appendChild(b)});
  if(exp){const x=document.createElement('button');x.type='button';x.dataset.act='mp-exp-open';x.textContent=tr('Print and export…','Skriv ut och exportera…','Afdrukken en exporteren…');m.appendChild(x)}
  const sel=el.querySelector('.mpsel');if(sel)sel.after(w);else el.prepend(w);
};
// The phone: view, measure with the tape, log as planted.
const mpPhoneTools0=mpPhoneTools;
mpPhoneTools=function(){return mpPhoneTools0()+(mpCanEdit()?'<button type="button" class="mptool'+(MP.tool==='tape'?' on':'')+'" data-act="mp-tool" data-k="'+(MP.tool==='tape'?'select':'tape')+'">'+esc(MP.tool==='tape'?tr('Close the tape measure','Stäng måttbandet','Meetlint sluiten'):tr('Tape measure','Måttband','Meetlint'))+'</button>':'')};
const mpClick30=mpClick3;
mpClick3=function(act,a){
  if(act==='mp-link'){mpLink(a.dataset.id,a.dataset.place);return true}
  if(act==='mp-link-new'){mpLink(a.dataset.id,'');return true}
  if(act==='mp-link-skip'){mpLinkSkip(a.dataset.id);return true}
  if(act==='mp-planmenu'){const m=$('#mpPlanMenu');if(m)m.hidden=!m.hidden;return true}
  if(act==='mp-exp-open'){MP.sel='';MP.expOpen=true;mpSide();const d=$('#mpExport');if(d){d.open=true;d.scrollIntoView({block:'start'})}return true}
  return mpClick30(act,a);
};

/* Fix list (5 Dec): deleting a bed, zone, row or block on the plan also deletes the place it made (its light, moisture
   and soil go with it). When plants are recorded at that place, the app asks first; the plants stay in the garden
   without a place. A place linked to a shape of another plan is left alone. Undo brings the shape back, not the place. */
{const mc=mpClick3;mpClick3=function(act,a){
  if(act==='mp-del'&&mpCanEdit()&&MP.sel){
    const s=MP.shapes.find(x=>x.id===MP.sel),p=pjById(MP.pid);
    const pl=s&&s.placeId&&p&&(p.places||[]).find(x=>x.id===s.placeId&&(!x.shape||x.shape.id===s.id));
    if(pl){
      const n=pjPlantings(p.id).filter(r=>r.placeId===pl.id&&r.status!=='removed').length;
      if(n&&!confirm(tr('Delete the place “','Ta bort platsen ”','De plek “')+pl.name+tr('” from your garden? ','” från din trädgård? ','” uit je tuin verwijderen? ')+n+' '+(n===1?tr('plant is recorded there. It stays in your garden, without a place.','planta är noterad där. Den stannar i trädgården, utan plats.','plant staat daar genoteerd. Die blijft in je tuin, zonder plek.'):tr('plants are recorded there. They stay in your garden, without a place.','plantor är noterade där. De stannar i trädgården, utan plats.','planten staan daar genoteerd. Die blijven in je tuin, zonder plek.'))))return true;
      mpPush();MP.shapes=MP.shapes.filter(x=>x.id!==s.id);MP.sel='';mpChanged();
      pjSaveDoc(p,{places:(p.places||[]).filter(x=>x.id!==pl.id)},tr('Place deleted: ','Plats borttagen: ','Plek verwijderd: ')+pl.name);
      return true;
    }
  }
  return mc(act,a);
};}
