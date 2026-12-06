// Artblad: My lists (2.15.3): all lists I can see, with who sees each list (private, garden, everyone), a list page
// with cards or a table (quantity, intended place, note, planted), and the selection actions.
// Part 21j; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';
/* HANDOFF-2.15.3 section 5. Visibility is the v22 column (lists.visibility); without v22 a list shows as before:
   linked to a garden = Garden, not linked = Everyone. Per-item data lives in the list document: data.items =
   {<sid>: {qty, place, note, addedAt}} next to data.sids (order and membership). "Planted" is computed in the browser:
   a planting record of that species in the linked garden (any of my gardens when not linked) made after it was added. */

const AB_LI={filter:'all',view:store.get('ab.list.view')||'cards',sel:new Set(),menu:false,lid:''};
const listVis=L=>L.visibility||(L.project?'garden':'everyone');
const AB_VIS={private:['Private','Privat','Privé'],garden:['Garden','Trädgård','Tuin'],everyone:['Everyone','Alla','Iedereen']};
const visLab=(L)=>{const v=listVis(L);return v==='garden'&&L.project?tr('Garden: ','Trädgård: ','Tuin: ')+pjName(L.project):tr(AB_VIS[v][0],AB_VIS[v][1],AB_VIS[v][2])};
const visWho=v=>v==='private'?tr('Only you see this list.','Bara du ser den här listan.','Alleen jij ziet deze lijst.'):v==='garden'?tr('Members of the linked garden see it; its editors can change it.','Medlemmar i den kopplade trädgården ser den; dess redaktörer kan ändra den.','Leden van de gekoppelde tuin zien hem; de bewerkers ervan kunnen hem wijzigen.'):tr('Everyone signed in can read it; you (and admins) change it.','Alla inloggade kan läsa den; du (och admins) ändrar den.','Iedereen die is ingelogd kan hem lezen; jij (en beheerders) wijzigen hem.');
const listAuthor=L=>(META.get(L.id)||{}).author;
const listMine=L=>listAuthor(L)===meUid();
const listUpd=L=>{const m=META.get(L.id)||{};const t=m.updatedAt||m.createdAt||L.createdAt;return t?String(new Date(t).toISOString()).slice(0,10):''};

/* ---------- cards ---------- */
function abListCard(L){
  const sp=(L.sids||[]).map(x=>bySid.get(x)).filter(Boolean),n=(L.sids||[]).length;
  const mos='<span class="ab-mosaic" aria-hidden="true">'+[0,1,2,3].map(i=>{const s=sp[i];return '<span class="ab-mos" style="--c:'+(s?FCOL[s.form]:'var(--surface-sunk)')+'">'+(s?phInner(s,1):'')+'</span>'}).join('')+'</span>';
  const by=listMine(L)?'':' · '+tr('by ','av ','door ')+who(listAuthor(L));
  return '<a class="ab-lcard" href="#l-'+esc(L.id)+'">'+mos+'<span class="ab-lbody"><b class="ab-lname">'+esc(L.name||'–')+'</b><span class="ab-note">'+esc(n+' '+(n===1?tr('species','art','soort'):tr('species','arter','soorten'))+' · '+visLab(L)+by)+'</span>'+
    (L.project&&listVis(L)!=='garden'?abChip(pjName(L.project),'forest'):'')+'<span class="ab-note">'+esc(tr('Updated ','Uppdaterad ','Bijgewerkt ')+listUpd(L))+'</span></span><span aria-hidden="true">›</span></a>';
}

/* ---------- index and list page ---------- */
function abLists(){
  const box=$('#abLists');if(!box||!abNew())return;
  const L=openList&&listById(openList);
  if(openList&&!L&&loaded){box.innerHTML=abHead(abW('lists'))+'<p class="ab-note">'+esc(tr('This list is not there (moved to the trash, or not shared with you).','Listan finns inte (flyttad till papperskorgen, eller inte delad med dig).','Deze lijst is er niet (in de prullenbak, of niet met je gedeeld).'))+' <a href="#mylists">'+esc(abW('lists'))+' ›</a></p>';return}
  if(L){abListPage(box,L);return}
  AB_LI.sel.clear();
  const all=(state.lists||[]).slice().sort((a,b)=>String(a.name).localeCompare(String(b.name))),f=AB_LI.filter;
  const gardens=abGardens().filter(g=>all.some(l=>l.project===g.id));
  const shown=all.filter(l=>f==='all'||(f==='mine'&&listMine(l))||(f==='shared'&&!listMine(l))||(f.indexOf('g:')===0&&l.project===f.slice(2)));
  const chips=[['all',tr('All','Alla','Alle')],['mine',tr('Mine','Mina','Van mij')],['shared',tr('Shared with me','Delade med mig','Met mij gedeeld')]].concat(gardens.map(g=>['g:'+g.id,pjName(g.id)]));
  const lap=abLaptop(),nb=CANW?abBtn('+ '+tr('New list','Ny lista','Nieuwe lijst'),{act:'ab-lnew',v:'primary',cls:lap?'':'ab-lnewwide'}):'';
  box.innerHTML=abHead(abW('lists'),lap?nb:'')+
    (lap?'<p class="ab-sub">'+esc(tr('Lists are yours or shared with you. Link one to a garden to see it in that garden’s Lists tab.','Listor är dina eller delade med dig. Koppla en till en trädgård för att se den under trädgårdens flik Listor.','Lijsten zijn van jou of met je gedeeld. Koppel er een aan een tuin om hem in het tabblad Lijsten van die tuin te zien.'))+'</p>':'')+
    '<div class="ab-filters" role="group">'+chips.map(c=>abFChip(c[1],f===c[0],' data-act="ab-lfilter" data-k="'+esc(c[0])+'"')).join('')+'</div>'+
    '<div class="ab-lcards">'+(shown.length?shown.map(abListCard).join(''):'<p class="ab-note">'+esc(!SB||!CANW?tr('Lists are for contributors.','Listor är för bidragsgivare.','Lijsten zijn voor bijdragers.'):tr('No lists here yet.','Inga listor här än.','Hier nog geen lijsten.'))+'</p>')+'</div>'+(lap?'':nb);
}
// Planted? A planting record of the species in the linked garden (else any of my gardens), made after it was added.
function listPlanted(L,sid){
  const it=(L.items||{})[sid]||{},since=it.addedAt?Date.parse(it.addedAt):0,pids=L.project?[L.project]:abGardens().map(g=>g.id);
  return (state.plantings||[]).some(p=>p.sid===sid&&!isEnc(p)&&pids.indexOf(p.project)>=0&&['planned','removed'].indexOf(p.status)<0&&(!since||(p.createdAt||Date.parse(p.date||'')||0)>=since));
}
function abListPage(box,L){
  if(AB_LI.lid!==L.id){AB_LI.lid=L.id;AB_LI.sel.clear()}
  const ed=canEdit(L.id),mine=listMine(L),sp=(L.sids||[]).map(x=>bySid.get(x)).filter(Boolean),n=sp.length,items=L.items||{};
  const places=L.project&&pjById(L.project)?(pjById(L.project).places||[]):null;
  const meta=esc(n+' '+(n===1?tr('species','art','soort'):tr('species','arter','soorten'))+' · '+visLab(L)+(mine?'':' · '+tr('by ','av ','door ')+who(listAuthor(L))))+(L.project?' '+abChip(tr('Linked to ','Kopplad till ','Gekoppeld aan ')+pjName(L.project),'forest'):'');
  const acts=(mine&&LISTVIS_ON?abBtn(tr('Share','Dela','Delen'),{act:'ab-lshare'}):'')+(ed&&PROJ_ON?abBtn(tr('Link to garden','Koppla till trädgård','Aan tuin koppelen'),{act:'ab-llink'}):'')+(ed?abBtn(tr('Rename','Byt namn','Hernoemen'),{act:'ab-lren'}):'')+
    '<span class="ab-bmenuw"><button type="button" class="ab-btn ab-btn-quiet ab-iconbtn" data-act="ab-lmenu" aria-haspopup="menu" aria-expanded="'+AB_LI.menu+'" aria-label="'+esc(tr('More actions','Fler åtgärder','Meer acties'))+'">'+abIcon('dots',20)+'</button><span class="ab-menu ab-bmenu" role="menu"'+(AB_LI.menu?'':' hidden')+'>'+
      (ed?'<button type="button" role="menuitem" data-act="ab-ldesc">'+esc(tr('Description','Beskrivning','Beschrijving'))+'</button>':'')+(CANW?'<button type="button" role="menuitem" data-act="ab-ldup">'+esc(tr('Duplicate','Duplicera','Dupliceren'))+'</button>':'')+
      '<button type="button" role="menuitem" data-act="ab-lprint">'+esc(tr('Print','Skriv ut','Afdrukken'))+'</button><button type="button" role="menuitem" data-act="ab-lexp" data-k="sheets">'+esc(tr('Export: sheets (.html)','Exportera: blad (.html)','Exporteren: fiches (.html)'))+'</button><button type="button" role="menuitem" data-act="ab-lexp" data-k="csv">CSV</button>'+
      (ed?'<button type="button" role="menuitem" class="ab-danger" data-act="list-del">'+esc(tr('Move to the trash','Flytta till papperskorgen','Naar de prullenbak'))+'</button>':'')+'</span></span>';
  const add=ed?'<div class="ab-ladd"><label class="ab-field">'+esc(tr('Add species','Lägg till art','Soort toevoegen'))+'<select id="abLAdd" data-spc><option value=""></option>'+species.slice().sort(byName).map(s=>'<option value="'+esc(s.sid)+'">'+esc(s.latin)+'</option>').join('')+'</select></label>'+
    '<button type="button" class="ab-btn ab-btn-quiet" data-act="ab-lfind">'+esc(tr('Find in Browse species','Hitta i Bläddra bland arter','Zoeken in Soorten bekijken'))+' ›</button></div>':'';
  const view=abSeg([['cards',tr('Cards','Kort','Kaarten')],['table',tr('Table','Tabell','Tabel')]],AB_LI.view,'data-lview');
  let body='';
  if(!n)body='<p class="ab-note">'+esc(tr('This list is empty.','Listan är tom.','Deze lijst is leeg.'))+'</p>';
  else if(AB_LI.view==='table'){
    const lap=abLaptop();
    const placeIn=(sid,v)=>places?'<select data-litem="place" data-sid="'+esc(sid)+'"'+(ed?'':' disabled')+' aria-label="'+esc(tr('Intended place','Tänkt plats','Beoogde plek'))+'"><option value="">–</option>'+places.map(p=>'<option value="'+esc(p.name)+'"'+(v===p.name?' selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select>'
      :'<input data-litem="place" data-sid="'+esc(sid)+'" value="'+esc(v||'')+'"'+(ed?'':' disabled')+' aria-label="'+esc(tr('Intended place','Tänkt plats','Beoogde plek'))+'">';
    body=lap?'<table class="ab-ltable"><thead><tr><th></th><th>'+esc(tr('Species','Art','Soort'))+'</th><th>'+esc(tr('Qty','Antal','Aantal'))+'</th><th>'+esc(tr('Intended place','Tänkt plats','Beoogde plek'))+'</th><th>'+esc(tr('Note','Anteckning','Notitie'))+'</th><th>'+esc(tr('Status','Status','Status'))+'</th></tr></thead><tbody>'+
      sp.map(s=>{const it=items[s.sid]||{},pl=listPlanted(L,s.sid);return '<tr><td><input type="checkbox" data-lsel="'+esc(s.sid)+'"'+(AB_LI.sel.has(s.sid)?' checked':'')+' aria-label="'+esc(tr('Select ','Välj ','Selecteer ')+s.latin)+'"></td><td><a href="#s-'+esc(s.sid)+'"><b>'+esc(commonName(s)||s.latin)+'</b> <i>'+esc(s.latin)+'</i></a></td>'+
        '<td><input type="number" min="0" step="1" data-litem="qty" data-sid="'+esc(s.sid)+'" value="'+esc(it.qty!=null?it.qty:'')+'"'+(ed?'':' disabled')+' aria-label="'+esc(tr('Quantity','Antal','Aantal'))+'"></td><td>'+placeIn(s.sid,it.place)+'</td>'+
        '<td><input data-litem="note" data-sid="'+esc(s.sid)+'" value="'+esc(it.note||'')+'"'+(ed?'':' disabled')+' aria-label="'+esc(tr('Note','Anteckning','Notitie'))+'"></td><td>'+(pl?abChip('✓ '+tr('Planted','Planterad','Geplant'),'forest'):'<span class="ab-note">'+esc(tr('Not yet','Inte än','Nog niet'))+'</span>')+'</td></tr>'}).join('')+'</tbody></table>'+
      '<p class="ab-note">'+esc(tr('Quantity, place and note belong to this list only. “Planted” ticks itself when a planting of the species is recorded in the garden.','Antal, plats och anteckning hör bara till den här listan. ”Planterad” bockas av när en plantering av arten noteras i trädgården.','Aantal, plek en notitie horen alleen bij deze lijst. “Geplant” vinkt zichzelf aan zodra een aanplant van de soort in de tuin is genoteerd.'))+'</p>'
      :sp.map(s=>{const it=items[s.sid]||{},pl=listPlanted(L,s.sid);return '<div class="ab-lrow"><input type="checkbox" data-lsel="'+esc(s.sid)+'"'+(AB_LI.sel.has(s.sid)?' checked':'')+' aria-label="'+esc(tr('Select ','Välj ','Selecteer ')+s.latin)+'"><a href="#s-'+esc(s.sid)+'"><b>'+esc(commonName(s)||s.latin)+'</b><span class="ab-note">'+esc([it.qty?it.qty+' ×':'',it.place||'',it.note||''].filter(Boolean).join(' · '))+'</span></a>'+(pl?abChip('✓ '+tr('Planted','Planterad','Geplant'),'forest'):'<span class="ab-note">'+esc(tr('Not yet','Inte än','Nog niet'))+'</span>')+
        (ed?'<button type="button" class="ab-btn ab-btn-quiet" data-act="ab-ledit" data-sid="'+esc(s.sid)+'">'+esc(tr('Edit','Redigera','Bewerken'))+'</button>':'')+'</div>'}).join('');
  }else body=abLaptop()?'<div class="ab-bgrid ab-bgrid4">'+sp.map(s=>brCard(s,null,{attr:'data-lsel',on:AB_LI.sel.has(s.sid)})).join('')+'</div>':'<div class="ab-blist">'+sp.map(s=>brRow(s,null,{attr:'data-lsel',on:AB_LI.sel.has(s.sid)})).join('')+'</div>';
  box.innerHTML='<p><a class="ab-back" href="#mylists">‹ '+esc(abW('lists'))+'</a></p><div class="ab-tophead"><h1 class="ab-title">'+esc(L.name||'–')+'</h1>'+abAcct()+'</div><p class="ab-sub">'+meta+'</p>'+(L.description?'<p>'+esc(L.description)+'</p>':'')+
    '<div class="acts ab-lacts">'+acts+'</div>'+add+'<div class="ab-lviewrow">'+view+'</div>'+body+abListBar(L,ed);
}
function abListBar(L,ed){
  const n=AB_LI.sel.size;if(!n)return '';const lap=abLaptop();
  const acts=(lap?[['ab-lcmp',tr('Compare','Jämför','Vergelijken')],['ab-lplant',tr('Plant in a garden','Plantera i en trädgård','In een tuin planten')]]:[['ab-lplant',tr('Plant','Plantera','Planten')],['ab-lcmp',tr('Compare','Jämför','Vergelijken')]]).concat(lap?[['ab-lcopy',tr('Copy to list','Kopiera till lista','Naar lijst kopiëren')]].concat(ed?[['ab-lremove',tr('Remove from list','Ta bort från listan','Uit lijst verwijderen')]]:[]).concat([['ab-lprintsel',tr('Print','Skriv ut','Afdrukken')],['ab-lexpsel',tr('Export','Exportera','Exporteren')]]):[['ab-lbarmore',tr('More','Mer','Meer')+' ▾']]);
  return '<div class="ab-abar" role="region" aria-label="'+esc(tr('Selection','Urval','Selectie'))+'"><b>'+n+' '+esc(tr('selected','valda','geselecteerd'))+'</b>'+acts.map((a,i)=>'<button type="button" class="ab-abtn'+(i===0?' ab-abtn-p':'')+'" data-act="'+a[0]+'">'+esc(a[1])+'</button>').join('')+
    (lap?'':'<span class="ab-menu ab-abmenu" role="menu" hidden><button type="button" role="menuitem" data-act="ab-lcopy">'+esc(tr('Copy to list','Kopiera till lista','Naar lijst kopiëren'))+'</button>'+(ed?'<button type="button" role="menuitem" data-act="ab-lremove">'+esc(tr('Remove from list','Ta bort från listan','Uit lijst verwijderen'))+'</button>':'')+'<button type="button" role="menuitem" data-act="ab-lprintsel">'+esc(tr('Print','Skriv ut','Afdrukken'))+'</button><button type="button" role="menuitem" data-act="ab-lexpsel">'+esc(tr('Export (CSV)','Exportera (CSV)','Exporteren (CSV)'))+'</button></span>')+
    '<button type="button" class="ab-abtn ab-abx" data-act="ab-lselclear" aria-label="'+esc(tr('Clear the selection','Rensa urvalet','Selectie wissen'))+'">✕</button></div>';
}

/* ---------- saving ---------- */
// The list document to save (without id); visibility and project ride along as their own columns.
function listDoc(L,patch){const d=Object.assign({},L,patch||{});delete d.id;if(!LISTVIS_ON)delete d.visibility;return d}
async function listSave(L,patch,msg){try{await Data.saveRow('lists',L.id,listDoc(L,patch));if(msg)toast(msg)}catch(e){toast(errMsg(e),'err')}}
async function listNew(garden){
  const name=prompt(tr('Name of the new list','Namn på den nya listan','Naam van de nieuwe lijst'),'');if(!name||!name.trim())return;
  const doc={name:name.trim(),description:'',sids:[],items:{},createdAt:Date.now()};
  if(garden){doc.project=garden;doc.visibility='garden'}else{doc.visibility='private'}
  if(!LISTVIS_ON)delete doc.visibility;
  try{const id=await Data.saveRow('lists',null,doc);location.hash='l-'+id}catch(e){toast(errMsg(e),'err')}
}
function listDialog(title,inner,okAct){
  const box=document.createElement('div');box.className='ab-scrim';box.id='abLDlg';
  box.innerHTML='<div class="ab-sheet" role="dialog" aria-modal="true" aria-labelledby="abLDlgH"><h2 id="abLDlgH">'+esc(title)+'</h2>'+inner+'<div class="acts">'+abBtn(tr('Save','Spara','Opslaan'),{act:okAct,v:'primary'})+abBtn(tr('Cancel','Avbryt','Annuleren'),{act:'ab-ldlgx'})+'</div></div>';
  document.body.appendChild(box);const f=box.querySelector('input,select,button');if(f)f.focus();
}
const listCur=()=>openList&&listById(openList);

document.addEventListener('click',async e=>{
  if(!abNew())return;const a=e.target.closest&&e.target.closest('[data-act],[data-lview]');if(!a)return;
  if(a.dataset.lview&&a.closest('#abLists')){AB_LI.view=a.dataset.lview;store.set('ab.list.view',AB_LI.view);abLists();return}
  const act=a.dataset.act;if(!act||act.indexOf('ab-l')!==0)return;const L=listCur();
  if(act==='ab-lfilter'){AB_LI.filter=a.dataset.k;abLists();return}
  if(act==='ab-lnew'){listNew(a.dataset.garden||'');return}
  if(act==='ab-ldlgx'){const d=$('#abLDlg');if(d)d.remove();return}
  if(!L)return;const sel=[...AB_LI.sel];
  if(act==='ab-lmenu'){AB_LI.menu=!AB_LI.menu;const m=a.parentNode.querySelector('.ab-bmenu');if(m)m.hidden=!AB_LI.menu;return}
  if(act==='ab-lshare'){const v=listVis(L);listDialog(tr('Who sees this list?','Vem ser den här listan?','Wie ziet deze lijst?'),'<div class="ab-optcol">'+['private','garden','everyone'].map(k=>'<label class="ab-opt"><input type="radio" name="abLVis" value="'+k+'"'+(v===k?' checked':'')+(k==='garden'&&!L.project?' disabled':'')+'> <span><b>'+esc(tr(AB_VIS[k][0],AB_VIS[k][1],AB_VIS[k][2]))+'</b> · '+esc(visWho(k))+(k==='garden'&&!L.project?' '+esc(tr('(link the list to a garden first)','(koppla listan till en trädgård först)','(koppel de lijst eerst aan een tuin)')):'')+'</span></label>').join('')+'</div>','ab-lshareok');return}
  if(act==='ab-lshareok'){const r=$('input[name=abLVis]:checked');const d=$('#abLDlg');if(d)d.remove();if(r)listSave(L,{visibility:r.value},tr('Saved: ','Sparat: ','Opgeslagen: ')+visWho(r.value));return}
  if(act==='ab-llink'){const gs=abGardens().filter(g=>projCanEdit(g.id));listDialog(tr('Link to garden','Koppla till trädgård','Aan tuin koppelen'),'<label class="ab-field">'+esc(tr('Garden','Trädgård','Tuin'))+'<select id="abLLink"><option value="">'+esc(tr('No garden','Ingen trädgård','Geen tuin'))+'</option>'+gs.map(g=>'<option value="'+esc(g.id)+'"'+(L.project===g.id?' selected':'')+'>'+esc(pjName(g.id))+'</option>').join('')+'</select></label><p class="ab-note">'+esc(tr('Linking does not change who sees the list; use Share for that.','Kopplingen ändrar inte vem som ser listan; använd Dela för det.','Koppelen verandert niet wie de lijst ziet; gebruik Delen daarvoor.'))+'</p>','ab-llinkok');return}
  if(act==='ab-llinkok'){const v=($('#abLLink')||{}).value||'';const d=$('#abLDlg');if(d)d.remove();const p={project:v};if(!v&&listVis(L)==='garden')p.visibility='private';listSave(L,p,v?tr('Linked to ','Kopplad till ','Gekoppeld aan ')+pjName(v):tr('Not linked to a garden','Inte kopplad till en trädgård','Niet aan een tuin gekoppeld'));return}
  if(act==='ab-lren'){const n=prompt(tr('New name','Nytt namn','Nieuwe naam'),L.name||'');if(n&&n.trim())listSave(L,{name:n.trim()});return}
  if(act==='ab-ldesc'){AB_LI.menu=false;const n=prompt(tr('Description','Beskrivning','Beschrijving'),L.description||'');if(n!=null)listSave(L,{description:n.trim()});return}
  if(act==='ab-ldup'){AB_LI.menu=false;const doc=listDoc(L,{name:(L.name||'')+' '+tr('(copy)','(kopia)','(kopie)'),visibility:'private',createdAt:Date.now()});delete doc.project;if(!LISTVIS_ON)delete doc.visibility;try{const id=await Data.saveRow('lists',null,doc);location.hash='l-'+id}catch(err){toast(errMsg(err),'err')}return}
  const SP=(sel.length?sel:(L.sids||[])).map(x=>bySid.get(x)).filter(Boolean);
  if(act==='ab-lprint'||act==='ab-lprintsel'){if(typeof brMayPrint==='function'&&!brMayPrint())return;printSheets(act==='ab-lprint'?(L.sids||[]).map(x=>bySid.get(x)).filter(Boolean):SP);return}
  if(act==='ab-lexp'){const all=(L.sids||[]).map(x=>bySid.get(x)).filter(Boolean);if(a.dataset.k==='csv')exportCsv(all);else if(brMayPrint())exportSheets(all,'list_'+today());return}
  if(act==='ab-lexpsel'){exportCsv(SP);return}
  if(act==='ab-lfind'){AB_BR.target=L.id;location.hash='browse';return}
  if(act==='ab-lselclear'){AB_LI.sel.clear();abLists();return}
  if(act==='ab-lbarmore'){const m=a.parentNode.querySelector('.ab-abmenu');if(m)m.hidden=!m.hidden;return}
  if(act==='ab-lcmp'){cmp.length=0;sel.slice(0,CMP_MAX).forEach(x=>cmp.push(x));saveCmp();location.hash='compare';return}
  if(act==='ab-lplant'){const sid=sel[0];if(!sid)return;const it=(L.items||{})[sid]||{};if(sel.length>1)toast(tr('One planting at a time','En plantering i taget','Eén aanplant tegelijk'));
    const g=L.project&&pjById(L.project);if(g)pjSet(g.id);location.hash='plantings';
    setTimeout(()=>{plFormOpen(null,sid,'');if(it.qty&&$('#plCount'))$('#plCount').value=it.qty;if(it.place){const ps=$('#plPlaceId');const pl=g&&(g.places||[]).find(p=>p.name===it.place);if(ps&&pl){ps.value=pl.id;ps.dispatchEvent(new Event('change',{bubbles:true}))}else if($('#plPlace'))$('#plPlace').value=it.place}},60);return}
  if(act==='ab-lcopy'){AB_BR.sel=new Set(sel);brListPicker();return}
  if(act==='ab-lremove'){const left=(L.sids||[]).filter(x=>sel.indexOf(x)<0),items=Object.assign({},L.items||{});sel.forEach(x=>delete items[x]);AB_LI.sel.clear();listSave(L,{sids:left,items},tr('Removed from the list','Borttagna från listan','Uit de lijst verwijderd'));return}
  if(act==='ab-ledit'){const sid=a.dataset.sid,it=(L.items||{})[sid]||{},s=bySid.get(sid);const places=L.project&&pjById(L.project)?(pjById(L.project).places||[]):null;
    listDialog(commonName(s)||s.latin,'<label class="ab-field">'+esc(tr('Quantity','Antal','Aantal'))+'<input id="abLQ" type="number" min="0" value="'+esc(it.qty!=null?it.qty:'')+'"></label><label class="ab-field">'+esc(tr('Intended place','Tänkt plats','Beoogde plek'))+(places?'<select id="abLP"><option value="">–</option>'+places.map(p=>'<option'+(it.place===p.name?' selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select>':'<input id="abLP" value="'+esc(it.place||'')+'">')+'</label><label class="ab-field">'+esc(tr('Note','Anteckning','Notitie'))+'<input id="abLN" value="'+esc(it.note||'')+'"></label>','ab-leditok');$('#abLDlg').dataset.sid=sid;return}
  if(act==='ab-leditok'){const d=$('#abLDlg'),sid=d&&d.dataset.sid;if(!sid)return;const items=Object.assign({},L.items||{});items[sid]=Object.assign({},items[sid]||{},{qty:$('#abLQ').value===''?null:Number($('#abLQ').value),place:$('#abLP').value,note:$('#abLN').value.trim()});d.remove();listSave(L,{items});return}
});
document.addEventListener('change',e=>{
  if(!abNew())return;const t=e.target;if(!t.closest||!t.closest('#abLists'))return;const L=listCur();if(!L)return;
  if(t.dataset.lsel){const sid=t.dataset.lsel;if(t.checked)AB_LI.sel.add(sid);else AB_LI.sel.delete(sid);abLists();return}
  if(t.dataset.litem){const sid=t.dataset.sid,k=t.dataset.litem,items=Object.assign({},L.items||{});items[sid]=Object.assign({},items[sid]||{},{[k]:k==='qty'?(t.value===''?null:Number(t.value)):t.value.trim()});listSave(L,{items});return}
  if(t.id==='abLAdd'&&t.value){const sid=t.value;if((L.sids||[]).indexOf(sid)>=0){toast(tr('Already on the list','Redan på listan','Staat al op de lijst'));return}const items=Object.assign({},L.items||{});items[sid]={addedAt:today()};listSave(L,{sids:(L.sids||[]).concat([sid]),items},tr('Added','Tillagd','Toegevoegd'));return}
});
