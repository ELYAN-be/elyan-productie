/* Presentation data only. Fill the existing profile before its UI initializes. */
(function () {
  'use strict';
  var slug = new URLSearchParams(location.search).get('bedrijf');
  if (!slug || !window.EYShowroom) return;
  var c = EYShowroom.cards({}).find(function (row) {return row.slug===slug;});
  if (!c) return;
  window.eyShowcaseActive=true;
  try {sessionStorage.setItem('eyPresentation','yes');} catch(e){}
  var $=function(s){return document.querySelector(s);};
  var text=function(sel,val){if($(sel))$(sel).textContent=val;};
  text('#vbdFlowDone .vbd-flow-done-title','Demo afgerond');
  var next=$('#vbdFlowDone .vbd-flow-summary');
  if(next)next.hidden=true;
  document.querySelectorAll('a[href^="tel:"]').forEach(function(link){
    link.addEventListener('click',function(e){e.preventDefault();window.alert('Er is geen telefoonnummer gekoppeld aan dit demoprofiel.');});
  });
  document.querySelectorAll('a[href="/vakmannen"]').forEach(function(a){a.href='/vakmannen?presentatie=1';});
  var robot=$('meta[name="robots"]');if(robot)robot.content='noindex,nofollow';
  var done=$('#vbdFlowDone .vbd-flow-intro');
  if(done)done.textContent='Dit is een demo. Er werd geen aanvraag verzonden.';
  var crumb = document.querySelector('[data-vbd-category]');
  if(crumb) crumb.insertAdjacentText('beforeend', ' · Demo');
  if(c.primaryCategoryId==='dakwerken')return;
  // Per trade: category, headline, experience, coverage, optional trades, rates, details.
  var data={
    badkamer:['Badkamers','Badkamers en inloopdouches',14,'2800-2812,2860,2870','Sanitair|Tegelwerken|Badkamermeubels|Vloerverwarming',[[6500,18000,''],[1700,4200,''],[55,95,'/u'],[50,110,'/m²']],'We meten de badkamer op en tekenen de indeling uit. Voor de plaatsing stemmen we de leidingen, de afwatering en het tegelpatroon op elkaar af.','De douche loopt mooi gelijk met de vloer. Ook de nis is netjes afgewerkt.'],
    keuken:['Keukens','Keukens op maat',16,'9000-9052,9070','Werkbladen|Keukeneilanden|Keukenfronten|Toestellen',[[8000,22000,''],[3200,8500,''],[250,650,'/m'],[2200,5500,'']],'Van de eerste schets tot de laatste lade bekijken we hoe je kookt. Werkhoogte, opbergruimte en licht bepalen mee de indeling.','De nieuwe kasten passen tot op de millimeter onder de schuine wand.'],
    'ramen-deuren':['Ramen en deuren','Ramen en buitendeuren',21,'3000-3018,3020,3050','Schuiframen|Beglazing|Rolluiken|Binnenafwerking',[[600,1200,'/m²'],[1800,3900,''],[2200,5200,''],[90,190,'/m²']],'We meten elke opening afzonderlijk op. Samen kiezen we de profielen, de beglazing en de afwerking aan de binnenzijde.','De nieuwe ramen sluiten goed en het is nu een stuk stiller in huis.'],
    isolatie:['Isolatie','Dak- en muurisolatie',12,'3500-3520,3590,3600','Zoldervloer|Spouwmuurisolatie|Vloerisolatie|Luchtdichting',[[25,120,'/m²'],[40,125,'/m²'],[20,55,'/m²'],[18,35,'/m²']],'We bekijken eerst de opbouw van de woning en waar warmte verloren gaat. Daarna kiezen we materiaal en dikte per ruimte.','De zolder is in één dag geïsoleerd en alles werd netjes opgeruimd.'],
    verwarming:['Verwarming','Warmtepompen en verwarming',19,'8000-8380','Vloerverwarming|Radiatoren|Boilers|Onderhoud',[[15000,25000,''],[4500,9500,''],[50,95,'/m²'],[350,850,'']],'We berekenen de warmtebehoefte per kamer. Bij de oplevering regelen we de installatie af en tonen we hoe de thermostaat werkt.','De warmtepomp draait stil en we kregen duidelijke uitleg over de instellingen.'],
    elektriciteit:['Elektriciteit','Elektriciteit en laadpalen',11,'9300-9320,9340','Zekeringkasten|Verlichting|Domotica|Stopcontacten',[[0,0,''],[950,2400,''],[800,1800,''],[45,85,'/u']],'We tekenen de circuits uit en bepalen samen waar aansluitingen nodig zijn. Na de werken krijg je de bijgewerkte schema’s.','Alle kringen zijn duidelijk aangeduid in de nieuwe kast.'],
    gevel:['Gevelwerken','Gevelrenovatie en voegwerk',22,'9100-9112,9120','Gevelreiniging|Crepi|Bekleding|Metselwerk',[[80,220,'/m²'],[35,75,'/m²'],[12,30,'/m²'],[85,150,'/m²']],'Een proefvlak laat zien welke reiniging bij de steen past. Daarna kiezen we samen de kleur en structuur van de voeg.','De voegen passen nu precies bij de oorspronkelijke baksteen.'],
    vloeren:['Vloeren','Tegelvloeren en parket',15,'8500-8560,8570','Vinyl|Egalisatie|Chape|Plinten',[[45,140,'/m²'],[65,155,'/m²'],[35,75,'/m²'],[15,35,'/m²']],'We controleren vlakheid en vocht in de ondervloer. Voor de plaatsing leggen we de legrichting en de overgang naar de andere kamers vast.','De overgangen tussen hal en woonkamer zijn heel mooi afgewerkt.'],
    schilderwerken:['Schilderwerken','Binnen- en buitenschilderwerk',13,'1000-1210','Plafonds|Houtwerk|Trappen|Behang',[[18,45,'/m²'],[25,55,'/m²'],[16,30,'/m²'],[40,70,'/u']],'We testen kleurstalen bij daglicht en kunstlicht. We beschermen de vloeren, herstellen de ondergrond en schilderen laag per laag.','De kleur komt precies overeen met het staal dat we samen kozen.']
  }[c.primaryCategoryId];
  if(!data)return;
  if(c.extraDemo){
    data[2]=c.yearsActive;data[3]=c.area;data[5]=[c.demoRate];
    data[4]=data[4].split('|').filter(function(s){return !c.serviceChips.includes(s);}).join('|');
    document.body.classList.add('sample-only');
    var note=document.createElement('p');
    note.textContent='Fictief bedrijf · Sfeerbeelden, geen eigen realisaties';
    note.style.cssText='font:500 11px Montserrat;text-align:center;padding:8px;background:#eef0e9;color:#37412d;margin:0';
    $('#vbdPhotos').before(note);
  }
  var names=c.serviceChips.concat(data[4].split('|'));
  var services=names.map(function(work,i){return {id:'work'+i,work:work,price:i<data[5].length,text:i===0?data[6]:work+' in '+c.city+' en omgeving. Bij een plaatsbezoek bekijken we de afmetingen, materialen en uitvoering.'};});
  var rates=data[5].map(function(r,i){return {id:services[i].id,name:names[i],icon:'i-home',type:r[0]?'range':'on_request',min:r[0],max:r[1],unit:r[2],conditions:i?'Afhankelijk van de uitvoering':'Afhankelijk van het project',sheetCond:'Na opmeting ter plaatse',text:services[i].text};});
  var co=window.VBD_COMPANY={slug:slug,displayName:c.displayName,category:data[0]+' · Demo',headline:data[1],intro:c.intro,yearsActive:data[2],place:c.city,verified:!c.extraDemo,google:c.google,services:services,rates:rates,photos:c.gallery.map(function(src,i){return {src:src,alt:c.displayName+' · '+names[i]};})};
  document.title=c.displayName+' | ELYAN';
  $('meta[name=description]').content=co.intro;
  $('[data-company]').dataset.company=c.displayName;
  $('[data-vbd-category]').textContent=co.category;
  document.querySelectorAll('[data-vbd-company]').forEach(function(el){el.textContent=c.displayName;});
  var tile=$('[data-vbd-logo]');
  tile.setAttribute('aria-label','Logo '+c.displayName);
  tile.innerHTML=EYShowroom.mark(c.primaryCategoryId,c);
  tile.classList.add('ey-company-logo');
  var style=document.createElement('style');
  style.textContent='body.page-vbd.vbd-profile-v12.vbd-showroom .vbd-logo-tile.ey-company-logo{background:transparent!important;box-shadow:none!important;border:0!important;padding:0!important;overflow:visible!important}body.page-vbd.vbd-profile-v12.vbd-showroom .vbd-logo-tile.ey-company-logo svg.ey-symbol{width:100%!important;height:100%!important;max-width:none!important;margin:0!important;position:static!important;transform:none!important}';
  document.head.appendChild(style);
  $('#vbdFav').dataset.slug=slug;
  $('#vbdArea').dataset.areaRanges=data[3];
  text('#vbdAreaRegion',c.city+' en omgeving');
  $('#vbdPhotos').setAttribute('aria-label','Projectfoto’s '+c.displayName);
  var facts=document.querySelectorAll('.ey-profile-fact-val');
  facts[0].textContent=data[2]+' jaar';facts[2].textContent=c.city;
  text('#vbdOverview > .vbd-about',co.intro);
  text('#eyAboutExtra',data[6]);
  $('#vbdFlowNote').placeholder='Vertel iets meer over je project.';
  var details=['Opmeting ter plaatse*','Advies over materialen*','Nazorg na oplevering*'];
  document.querySelectorAll('.sr-trust-card.is-soft li').forEach(function(li,i){li.textContent=details[i];});
  if(c.extraDemo){
    text('.vbd-rail-meta','Demo · '+c.city);
    window.ELYAN_PROFILE_REVIEWS={source:'example',reviews:[]};
    return;
  }
  text('.vbd-rail-meta',String(c.google.rating).replace('.',',')+' · '+c.city);
  window.ELYAN_PROFILE_REVIEWS={source:'example',rating:String(c.google.rating),count:c.google.count,googleUrl:'',reviews:[data[7],'Het team belde vooraf en liet alles netjes achter.','Duidelijke offerte. De planning werd in overleg aangepast.'].map(function(t,i){return {name:['Eline V.','Jonas D.','Lien M.'][i],text:t,stars:i===2?4:5,date:['2 weken geleden','1 maand geleden','2 maanden geleden'][i],service:names[i],verified:true};})};
})();
