// Artblad: Contribute (2.15.3): task tiles with counts and "Most wanted gaps".
// Part 21k; all parts share one scope and load in order from index.html (see js/README.md).
'use strict';
/* HANDOFF-2.15.3 section 6. Each tile opens the existing screen (#add, #gaps, #autofill, #me, #admin, #trash, #join).
   The app's rules stay as they are: in the family app (MODE family) My contributions and Become a contributor are off
   and Fill the gaps is for admins; flags are loaded for admins only, so "Flags on my edits" shows for admins. Most
   wanted gaps: species in my gardens first, then in my lists. There is no view count in the app, so "searched often"
   is left out (no tracking added). */

function abContrib(){
  const box=$('#abContrib');if(!box||!abNew())return;
  const adm=isAdmin(),me=meUid(),t=SB&&me?statsFor(me):{facts:0,started:0},gapsOk=!FAMILY||adm;
  const gapN=species.filter(s=>missingOf(s).length).length,waiting=(typeof afRows!=='undefined'?afRows:[]).filter(r=>r.status==='open').length;
  let flags=null;if(adm){try{const mine=new Set(state.entries.filter(e=>(META.get(e.id)||{}).author===me).map(e=>e.sid));flags=REV.flags.filter(f=>mine.has(f.sid)).length}catch(e){flags=null}}
  const trashN=typeof trashItems==='function'?trashItems().length:0;
  const tile=(href,icon,title,line,count,o)=>{o=o||{};const off=o.off;return (off?'<div':'<a href="'+href+'"')+' class="ab-ctile'+(o.k?' ab-ct-'+o.k:'')+(off?' off':'')+(o.danger?' danger':'')+'"'+(off?' aria-disabled="true"':'')+'><span class="ab-cicon">'+abIcon(icon,22)+'</span><span class="ab-ctext"><b>'+esc(title)+'</b><span class="ab-cline">'+esc(off?o.offTxt:line)+'</span></span>'+(count!=null&&!off?'<span class="ab-ccount">'+esc(count)+'</span>':'')+(off?'</div>':'</a>')};
  const tiles=[];
  if(!CANW&&!FAMILY)tiles.push(tile('#join','person',tr('Become a contributor','Bli bidragsgivare','Word bijdrager'),tr('Ask to add species, facts and photos','Be om att få lägga till arter, uppgifter och foton','Vraag om soorten, feiten en foto’s toe te voegen'),null,{k:'me'}));
  const forC=k=>({k,off:!CANW,offTxt:tr('for contributors','för bidragsgivare','voor bijdragers')});
  tiles.push(tile('#add','plus',tr('Add a species','Lägg till en art','Soort toevoegen'),tr('New species, or an entry for one that exists','Ny art, eller en post för en som finns','Nieuwe soort, of een invoer voor een bestaande'),null,forC('add')));
  tiles.push(tile('#gaps','species',tr('Fill the gaps','Fyll luckorna','Vul de gaten'),tr('Species missing names, photos or key facts','Arter som saknar namn, foton eller viktiga uppgifter','Soorten zonder namen, foto’s of belangrijke feiten'),gapN,gapsOk?forC('gaps'):{k:'gaps',off:true,offTxt:tr('for admins','för admins','voor beheerders')}));
  tiles.push(tile('#autofill','robot',tr('Ask Artie to pre-fill','Be Artie förifylla','Vraag Artie vooraf in te vullen'),tr('Request draft values; yours always win','Begär utkast; dina värden vinner alltid','Vraag conceptwaarden; die van jou winnen altijd'),waiting?waiting+' '+tr('waiting','väntar','wachten'):null,forC('artie')));
  if(!FAMILY)tiles.push(tile('#me','person',tr('My contributions','Mina bidrag','Mijn bijdragen'),tr('Your edits, species and photos','Dina ändringar, arter och foton','Je wijzigingen, soorten en foto’s'),t.facts,{k:'me',off:!SB||!me,offTxt:tr('sign in to see them','logga in för att se dem','meld je aan om ze te zien')}));
  if(adm)tiles.push(tile('#admin','flag',tr('Flags on my edits','Flaggor på mina ändringar','Meldingen bij mijn wijzigingen'),tr('Questions from reviewers','Frågor från granskare','Vragen van beoordelaars'),flags,{k:'flags',danger:!!flags}));
  tiles.push(tile('#trash','trash',tr('Trash','Papperskorg','Prullenbak'),tr('Species moved to the trash, restore within 30 days','Arter i papperskorgen, återställ inom 30 dagar','Soorten in de prullenbak, binnen 30 dagen terug te zetten'),trashN,{k:'trash'}));
  // Most wanted gaps: my gardens, then my lists.
  const inG=new Set(),inL=new Set();
  abGardens().forEach(g=>pjPlantings(g.id).forEach(p=>{if(!isEnc(p))inG.add(p.sid)}));
  (state.lists||[]).filter(l=>(META.get(l.id)||{}).author===me).forEach(l=>(l.sids||[]).forEach(x=>{if(!inG.has(x))inL.add(x)}));
  const pick=(set,why)=>[...set].map(x=>bySid.get(x)).filter(s=>s&&missingOf(s).length).sort((a,b)=>completeness(a)-completeness(b)).map(s=>({s,why}));
  const want=pick(inG,tr('In your garden','I din trädgård','In je tuin')).concat(pick(inL,tr('On your list','På din lista','Op je lijst'))).slice(0,4);
  const gapCard=x=>{const s=x.s,c=completeness(s),miss=missingOf(s).slice(0,3);return '<article class="ab-gcard"><span class="ab-gtop" style="--c:'+FCOL[s.form]+'" aria-hidden="true">'+phInner(s,1)+'</span><span class="ab-gwhy">'+esc(x.why)+'</span><b>'+esc(commonName(s)||s.latin)+'</b><i>'+esc(s.latin)+'</i>'+
    '<span class="ab-bcomp"><span class="ab-btrack ab-bt-'+(c>=80?'hi':c>=60?'mid':'lo')+'"><i style="width:'+c+'%"></i></span>'+esc(tr('Sheet ','Faktabladet ','Fiche ')+c+(state.lang==='sv'?' % ifyllt':state.lang==='nl'?'% ingevuld':'% complete'))+'</span>'+
    '<span class="ab-gmiss"><span class="ab-note">'+esc(tr('Missing:','Saknas:','Ontbreekt:'))+'</span> '+miss.map(g=>'<span class="ab-chip ab-miss">'+esc(tr(g.en,g.sv))+'</span>').join('')+'</span>'+
    (CANW?'<button type="button" class="ab-btn ab-btn-quiet" data-act="gap-add" data-sid="'+esc(s.sid)+'" aria-label="'+esc(tr('Fill in ','Fyll i ','Invullen: ')+(commonName(s)||s.latin))+'">'+esc(tr('Fill in','Fyll i','Invullen'))+' ›</button>':'')+'</article>'};
  const done=SB&&me&&CANW&&(t.facts||t.started),lap=abLaptop();
  const lead=lap?tr('Every fact you add makes the fit and the evidence better for everyone.','Varje uppgift du lägger till gör passningen och beläggen bättre för alla.','Elk feit dat je toevoegt maakt de geschiktheid en het bewijs beter voor iedereen.')+(done?tr(' You have made ',' Du har gjort ',' Je hebt ')+t.facts+tr(' edits and added ',' ändringar och lagt till ',' wijzigingen gedaan en ')+t.started+tr(' species.',' arter.',' soorten toegevoegd.'):'')
    :done?t.facts+tr(' edits and ',' ändringar och ',' wijzigingen en ')+t.started+tr(' species added. Thank you.',' arter tillagda. Tack.',' soorten toegevoegd. Dank je.'):tr('Every fact you add makes the fit and the evidence better for everyone.','Varje uppgift du lägger till gör passningen och beläggen bättre för alla.','Elk feit dat je toevoegt maakt de geschiktheid en het bewijs beter voor iedereen.');
  const menu=adm&&species.some(s=>s.ex)?'<span class="ab-bmenuw"><button type="button" class="ab-btn ab-btn-quiet ab-iconbtn" data-act="ab-cmenu" aria-haspopup="menu" aria-label="'+esc(tr('More actions','Fler åtgärder','Meer acties'))+'">'+abIcon('dots',20)+'</button><span class="ab-menu ab-bmenu" role="menu" hidden><button type="button" role="menuitem" data-act="remove-examples">'+esc(tr('Remove examples','Ta bort exempel','Voorbeelden verwijderen'))+'</button></span></span>':'';
  box.innerHTML=abHead(abW('contribute'),menu)+'<p class="ab-sub">'+esc(lead)+'</p><div class="ab-ctiles">'+tiles.join('')+'</div>'+
    '<section class="ab-cgaps"><div class="ab-cgh"><h2 class="ab-card-title">'+esc(tr('Most wanted gaps','Mest efterfrågade luckor','Meest gezochte gaten'))+'</h2>'+(gapsOk?'<a href="#gaps">'+esc(tr('All ','Alla ','Alle ')+gapN)+'<span class="ab-lapo"> '+esc(tr('in Fill the gaps','i Fyll luckorna','in Vul de gaten'))+'</span> ›</a>':'')+'</div>'+
    '<p class="ab-note">'+esc(tr('Species in your gardens first, then the ones on your lists.','Arter i dina trädgårdar först, sedan de på dina listor.','Soorten in je tuinen eerst, dan die op je lijsten.'))+'</p>'+
    '<div class="ab-gcards">'+(want.length?want.map(gapCard).join(''):'<p class="ab-note">'+esc(tr('Nothing missing for the species in your gardens and lists.','Inget saknas för arterna i dina trädgårdar och listor.','Niets ontbreekt voor de soorten in je tuinen en lijsten.'))+'</p>')+'</div></section>';
}
document.addEventListener('click',e=>{
  const a=e.target.closest&&e.target.closest('[data-act=ab-cmenu]');if(!a)return;const m=a.parentNode.querySelector('.ab-bmenu');if(m)m.hidden=!m.hidden;
});
