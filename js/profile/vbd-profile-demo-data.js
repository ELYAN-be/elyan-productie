/**
 * Demo-only contractor profile payload for /vakbedrijf-demo.
 * Clearly marked as exampleData — never used as live partner invent.
 */
(function (global) {
  'use strict';

  var DEMO = {
    exampleData: true,
    schemaVersion: 1,
    slug: 'noord-dakatelier',
    displayName: 'Noord Dakatelier',
    legalName: 'Noord Dakatelier BV',
    logoUrl: '',
    website: 'https://www.example.com',
    category: 'Dakwerken',
    categories: [
      { id: 'dakwerken', label: 'Dakwerken' },
      { id: 'isolatie', label: 'Isolatie' },
      { id: 'gevel', label: 'Gevelwerken' },
      { id: 'zonnepanelen', label: 'Zonnepanelen' }
    ],
    verified: true,
    place: 'Antwerpen',
    countryCode: 'BE',
    locale: 'nl-BE',
    currency: 'EUR',
    description:
      'Noord Dakatelier is gespecialiseerd in dakrenovaties en dakisolatie in Antwerpen en omgeving. Met 18 jaar ervaring en een eigen team begeleiden ze projecten van de eerste inspectie tot de uiteindelijke oplevering.',
    foundedYear: '2006',
    yearsActive: 18,
    specialties: ['Hellende daken', 'Dakisolatie', 'Noodherstellingen'],
    strengths: ['Eigen plaatsingsteam', 'Duidelijke planning', 'Premiebegeleiding'],
    clientTypes: ['Particulieren', 'VME', 'Kmo’s'],
    serviceAreaText: 'Actief in Antwerpen en omgeving.',
    languages: ['Nederlands', 'Frans', 'Engels'],
    stats: {
      employees: 14,
      installTeams: 3,
      advisors: 2,
      projectsCompleted: 860,
      branches: 1,
      yearlyCapacity: 120
    },
    facilities: [
      'free_quote', 'non_binding_quote', 'free_visit', 'own_staff',
      'premium_guidance', 'aftercare', 'urgent', 'fixed_contact',
      'waste', 'multilingual', 'residential', 'business'
    ],
    photos: [
      { src: '/assets/photos/hero.jpg', alt: 'Hellend dak', kind: 'project', caption: 'Volledige dakrenovatie' },
      { src: '/assets/photos/why.jpg', alt: 'Renovatie-detail', kind: 'project', caption: 'Afwerking nok' },
      { src: '/assets/photos/editorial.jpg', alt: 'Afwerking', kind: 'company', caption: 'Op de werf' },
      { src: '/assets/photos/about.jpg', alt: 'Vakwerk', kind: 'team', caption: 'Plaatsingsteam' },
      { src: '/assets/photos/elyan-hero-craftsman-workbench.jpg', alt: 'Atelier', kind: 'company', caption: 'Atelier' }
    ],
    services: [
      {
        id: 'dak-renovatie',
        categoryId: 'dakwerken',
        label: 'Dakrenovatie hellend dak',
        work: 'Dakrenovatie hellend dak',
        text: 'Vernieuwing van bestaande daken, inclusief onderdak en afwerking.',
        features: ['Onderdak', 'Pannen of leien', 'Regenafvoer optioneel']
      },
      {
        id: 'dak-isolatie',
        categoryId: 'isolatie',
        label: 'Dakisolatie',
        work: 'Dakisolatie',
        text: 'Isolatie van hellende en platte daken, inclusief luchtdichting.',
        features: ['Hellend & plat', 'Premiebegeleiding']
      },
      {
        id: 'nood',
        categoryId: 'dakwerken',
        label: 'Noodherstelling',
        work: 'Noodherstelling',
        text: 'Snelle interventie bij lekken of stormschade.',
        features: ['Dringend', 'Tijdelijke afdichting']
      },
      {
        id: 'gevel',
        categoryId: 'gevel',
        label: 'Gevelrenovatie',
        work: 'Gevelrenovatie',
        text: 'Gevelwerken in combinatie met dakprojecten.',
        features: ['Steigercoördinatie']
      },
      {
        id: 'pv',
        categoryId: 'zonnepanelen',
        label: 'Zonnepanelen (plaatsing)',
        work: 'Zonnepanelen',
        text: 'Plaatsing in samenwerking met gecertificeerde partners.',
        features: ['Na dakrenovatie']
      }
    ],
    rates: [
      {
        id: 'r1', name: 'Dakrenovatie hellend dak', label: 'Dakrenovatie hellend dak',
        model: 'range', type: 'range',
        min: 95, max: 145, unit: '/m²', currency: 'EUR', vatIncluded: true, vat: 'incl',
        materialsIncluded: true, installIncluded: true,
        conditions: 'Incl. materiaal en plaatsing',
        sheetCond: 'Inclusief materiaal en plaatsing',
        includes: ['Uitbraak bestaande bedekking', 'Nieuw onderdak', 'Nieuwe bedekking'],
        excludes: ['Zinkwerk maatwerk', 'Asbestverwijdering'],
        updatedAt: '2026-11-01',
        text: 'Vernieuwing van bestaande daken. Exacte prijs na opmeting.'
      },
      {
        id: 'r2', name: 'Dakisolatie', label: 'Dakisolatie', model: 'from', type: 'from',
        amount: 55, unit: '/m²', currency: 'EUR', vatIncluded: true, vat: 'incl',
        materialsIncluded: true, installIncluded: true,
        minimumOrder: 'Vanaf 40 m²',
        conditions: 'Vanaf 40 m²',
        updatedAt: '2026-11-01'
      },
      {
        id: 'r3', name: 'Noodherstelling', label: 'Noodherstelling', model: 'from', type: 'from',
        amount: 180, unit: '/interventie', currency: 'EUR', vatIncluded: true, vat: 'incl',
        travelCost: 'Verplaatsing inbegrepen tot 25 km',
        conditions: 'Verplaatsing inbegrepen tot 25 km',
        updatedAt: '2026-11-01'
      },
      {
        id: 'r4', name: 'Maatwerk / complexe daken', label: 'Maatwerk / complexe daken',
        model: 'on_request', type: 'on_request', onRequest: true,
        currency: 'EUR', conditions: 'Prijs na beoordeling', updatedAt: '2026-11-01'
      }
    ],
    projects: [
      {
        id: 'p1', title: 'Volledige dakrenovatie rijwoning',
        categoryId: 'dakwerken', categoryLabel: 'Dakwerken',
        place: 'Antwerpen', year: '2025', area: '118 m²',
        budgetLabel: '€ 14.000 – € 18.000', duration: '9 werkdagen',
        description: 'Hellend dak vernieuwd met isolatie en nieuwe pannen.',
        materials: ['Keramic pannendak', 'Dampopen onderdak'],
        src: '/assets/photos/hero.jpg',
        photos: [
          { src: '/assets/photos/hero.jpg', alt: 'Dak na renovatie', kind: 'project' },
          { src: '/assets/photos/why.jpg', alt: 'Detail afwerking', kind: 'project' }
        ],
        beforeAfter: [
          { src: '/assets/photos/about.jpg', alt: 'Dak voor renovatie', phase: 'before' },
          { src: '/assets/photos/hero.jpg', alt: 'Dak na renovatie', phase: 'after' }
        ]
      },
      {
        id: 'p2', title: 'Dakisolatie + zinkwerk',
        categoryId: 'isolatie', categoryLabel: 'Isolatie',
        place: 'Schilde', year: '2024', area: '86 m²',
        duration: '6 werkdagen',
        description: 'Isolatie van binnenuit met luchtdichting en nieuwe zinken goten.',
        src: '/assets/photos/why.jpg',
        photos: [{ src: '/assets/photos/why.jpg', alt: 'Isolatiewerken' }]
      },
      {
        id: 'p3', title: 'Stormschade noodherstelling',
        categoryId: 'dakwerken', categoryLabel: 'Dakwerken',
        place: 'Brasschaat', year: '2025',
        description: 'Tijdelijke afdichting en definitieve herstelling na storm.',
        src: '/assets/photos/editorial.jpg',
        photos: [{ src: '/assets/photos/editorial.jpg', alt: 'Noodherstelling' }]
      }
    ],
    availability: {
      statusId: 'limited',
      statusLabel: 'Beperkt beschikbaar',
      nextVisitLabel: 'Eerstvolgend plaatsbezoek: binnen 5 werkdagen',
      workStartLabel: 'Indicatieve start werkzaamheden: maart 2026',
      responseTimeLabel: 'Gemiddelde reactietijd: binnen 24 uur',
      durationHint: 'Uitvoering dakrenovatie: doorgaans 5–12 werkdagen',
      updatedAt: '2026-12-16',
      visitFree: true,
      visitNote: 'Een aanvraag via ELYAN is nog geen bevestigde afspraak.'
    },
    process: [
      { title: 'Kennismaking', text: 'Korte intake over je project en timing.' },
      { title: 'Plaatsbezoek', text: 'Inspectie op locatie en opmeting.' },
      { title: 'Offerte', text: 'Gedetailleerde offerte met planning.' },
      { title: 'Voorbereiding', text: 'Materialen en steigerplanning.' },
      { title: 'Uitvoering', text: 'Werken door eigen team.' },
      { title: 'Oplevering', text: 'Nazicht samen met jou.' },
      { title: 'Nazorg', text: 'Garantieopvolging en onderhoudstips.' }
    ],
    verification: {
      badge: true,
      checked: [
        'Bedrijfsregistratie gecontroleerd',
        'Identiteit zaakvoerder geverifieerd',
        'Verzekering burgerlijke aansprakelijkheid bevestigd'
      ],
      selfDeclared: [
        'Fabrikantcertificeringen opgegeven door het vakbedrijf',
        'Garantietermijnen zoals vermeld door het vakbedrijf'
      ],
      guarantees: [
        '10 jaar waterdichtheid op dakwerken (voorwaarden van toepassing)',
        '2 jaar dienst na verkoop op plaatsingsfouten'
      ]
    },
    branches: [
      {
        id: 'hq',
        label: 'Hoofdvestiging Antwerpen',
        city: 'Antwerpen',
        countryCode: 'BE',
        address: 'Voorbeeldstraat 12, 2000 Antwerpen'
      }
    ],
    areas: [
      {
        id: 'antwerpen-metro',
        label: 'Antwerpen en omgeving',
        countryCode: 'BE',
        kind: 'metro',
        postalRanges: ['2000-2180', '2500-2660'],
        radiusKm: 35
      }
    ],
    contact: {
      commercialName: 'Noord Dakatelier',
      legalName: 'Noord Dakatelier BV',
      companyNumber: 'BE 0123.456.789',
      vatNumber: 'BE 0123.456.789',
      address: 'Voorbeeldstraat 12, 2000 Antwerpen',
      phone: '+32 3 000 00 00',
      email: 'info@example.com',
      website: 'https://www.example.com',
      hours: 'Ma–vr 08:00–17:00',
      languages: ['Nederlands', 'Frans', 'Engels'],
      social: {
        facebook: 'https://www.facebook.com/',
        instagram: 'https://www.instagram.com/',
        linkedin: '',
        youtube: ''
      }
    },
    google: { show: true, status: 'live', rating: 4.9, count: 31 },
    reviews: {
      source: 'example',
      example: true,
      rating: 4.9,
      count: 31,
      distribution: [0, 0, 1, 4, 26],
      reviews: [
        {
          name: 'Sofie M.', stars: 5,
          text: 'Nette planning en degelijk dakwerk. Duidelijke communicatie van begin tot oplevering.',
          date: '2025-09-12', category: 'Dakrenovatie', source: 'elyan', verified: true,
          dimensions: { quality: 5, communication: 5, value: 4, reliability: 5, cleanliness: 5 }
        },
        {
          name: 'Pieter V.', stars: 5,
          text: 'Isolatie correct uitgevoerd. Team was stipt en liet alles proper achter.',
          date: '2025-06-03', category: 'Dakisolatie', source: 'elyan', verified: true
        },
        {
          name: 'Annelies D.', stars: 4,
          text: 'Goede opvolging en heldere prijsafspraak. Kleine vertraging door weersomstandigheden.',
          date: '2025-03-21', category: 'Dakrenovatie', source: 'example', verified: false
        }
      ]
    },
    /* legacy keys consumed by existing demo scripts */
    name: 'Noord Dakatelier',
    primaryCategoryLabel: 'Dakwerken',
    yearsActive: 18,
    elyanVerified: true,
    startTerm: 'maart 2026',
    availabilityLabel: 'Beperkt beschikbaar',
    story: {
      intro: 'Noord Dakatelier is gespecialiseerd in dakrenovaties en dakisolatie in Antwerpen en omgeving. Met 18 jaar ervaring en een eigen team begeleiden ze projecten van de eerste inspectie tot de uiteindelijke oplevering.'
    },
    pingDone: 'Aanvraag ontvangen. Wacht op bevestiging van het vakbedrijf.'
  };

  if (!global.VBD_COMPANY) {
    global.VBD_COMPANY = DEMO;
  }
  if (!global.ELYAN_PROFILE_REVIEWS) {
    global.ELYAN_PROFILE_REVIEWS = DEMO.reviews;
  }
  global.ELYAN_PROFILE_DEMO = DEMO;
})(typeof window !== 'undefined' ? window : globalThis);
