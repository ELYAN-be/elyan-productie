(function(){
  'use strict';
  function showMark(id,card) {
    var marks = {
      dakwerken:['#292d26','#bbc69b','NOORD','M6 28L24 9L42 28M13 28L24 17L35 28'],
      badkamer:['#224854','#c5eee9','ATELIER','M24 5Q15 16 15 21A9 9 0 0 0 33 21Q33 16 24 5ZM8 24Q16 20 24 24T40 24'],
      keuken:['#713f2c','#ffe2b7','RIVIER','M7 15Q15 9 24 15T41 15M7 21Q15 15 24 21T41 21M7 27Q15 21 24 27T41 27'],
      'ramen-deuren':['#263851','#f0dcad','VORM','M12 29V9H35V29ZM20 9V29M20 17H35'],
      isolatie:['#435a35','#f3e7ad','THERMA','M7 16L24 7L41 16L24 24ZM8 22L24 30L40 22'],
      verwarming:['#852f1e','#ffe1b5','WARMTE','M25 5C25 14 13 14 15 23A10 9 0 0 0 34 22Q34 17 30 14L28 19Q28 9 25 5ZM24 30Q17 27 24 20Q31 27 24 30'],
      elektriciteit:['#202c38','#ffd568','VOLT','M26 5L13 21H23L21 31L36 14H26Z'],
      gevel:['#725b4f','#fff4d8','GEVEL','M10 28V15L24 7V28M24 12L37 19V28M16 19V28M31 22V28'],
      vloeren:['#363839','#dabe93','MATERIE','M10 9L24 17L38 9M10 16L24 24L38 16M10 23L24 31L38 23M24 17V31'],
      schilderwerken:['#434366','#f7dabb','LIJN','M8 26Q14 5 19 17T29 17T40 10M13 29L36 26']
    };
    var m=card && card.extraDemo ? card.brand : marks[id]; if(!m)return '';
    var north=id==='dakwerken';
    return '<svg class="ey-symbol" aria-hidden="true" viewBox="0 0 48 48"><circle cx="24" cy="24" r="24" fill="'+m[0]+'"/><path d="'+m[3]+'" fill="none" stroke="'+m[1]+'" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/><text x="24" y="'+(north?35:38)+'" text-anchor="middle" fill="white" style="font:600 6px Inter,sans-serif;letter-spacing:.5px">'+m[2]+'</text>'+(north?'<text x="24" y="40.5" text-anchor="middle" fill="white" style="font:500 4px Inter,sans-serif;letter-spacing:.3px">DAKATELIER</text>':'')+'</svg>';
  }

  function moreExamples(ids){
    return [
      ['Badstudio Linde','badkamer','Gent','Oost-Vlaanderen','9000','9000-9052','Inloopdouches','Tegelwerk',12,5800,14500,'binnen 3 weken','demo-bath-1','demo-bath-3','demo-bath-2','#544637','LINDE','M24 28V12M24 22Q9 23 11 10Q24 9 24 22ZM24 17Q25 5 38 7Q38 20 24 17Z'],
      ['Oever Sanitair','badkamer','Leuven','Vlaams-Brabant','3000','3000-3018','Badmeubels','Sanitair',16,7200,16900,'op afspraak','demo-bath-3','demo-bath-2','demo-bath-1','#26535b','OEVER','M9 22Q15 18 24 22T39 22M9 27Q15 23 24 27T39 27M15 17A9 9 0 0 1 33 17'],
      ['Kaderwerk','ramen-deuren','Hasselt','Limburg','3500','3500-3520','Schuiframen','Aluminium',14,490,950,'binnen 4 weken','elyan-professionals-arch','elyan-business-interior','elyan-business-residence','#384439','KADER','M11 8H29V24H11ZM19 14H37V30H19Z'],
      ['Lichtlijn','ramen-deuren','Brugge','West-Vlaanderen','8000','8000-8380','Beglazing','Houten ramen',9,560,1090,'op afspraak','elyan-business-interior','elyan-business-facade','elyan-business-welcome','#854d35','LICHT','M13 29V17A11 11 0 0 1 35 17V29ZM24 6V29M13 18H35']
    ].map(function(a){
      var bath=a[1]==='badkamer',unit=bath?'':'/m²',price='€ '+a[9].toLocaleString('nl-NL')+' – € '+a[10].toLocaleString('nl-NL')+(unit?' '+unit:'');
      var gallery=a.slice(12,15).map(function(x){return '/assets/photos/'+x+'.jpg';});
      return {slug:'demo-'+a[0].toLowerCase().replace(/ /g,'-'),displayName:a[0],primaryCategoryId:a[1],illustrative:true,isSample:true,extraDemo:true,
        brand:[a[15],'#f4eacb',a[16],a[17]],city:a[2],province:a[3],postcode:a[4],area:a[5],serviceAreaText:a[2]+' · '+a[3],serviceIds:ids[a[1]],
        serviceChips:[bath?'Badkamerrenovatie':'Ramen en deuren',a[6]],strength:a[6],prefer:a[7],gallery:gallery,coverUrl:gallery[0],
        visitLabel:a[11],capacityId:a[11]==='op afspraak'?'limited':'available',yearsActive:a[8],priceLine:price,hasPublicPricing:true,demoRate:[a[9],a[10],unit],
        intro:a[0]+' werkt in '+a[2]+' en omgeving. We combineren '+a[6].toLowerCase()+' met '+a[7].toLowerCase()+'. Bij de opmeting bespreken we de materiaalkeuze, de uitvoering en de planning.'};
    });
  }
  function showroomCards(intent) {
    var loc=intent.location||{}, work=intent.work||{}, filters=intent.filters||{};
    var ids={dakwerken:['volledig','plat','hellend','isolatie'],badkamer:['volledig','douche'],keuken:['vernieuwen','maatwerk'],'ramen-deuren':['ramen','buitendeuren'],isolatie:['dak','buitenmuur'],verwarming:['warmtepomp','cv'],elektriciteit:['renovatie','laadpaal'],gevel:['renovatie','voegen'],vloeren:['tegel','parket'],schilderwerken:['binnenmuren','buiten']};
    var pc=['2000','2800','9000','3000','3500','8000','9300','9100','8500','1000'];
    var photos=['demo-roof-1','demo-bath-1','demo-kitchen-1','elyan-business-welcome','demo-roof-2','elyan-business-residence','demo-kitchen-3','elyan-business-facade','elyan-business-interior','demo-bath-3'];
    return d1OfficialDemoSeed().map(function(c,i){
      c.area=['2000-2180,2500-2660','2800-2812,2860,2870','9000-9052,9070','3000-3018,3020,3050','3500-3520,3590,3600','8000-8380','9300-9320,9340','9100-9112,9120','8500-8560,8570','1000-1210'][i];
      c.postcode=pc[i];c.serviceIds=ids[c.primaryCategoryId];
      c.coverUrl='/assets/photos/'+photos[i]+'.jpg';
      c.gallery=Array.from(new Set([c.coverUrl].concat(c.gallery))).slice(0,3);
      c.hasPublicPricing=c.priceLine!=='Prijs op aanvraag';
      return c;
    }).concat(moreExamples(ids)).filter(function(c){
      if(work.categoryId && c.primaryCategoryId!==work.categoryId)return false;
      if(work.serviceId && !c.serviceIds.includes(work.serviceId))return false;
      if(filters.includeUnpriced===false && !c.hasPublicPricing)return false;
      if(filters.availability && filters.availability!=='all' && filters.availability!==c.capacityId)return false;
      if(loc.postcode)return c.area.split(',').some(function(range){
        var limits=range.split('-').map(Number);
        return Number(loc.postcode)>=limits[0] && Number(loc.postcode)<=(limits[1]||limits[0]);
      });
      if(loc.gemeente)return [c.city,c.province].some(function(v){return v.toLowerCase()===loc.gemeente.toLowerCase();}) || c.postcode===String(loc.postcode);
      return !loc.provincieId || c.province.toLowerCase().replace(/-/g,'_')===loc.provincieId;
    });
  }

  function d1OfficialDemoSeed() {
    var COVERS = {
      dak: '/assets/photos/demo-roof-1.jpg',
      dak2: '/assets/photos/demo-roof-2.jpg',
      dak3: '/assets/photos/demo-roof-3.jpg',
      bath: '/assets/photos/demo-bath-1.jpg',
      bath2: '/assets/photos/demo-bath-2.jpg',
      bath3: '/assets/photos/demo-bath-3.jpg',
      kitchen: '/assets/photos/demo-kitchen-1.jpg',
      kitchen2: '/assets/photos/demo-kitchen-2.jpg',
      kitchen3: '/assets/photos/demo-kitchen-3.jpg',
      facade: '/assets/photos/elyan-business-facade.jpg',
      residence: '/assets/photos/elyan-business-residence.jpg'
    };
    var MARKET = {
      dakwerken: '€ 160 – € 230 / m²',
      badkamer: '€ 6.500 – € 18.000',
      keuken: '€ 8.000 – € 22.000',
      'ramen-deuren': '€ 600 – € 1.200 / m²',
      isolatie: '€ 25 – € 120 / m²',
      verwarming: '€ 15.000 – € 25.000',
      elektriciteit: 'Prijs op aanvraag',
      gevel: '€ 80 – € 220 / m²',
      vloeren: '€ 45 – € 140 / m²',
      schilderwerken: '€ 18 – € 45 / m²'
    };
    var defs = [
      {
        slug: 'noord-dakatelier',
        profilePath: '/vakbedrijf-demo',
        displayName: 'Noord Dakatelier',
        primaryCategoryId: 'dakwerken',
        specialisations: ['Dakrenovatie', 'Platte daken'],
        city: 'Antwerpen',
        province: 'Antwerpen',
        visitLabel: 'binnen 2 weken',
        capacityLabel: 'Nieuwe projecten mogelijk',
        capacityId: 'available',
        topChoice: true,
        demoRating: { rating: 4.9, count: 31 },
        coverUrl: COVERS.dak,
        gallery: [COVERS.dak, COVERS.dak2, COVERS.dak3],
        yearsActive: 18,
        teamSize: 'Eigen team',
        strength: 'Dakrenovatie',
        prefer: 'Heldere planning',
        intro: 'Noord Dakatelier is gespecialiseerd in dakrenovaties en dakisolatie in Antwerpen en omgeving. Met 18 jaar ervaring en een eigen team begeleiden ze projecten van de eerste inspectie tot de uiteindelijke oplevering.'
      },
      {
        slug: 'demo-atelier-badkamer',
        displayName: 'Atelier Badkamer',
        primaryCategoryId: 'badkamer',
        specialisations: ['Badkamerrenovatie', 'Inloopdouches'],
        city: 'Mechelen',
        province: 'Antwerpen',
        visitLabel: 'vanaf oktober',
        capacityLabel: 'Beperkt beschikbaar',
        capacityId: 'limited',
        demoRating: { rating: 4.8, count: 18 },
        coverUrl: COVERS.bath,
        gallery: [COVERS.bath, COVERS.bath2, COVERS.bath3],
        intro: 'Badkamerrenovaties met heldere keuzes in sanitair, betegeling en waterdichte afwerking.',
        strength: 'Inloopdouches',
        prefer: 'Nette afwerking'
      },
      {
        slug: 'demo-keukenhuis-rivier',
        displayName: 'Keukenhuis Rivier',
        primaryCategoryId: 'keuken',
        specialisations: ['Keukenrenovatie', 'Maatwerk'],
        city: 'Gent',
        province: 'Oost-Vlaanderen',
        visitLabel: 'op aanvraag',
        capacityLabel: 'Op aanvraag',
        capacityId: 'limited',
        demoRating: { rating: 4.7, count: 42 },
        coverUrl: COVERS.kitchen,
        gallery: [COVERS.kitchen, COVERS.kitchen2, COVERS.kitchen3],
        intro: 'Maatwerkkeukens en renovatieprojecten met aandacht voor indeling, materiaalkeuze en montage.',
        strength: 'Maatwerk',
        prefer: 'Montage inbegrepen'
      },
      {
        slug: 'demo-raam-en-vorm',
        displayName: 'Raam & Vorm',
        primaryCategoryId: 'ramen-deuren',
        specialisations: ['Ramen', 'Buitendeuren'],
        city: 'Leuven',
        province: 'Vlaams-Brabant',
        visitLabel: 'op afspraak',
        capacityLabel: 'Nieuwe projecten mogelijk',
        capacityId: 'available',
        demoRating: { rating: 4.9, count: 12 },
        coverUrl: COVERS.facade,
        gallery: [COVERS.facade, COVERS.residence, COVERS.dak2],
        intro: 'Vervanging en plaatsing van ramen en buitendeuren met focus op isolatie en afwerking.',
        strength: 'Isolerende ramen',
        prefer: 'Nette plaatsing'
      },
      {
        slug: 'demo-therma-isolatie',
        displayName: 'Therma Isolatie',
        primaryCategoryId: 'isolatie',
        specialisations: ['Dakisolatie', 'Muurisolatie'],
        city: 'Hasselt',
        province: 'Limburg',
        visitLabel: 'binnen 2 weken',
        capacityLabel: 'Nieuwe projecten mogelijk',
        capacityId: 'available',
        demoRating: {rating:4.7,count:16},
        coverUrl: COVERS.dak2,
        gallery: [COVERS.dak2, COVERS.dak3, COVERS.dak],
        intro: 'Isolatieprojecten voor dak en muren, gericht op comfortverbetering en duidelijke uitvoeringsstappen.',
        strength: 'Dakisolatie',
        prefer: 'Duidelijke stappen'
      },
      {
        slug: 'demo-warmte-atelier',
        displayName: 'Warmte Atelier',
        primaryCategoryId: 'verwarming',
        specialisations: ['Warmtepompen', 'Centrale verwarming'],
        city: 'Brugge',
        province: 'West-Vlaanderen',
        visitLabel: 'vanaf oktober',
        capacityLabel: 'Beperkt beschikbaar',
        capacityId: 'limited',
        demoRating: { rating: 4.8, count: 27 },
        coverUrl: COVERS.residence,
        gallery: [COVERS.residence, COVERS.facade, COVERS.kitchen2],
        intro: 'Installatie en vernieuwing van verwarmingssystemen, inclusief warmtepomptrajecten.',
        strength: 'Warmtepompen',
        prefer: 'Woningrenovatie'
      },
      {
        slug: 'demo-volt-en-woning',
        displayName: 'Volt & Woning',
        primaryCategoryId: 'elektriciteit',
        specialisations: ['Elektrische renovatie', 'Laadpalen'],
        city: 'Aalst',
        province: 'Oost-Vlaanderen',
        visitLabel: 'op aanvraag',
        capacityLabel: 'Op aanvraag',
        capacityId: 'limited',
        demoRating: { rating: 4.6, count: 15 },
        coverUrl: COVERS.residence,
        gallery: [COVERS.residence, COVERS.kitchen3, COVERS.facade],
        intro: 'Elektrische renovatie en laadinfra voor woningen, met aandacht voor keuring en veiligheid.',
        strength: 'Laadpalen',
        prefer: 'Keuring inbegrepen'
      },
      {
        slug: 'demo-gevelwerk-studio',
        displayName: 'Gevelwerk Studio',
        primaryCategoryId: 'gevel',
        specialisations: ['Gevelrenovatie', 'Voegwerken'],
        city: 'Sint-Niklaas',
        province: 'Oost-Vlaanderen',
        visitLabel: 'op afspraak',
        capacityLabel: 'Nieuwe projecten mogelijk',
        capacityId: 'available',
        demoRating: {rating:4.8,count:21},
        coverUrl: COVERS.facade,
        gallery: [COVERS.facade, COVERS.residence, COVERS.dak3],
        intro: 'Gevelrenovatie en voegwerken met zorg voor uitstraling, bescherming en nette werfafwerking.',
        strength: 'Voegwerken',
        prefer: 'Nette werf'
      },
      {
        slug: 'demo-vloer-en-materie',
        displayName: 'Vloer & Materie',
        primaryCategoryId: 'vloeren',
        specialisations: ['Tegelvloeren', 'Parket'],
        city: 'Kortrijk',
        province: 'West-Vlaanderen',
        visitLabel: 'binnen 2 weken',
        capacityLabel: 'Nieuwe projecten mogelijk',
        capacityId: 'available',
        demoRating: { rating: 4.7, count: 22 },
        coverUrl: COVERS.kitchen2,
        gallery: [COVERS.kitchen2, COVERS.bath2, COVERS.kitchen3],
        intro: 'Plaatsing van tegelvloeren en parket met focus op ondergrond, afwerking en duurzame materialen.',
        strength: 'Parket',
        prefer: 'Duurzame materialen'
      },
      {
        slug: 'demo-lijn-schilderwerken',
        displayName: 'Lijn Schilderwerken',
        primaryCategoryId: 'schilderwerken',
        specialisations: ['Binnenschilderwerk', 'Buitenschilderwerk'],
        city: 'Brussel',
        province: 'Brussel',
        visitLabel: 'op aanvraag',
        capacityLabel: 'Op aanvraag',
        capacityId: 'limited',
        demoRating: { rating: 4.9, count: 36 },
        coverUrl: COVERS.residence,
        gallery: [COVERS.residence, COVERS.facade, COVERS.kitchen],
        intro: 'Binnen- en buitenschilderwerk met nette voorbereiding, duurzame producten en strakke afwerking.',
        strength: 'Strakke afwerking',
        prefer: 'Binnen & buiten'
      }
    ];

    return defs.map(function (d) {
      var chips = (d.specialisations || []).slice();
      var priceLine = MARKET[d.primaryCategoryId] || 'Prijs op aanvraag';
      var google = null;
      if (d.demoRating && d.demoRating.rating != null && d.demoRating.count != null) {
        google = {
          show: true,
          status: 'live',
          rating: d.demoRating.rating,
          count: d.demoRating.count
        };
      }
      return {
        slug: d.slug,
        profilePath: d.profilePath || null,
        displayName: d.displayName,
        primaryCategoryId: d.primaryCategoryId,
        coverUrl: d.coverUrl,
        serviceChips: chips,
        serviceAreaText: d.city + (d.province ? ' · ' + d.province : ''),
        visitLabel: d.visitLabel,
        illustrative: true,
        isSample: true,
        topChoice: !!d.topChoice,
        google: google,
        city: d.city,
        province: d.province || '',
        intro: d.intro || '',
        strength: d.strength || '',
        prefer: d.prefer || '',
        yearsActive: d.yearsActive || null,
        teamSize: d.teamSize || null,
        capacityId: d.capacityId || 'available',
        capacityLabel: d.capacityLabel || 'Nieuwe projecten mogelijk',
        gallery: d.gallery || [d.coverUrl],
        priceLine: priceLine,
        pricing: priceLine === 'Prijs op aanvraag'
          ? [{ serviceLabel: 'Richtprijs', displayString: 'Prijs op aanvraag', priceSource: 'partner', priceSourceLabel: 'ELYAN marktindicatie · geen offerte' }]
          : [{ serviceLabel: 'Richtprijs', displayString: priceLine, priceSource: 'partner', priceSourceLabel: 'ELYAN marktindicatie · geen offerte' }],
        services: chips.map(function (label, i) {
          return { id: 'svc-' + i, label: label };
        })
      };
    });
  }


  window.EYShowroom={cards:showroomCards,mark:showMark,seed:d1OfficialDemoSeed};
})();
