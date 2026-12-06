/**
 * ELYAN Business — isolated interactive demo store (Dakwerken Van Hecke).
 * Active only with ?voorbeeld=1 on safe preview hosts. sessionStorage only.
 * Never writes production APIs, emails, or payments.
 */
(function (root) {
  'use strict';

  var KEY = 'elyan_eb_demo_v1';
  var COMPANY = 'Dakwerken Van Hecke';
  var BOOKING_SLUG = 'dakwerken-van-hecke';
  var STORE_VERSION = 7;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function toYmd(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function resolveApptYmd(dateKey) {
    if (!dateKey) return toYmd(new Date());
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(dateKey))) return String(dateKey);
    var now = new Date();
    var base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (dateKey === 'today') return toYmd(base);
    if (dateKey === 'tomorrow') {
      base.setDate(base.getDate() + 1);
      return toYmd(base);
    }
    /* planned / request without concrete day → treat as today for calendar placement */
    return toYmd(base);
  }

  function seed() {
    var now = new Date();
    var todayYmd = toYmd(now);
    var tom = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    var tomorrowYmd = toYmd(tom);
    return {
      version: STORE_VERSION,
      company: COMPANY,
      booking: {
        slug: BOOKING_SLUG,
        url: '/b/' + BOOKING_SLUG + '?voorbeeld=1',
        // Preview maps /b/dakwerken-van-hecke → professionals/demo-booking.html
        active: true,
        label: 'Persoonlijke aanvraaglink'
      },
      customers: [
        {
          id: 'c-sofie',
          name: 'Sofie Peeters',
          phone: '+32 470 11 22 33',
          email: 'sofie.peeters@example.be',
          city: 'Mechelen',
          address: 'Grote Markt 12, 2800 Mechelen',
          source: 'elyan',
          status: 'active',
          notes: [],
          activity: [{ at: '2026-11-20T09:12:00', kind: 'created', text: 'Klant aangemaakt' }],
          createdAt: '2026-11-20T09:12:00'
        },
        {
          id: 'c-tom',
          name: 'Tom Jacobs',
          phone: '+32 486 55 66 77',
          email: 'tom.jacobs@example.be',
          city: 'Bonheiden',
          address: 'Dorpsstraat 8, 2820 Bonheiden',
          source: 'booking_link',
          status: 'active',
          notes: [{ id: 'n-tom-1', text: 'Klant verkiest contact via WhatsApp buiten kantooruren.', at: '2026-12-01T16:40:00' }],
          activity: [{ at: '2026-11-02T11:00:00', kind: 'created', text: 'Klant aangemaakt' }],
          createdAt: '2026-11-02T11:00:00'
        },
        {
          id: 'c-els',
          name: 'Els Vermeulen',
          phone: '+32 474 98 76 54',
          email: 'els.vermeulen@example.be',
          city: 'Putte',
          address: 'Nieuwstraat 4, 2580 Putte',
          source: 'phone',
          status: 'active',
          notes: [],
          activity: [{ at: '2026-12-05T14:30:00', kind: 'created', text: 'Klant aangemaakt' }],
          createdAt: '2026-12-05T14:30:00'
        },
        {
          id: 'c-mark',
          name: 'Mark De Smet',
          phone: '+32 473 22 11 00',
          email: 'mark.desmet@example.be',
          city: 'Sint-Katelijne-Waver',
          address: 'Stationslaan 21, 2860 Sint-Katelijne-Waver',
          source: 'elyan',
          status: 'active',
          notes: [],
          activity: [{ at: '2026-12-06T08:15:00', kind: 'created', text: 'Klant aangemaakt' }],
          createdAt: '2026-12-06T08:15:00'
        },
        {
          id: 'c-lien',
          name: 'Lien Coppens',
          phone: '+32 478 33 44 55',
          email: 'lien.coppens@example.be',
          city: 'Willebroek',
          address: 'Kerkstraat 9, 2830 Willebroek',
          source: 'elyan',
          status: 'active',
          notes: [],
          activity: [{ at: '2026-11-18T10:05:00', kind: 'created', text: 'Klant aangemaakt' }],
          createdAt: '2026-11-18T10:05:00'
        },
        {
          id: 'c-archived',
          name: 'Jan Verbruggen',
          phone: '+32 475 00 11 22',
          email: 'jan.verbruggen@example.be',
          city: 'Boom',
          address: 'Industrieweg 3, 2850 Boom',
          source: 'own_network',
          status: 'archived',
          notes: [],
          activity: [
            { at: '2025-09-12T10:00:00', kind: 'created', text: 'Klant aangemaakt' },
            { at: '2026-10-02T09:20:00', kind: 'archived', text: 'Klant gearchiveerd' }
          ],
          createdAt: '2025-09-12T10:00:00',
          archivedAt: '2026-10-02T09:20:00'
        }
      ],
      opportunities: [
        {
          id: 'o-sofie',
          customerId: 'c-sofie',
          title: 'Dakrenovatie',
          city: 'Mechelen',
          status: 'quoted',
          source: 'elyan',
          estimateEur: 42200,
          customerBudgetEur: null,
          preferredExecution: null,
          summary: 'Volledige dakrenovatie hellend dak, inclusief onderdak en pannen.',
          needsResponse: false,
          openedAt: '2026-12-06',
          attachments: 1,
          notes: []
        },
        {
          id: 'o-tom',
          customerId: 'c-tom',
          title: 'Dakisolatie',
          city: 'Bonheiden',
          status: 'won',
          source: 'booking_link',
          estimateEur: 18450,
          customerBudgetEur: null,
          preferredExecution: null,
          summary: 'Dakisolatie langs binnen + dampfolie, woning 1960.',
          needsResponse: false,
          openedAt: '2026-12-04',
          attachments: 2,
          notes: ['Ventilatieroosters meenemen in werfbespreking.']
        },
        {
          id: 'o-els',
          customerId: 'c-els',
          title: 'Dakgoot en isolatie',
          city: 'Putte',
          status: 'new',
          source: 'phone',
          estimateEur: 9800,
          customerBudgetEur: null,
          preferredExecution: null,
          summary: 'Lekkende dakgoot en bijkomende zolderisolatie.',
          needsResponse: true,
          openedAt: '2026-12-05',
          attachments: 0,
          notes: []
        },
        {
          id: 'o-mark',
          customerId: 'c-mark',
          title: 'Platte dak renovatie',
          city: 'Sint-Katelijne-Waver',
          status: 'new',
          source: 'elyan',
          estimateEur: 27600,
          customerBudgetEur: null,
          preferredExecution: null,
          summary: 'Marketplace-aanvraag plat dak EPDM, garage + aanbouw.',
          needsResponse: true,
          openedAt: '2026-12-06',
          attachments: 0,
          notes: []
        },
        {
          id: 'o-lien',
          customerId: 'c-lien',
          title: 'Dakvensters en isolatie',
          city: 'Willebroek',
          status: 'won',
          source: 'elyan',
          estimateEur: 21800,
          customerBudgetEur: null,
          preferredExecution: null,
          summary: 'Marketplace-opdracht: drie dakvensters + zolderisolatie.',
          needsResponse: false,
          openedAt: '2026-11-18',
          attachments: 1,
          notes: []
        }
      ],
      appointments: [
        {
          id: 'a-sofie',
          opportunityId: 'o-sofie',
          customerId: 'c-sofie',
          date: todayYmd,
          time: '09:00',
          durationMinutes: null,
          title: 'Plaatsbezoek',
          place: 'Dakrenovatie • Mechelen',
          status: 'confirmed',
          notes: '',
          photos: 0
        },
        {
          id: 'a-tom',
          opportunityId: 'o-tom',
          customerId: 'c-tom',
          date: todayYmd,
          time: '14:30',
          durationMinutes: null,
          title: 'Werfbespreking',
          place: 'Dakisolatie • Bonheiden',
          status: 'confirmed',
          notes: 'Klant vraagt extra ventilatieroosters te bekijken.',
          photos: 2
        },
        {
          id: 'a-els-req',
          opportunityId: 'o-els',
          customerId: 'c-els',
          date: tomorrowYmd,
          time: '10:30',
          durationMinutes: null,
          title: 'Gewenst plaatsbezoek',
          place: 'Dakgoot • Putte',
          status: 'requested',
          notes: '',
          photos: 0
        }
      ],
      blockedSlots: [],
      quotes: [
        {
          id: 'q-sofie',
          opportunityId: 'o-sofie',
          customerId: 'c-sofie',
          title: 'Offerte dakrenovatie Mechelen',
          amountEur: 42200,
          status: 'sent',
          sentAt: '2026-11-28',
          followUpDue: true
        },
        {
          id: 'q-tom',
          opportunityId: 'o-tom',
          customerId: 'c-tom',
          title: 'Offerte dakisolatie Bonheiden',
          amountEur: 18450,
          status: 'accepted',
          sentAt: '2026-11-10',
          followUpDue: false
        },
        {
          id: 'q-open-2',
          opportunityId: 'o-mark',
          customerId: 'c-mark',
          title: 'Concept offerte plat dak',
          amountEur: 16000,
          status: 'draft',
          sentAt: null,
          followUpDue: false
        },
        {
          id: 'q-lien',
          opportunityId: 'o-lien',
          customerId: 'c-lien',
          title: 'Offerte dakvensters Willebroek',
          amountEur: 21800,
          status: 'accepted',
          sentAt: '2026-11-22',
          followUpDue: false
        }
      ],
      projects: [
        {
          id: 'p-tom',
          quoteId: 'q-tom',
          opportunityId: 'o-tom',
          customerId: 'c-tom',
          title: 'Dakisolatie Bonheiden',
          status: 'active',
          progress: 45,
          city: 'Bonheiden',
          valueEur: 18450,
          source: 'elyan',
          startDate: '2026-11-24',
          endDate: '2026-12-18',
          phases: [
            { id: 'ph-tom-1', title: 'Voorbereiding', done: true },
            { id: 'ph-tom-2', title: 'Isolatie plaatsen', done: false },
            { id: 'ph-tom-3', title: 'Afwerking en oplevering', done: false }
          ],
          notes: [
            {
              id: 'pn-tom-1',
              text: 'Extra ventilatieroosters meenemen bij volgende werfbezoek.',
              at: '2026-12-01T16:40:00'
            }
          ],
          documents: [
            { id: 'pd-tom-1', name: 'Werfplan.pdf', at: '2026-11-20T10:00:00' },
            { id: 'pd-tom-2', name: 'Materiaallijst.xlsx', at: '2026-11-22T09:15:00' }
          ],
          photos: [{ id: 'pp-tom-1', name: 'Voorgevel.jpg', at: '2026-11-25T14:00:00' }],
          createdAt: '2026-11-18T12:00:00'
        },
        {
          id: 'p-lien',
          quoteId: 'q-lien',
          opportunityId: 'o-lien',
          customerId: 'c-lien',
          title: 'Dakvensters Willebroek',
          status: 'active',
          progress: 20,
          city: 'Willebroek',
          valueEur: 21800,
          source: 'elyan',
          startDate: '2026-12-08',
          endDate: '2026-12-12',
          phases: [
            { id: 'ph-lien-1', title: 'Voorbereiding', done: true },
            { id: 'ph-lien-2', title: 'Uitvoering dakwerken', done: false },
            { id: 'ph-lien-3', title: 'Afwerking en oplevering', done: false }
          ],
          notes: [
            { id: 'pn-lien-1', text: 'Klant vraagt stille uren tussen 12–13u.', at: '2026-12-05T11:20:00' }
          ],
          documents: [
            { id: 'pd-lien-1', name: 'Opmeting.pdf', at: '2026-11-28T10:00:00' },
            { id: 'pd-lien-2', name: 'Technische fiche Velux.pdf', at: '2026-11-29T15:30:00' },
            { id: 'pd-lien-3', name: 'Veiligheidsfiche.pdf', at: '2026-12-01T08:45:00' }
          ],
          photos: [
            { id: 'pp-lien-1', name: 'Zolder.jpg', at: '2026-11-28T11:00:00' },
            { id: 'pp-lien-2', name: 'Dakvlak.jpg', at: '2026-11-28T11:05:00' }
          ],
          createdAt: '2026-11-22T12:00:00'
        },
        {
          id: 'p-mark-own',
          quoteId: 'q-mark',
          opportunityId: 'o-mark',
          customerId: 'c-mark',
          title: 'Plat dak renovatie',
          status: 'active',
          progress: 10,
          city: 'Sint-Katelijne-Waver',
          valueEur: 16000,
          source: 'elyan',
          startDate: '2026-12-15',
          endDate: '2026-12-22',
          phases: [
            { id: 'ph-mark-1', title: 'Voorbereiding', done: false },
            { id: 'ph-mark-2', title: 'Uitvoering dakwerken', done: false },
            { id: 'ph-mark-3', title: 'Afwerking en oplevering', done: false }
          ],
          notes: [],
          documents: [],
          photos: [],
          createdAt: '2026-12-06T12:30:00'
        },
        {
          id: 'p-demo-2',
          quoteId: null,
          opportunityId: null,
          customerId: 'c-sofie',
          title: 'Onderhoud hellend dak (nazorg)',
          status: 'planned',
          progress: 0,
          city: 'Mechelen',
          valueEur: 2400,
          source: 'own',
          startDate: '2027-01-12',
          endDate: '2027-01-12',
          phases: [
            { id: 'ph-sof-1', title: 'Inspectie', done: false },
            { id: 'ph-sof-2', title: 'Onderhoudswerken', done: false },
            { id: 'ph-sof-3', title: 'Nazorg', done: false }
          ],
          notes: [],
          documents: [],
          photos: [],
          createdAt: '2026-12-02T09:00:00'
        },
        {
          id: 'p-els-plan',
          quoteId: null,
          opportunityId: 'o-els',
          customerId: 'c-els',
          title: 'Dakgoot herstel',
          status: 'planned',
          progress: 0,
          city: 'Putte',
          valueEur: 3850,
          source: 'own',
          startDate: '2027-01-20',
          endDate: '2027-01-21',
          phases: [
            { id: 'ph-els-1', title: 'Voorbereiding', done: false },
            { id: 'ph-els-2', title: 'Uitvoering', done: false },
            { id: 'ph-els-3', title: 'Oplevering', done: false }
          ],
          notes: [],
          documents: [{ id: 'pd-els-1', name: 'Offerte-concept.pdf', at: '2026-12-05T16:00:00' }],
          photos: [],
          createdAt: '2026-12-05T16:00:00'
        },
        {
          id: 'p-done-1',
          quoteId: null,
          opportunityId: null,
          customerId: 'c-tom',
          title: 'Noodherstel stormschade',
          status: 'completed',
          progress: 100,
          city: 'Bonheiden',
          valueEur: 6200,
          source: 'own',
          startDate: '2026-10-02',
          endDate: '2026-10-04',
          phases: [
            { id: 'ph-d1-1', title: 'Noodafdichting', done: true },
            { id: 'ph-d1-2', title: 'Herstel', done: true },
            { id: 'ph-d1-3', title: 'Oplevering', done: true }
          ],
          notes: [],
          documents: [{ id: 'pd-d1-1', name: 'Opleverfiche.pdf', at: '2026-10-04T17:00:00' }],
          photos: [{ id: 'pp-d1-1', name: 'Na herstel.jpg', at: '2026-10-04T16:30:00' }],
          createdAt: '2026-10-01T08:00:00',
          completedAt: '2026-10-04T17:00:00'
        }
      ],
      tasks: [
        { id: 't1', text: '2 aanvragen vragen een reactie', href: '/professionals/dashboard', kind: 'request' },
        { id: 't2', text: 'Opvolging offerte Sofie Peeters', href: '/professionals/offertes?id=q-sofie', kind: 'quote' },
        { id: 't3', text: 'Bevestig gewenst plaatsbezoek Els Vermeulen', href: '/professionals/planning?id=a-els-req', kind: 'appointment' }
      ],
      finance: {
        potentialEur: 148500,
        potentialBasis: '18 lopende aanvragen (illustratief)',
        potentialMom: '+24% t.o.v. vorige maand',
        wonEur: 48200,
        wonMom: '+12%',
        revenueYtdEur: 96850,
        revenueMom: '+18%',
        conversionPct: 31,
        openQuotesEur: 76650,
        newRequests: 4,
        activeProjects: 12,
        invoicedEur: null,
        collectedEur: null,
        note: 'Illustratieve demo-cijfers. Gefactureerd/geïnd blijven onbekend (geen nep-nullen).'
      },
      /* Illustrative marketplace channel stats — not production telemetry. */
      elyanMonth: {
        periodLabel: 'December 2026',
        profileVisits: 186,
        contactActions: 41,
        contactActionsNote:
          'Contactacties = klikken op bel/mail of vrijgave van contactgegevens. Geen afgeronde gesprekken.',
        requestsReceived: null,
        wonCount: null,
        wonValueEur: null,
        ownRequestsReceived: null,
        ownWonCount: null,
        ownWonValueEur: null,
        appointmentsConfirmed: null,
        appointmentsCompleted: null,
        quotesSent: null,
        history: {
          labels: ['Aug', 'Sep', 'Okt', 'Nov', 'Dec'],
          profileVisits: [112, 128, 141, 159, 186],
          contactActions: [22, 27, 31, 36, 41],
          requestsElyan: [3, 4, 5, 4, 2],
          requestsOwn: [1, 2, 2, 3, 2],
          wonValueElyan: [0, 12400, 0, 21800, 0],
          wonValueOwn: [8200, 0, 15400, 0, 18450]
        },
        trackingGaps: [
          'Profielbezoeken en contactacties zijn in productie nog niet betrouwbaar gekoppeld aan Business.',
          'Contactacties tellen geen gesprekken, offertes of gewonnen opdrachten.',
          'Gewonnen opdrachtwaarde via ELYAN is contractwaarde — geen omzet of winst.'
        ],
        illustrative: true
      },
      log: []
    };
  }

  function isElyanSource(source) {
    return String(source || '') === 'elyan';
  }

  function isOwnSource(source) {
    var s = String(source || '');
    return s === 'booking_link' || s === 'phone' || s === 'own_network' || s === 'manual';
  }

  /** Derive ELYAN-month summary from linked demo records + illustrative visit/click stats. */
  function elyanMonthSummary(data) {
    data = data || load();
    var base = data.elyanMonth || {};
    var opps = data.opportunities || [];
    var quotes = data.quotes || [];
    var appts = data.appointments || [];
    var elyanOpps = opps.filter(function (o) {
      return isElyanSource(o.source);
    });
    var ownOpps = opps.filter(function (o) {
      return isOwnSource(o.source);
    });
    var elyanWon = elyanOpps.filter(function (o) {
      return o.status === 'won';
    });
    var ownWon = ownOpps.filter(function (o) {
      return o.status === 'won';
    });
    function sumEstimates(list) {
      var total = 0;
      list.forEach(function (o) {
        var q = null;
        quotes.forEach(function (item) {
          if (!q && item.opportunityId === o.id && item.status === 'accepted') q = item;
        });
        var v = q && q.amountEur != null ? q.amountEur : o.estimateEur;
        if (v != null && isFinite(v)) total += Number(v);
      });
      return total;
    }
    var quotesSent = quotes.filter(function (q) {
      return q.status === 'sent' || q.status === 'accepted' || q.status === 'rejected';
    }).length;
    var confirmed = appts.filter(function (a) {
      return a.status === 'confirmed' || a.status === 'completed';
    }).length;
    var completed = appts.filter(function (a) {
      return a.status === 'completed';
    }).length;
    return {
      periodLabel: base.periodLabel || 'Deze maand',
      profileVisits: base.profileVisits,
      contactActions: base.contactActions,
      contactActionsNote: base.contactActionsNote,
      requestsReceived: elyanOpps.length,
      wonCount: elyanWon.length,
      wonValueEur: sumEstimates(elyanWon),
      ownRequestsReceived: ownOpps.length,
      ownWonCount: ownWon.length,
      ownWonValueEur: sumEstimates(ownWon),
      appointmentsConfirmed: confirmed,
      appointmentsCompleted: completed,
      quotesSent: quotesSent,
      history: base.history || null,
      trackingGaps: base.trackingGaps || [],
      illustrative: !!base.illustrative
    };
  }

  function load() {
    try {
      var raw = sessionStorage.getItem(KEY);
      if (!raw) return seed();
      var data = JSON.parse(raw);
      if (!data || data.version !== STORE_VERSION) return seed();
      return normalizeProjects(data);
    } catch (e) {
      return seed();
    }
  }

  function save(data) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) { /* ignore quota */ }
    return data;
  }

  function reset() {
    sessionStorage.removeItem(KEY);
    return save(seed());
  }

  function pushLog(data, message) {
    data.log = data.log || [];
    data.log.unshift({ at: new Date().toISOString(), message: message });
    data.log = data.log.slice(0, 40);
  }

  function findById(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function defaultProjectPhases() {
    return [
      { id: 'ph-' + Date.now() + '-1', title: 'Voorbereiding', done: false },
      { id: 'ph-' + Date.now() + '-2', title: 'Uitvoering dakwerken', done: false },
      { id: 'ph-' + Date.now() + '-3', title: 'Afwerking en oplevering', done: false }
    ];
  }

  function normalizeProject(p) {
    if (!p || typeof p !== 'object') return p;
    if (!Array.isArray(p.phases) || !p.phases.length) p.phases = defaultProjectPhases();
    if (!Array.isArray(p.notes)) p.notes = [];
    if (!Array.isArray(p.documents)) p.documents = [];
    if (!Array.isArray(p.photos)) p.photos = [];
    if (!p.source) p.source = p.opportunityId || p.quoteId ? 'elyan' : 'own';
    if (p.progress == null) p.progress = 0;
    if (!p.status) p.status = Number(p.progress) >= 100 ? 'completed' : 'planned';
    return p;
  }

  function normalizeProjects(data) {
    if (!data || !Array.isArray(data.projects)) return data;
    data.projects.forEach(normalizeProject);
    return data;
  }

  function customerName(data, customerId) {
    var c = findById(data.customers, customerId);
    return c ? c.name : 'Klant';
  }

  function money(n) {
    if (n == null || !isFinite(n)) return '—';
    return '€ ' + Math.round(n).toLocaleString('nl-BE');
  }

  function mutate(fn) {
    var data = load();
    fn(data);
    return save(data);
  }

  var api = {
    COMPANY: COMPANY,
    KEY: KEY,
    load: load,
    save: save,
    reset: reset,
    seed: seed,
    money: money,
    customerName: customerName,
    findById: findById,
    clone: clone,
    isElyanSource: isElyanSource,
    isOwnSource: isOwnSource,
    elyanMonthSummary: elyanMonthSummary,

    findCustomerDuplicate: function (payload) {
      var data = load();
      var phone = String((payload && payload.phone) || '')
        .replace(/\s+/g, '')
        .toLowerCase();
      var email = String((payload && payload.email) || '')
        .trim()
        .toLowerCase();
      var found = null;
      (data.customers || []).forEach(function (c) {
        if (found) return;
        var cPhone = String(c.phone || '')
          .replace(/\s+/g, '')
          .toLowerCase();
        var cEmail = String(c.email || '')
          .trim()
          .toLowerCase();
        if (phone && cPhone && phone === cPhone) found = c;
        else if (email && cEmail && email === cEmail) found = c;
      });
      return found;
    },

    addCustomer: function (payload) {
      var createdId = null;
      mutate(function (data) {
        payload = payload || {};
        var dup = null;
        var phone = String(payload.phone || '')
          .replace(/\s+/g, '')
          .toLowerCase();
        var email = String(payload.email || '')
          .trim()
          .toLowerCase();
        (data.customers || []).forEach(function (c) {
          if (dup) return;
          var cPhone = String(c.phone || '')
            .replace(/\s+/g, '')
            .toLowerCase();
          var cEmail = String(c.email || '')
            .trim()
            .toLowerCase();
          if (phone && cPhone && phone === cPhone) dup = c;
          else if (email && cEmail && email === cEmail) dup = c;
        });
        if (dup) {
          createdId = dup.id;
          return;
        }
        createdId = 'c-' + Date.now();
        var address = payload.address || '';
        var city = payload.city || '';
        if (!city && address) {
          var parts = String(address).split(',');
          city = String(parts[parts.length - 1] || '')
            .replace(/\d+/g, '')
            .trim();
        }
        var nowIso = new Date().toISOString();
        data.customers.unshift({
          id: createdId,
          name: payload.name || 'Nieuwe klant',
          phone: payload.phone || '',
          email: payload.email || '',
          city: city,
          address: address,
          source: payload.source || 'phone',
          status: 'active',
          notes: [],
          activity: [{ at: nowIso, kind: 'created', text: 'Klant aangemaakt' }],
          createdAt: nowIso
        });
        pushLog(data, 'Simulatie: klant toegevoegd — ' + (payload.name || 'Nieuwe klant'));
      });
      return createdId;
    },

    updateCustomer: function (id, payload) {
      return mutate(function (data) {
        var c = findById(data.customers, id);
        if (!c || c.status === 'deleted') return;
        payload = payload || {};
        if (payload.name != null) c.name = String(payload.name).trim() || c.name;
        if (payload.phone != null) c.phone = String(payload.phone || '');
        if (payload.email != null) c.email = String(payload.email || '');
        if (payload.address != null) c.address = String(payload.address || '');
        if (payload.city != null) c.city = String(payload.city || '');
        if (payload.source != null) c.source = String(payload.source || c.source);
        if (!c.city && c.address) {
          var parts = String(c.address).split(',');
          c.city = String(parts[parts.length - 1] || '')
            .replace(/\d+/g, '')
            .trim();
        }
        c.updatedAt = new Date().toISOString();
        c.activity = c.activity || [];
        c.activity.unshift({ at: c.updatedAt, kind: 'updated', text: 'Contactgegevens bijgewerkt' });
        c.activity = c.activity.slice(0, 40);
        pushLog(data, 'Simulatie: klant bijgewerkt — ' + c.name);
      });
    },

    archiveCustomer: function (id) {
      return mutate(function (data) {
        var c = findById(data.customers, id);
        if (!c || c.status === 'deleted') return;
        var nowIso = new Date().toISOString();
        c.status = 'archived';
        c.archivedAt = nowIso;
        c.activity = c.activity || [];
        c.activity.unshift({ at: nowIso, kind: 'archived', text: 'Klant gearchiveerd' });
        c.activity = c.activity.slice(0, 40);
        pushLog(data, 'Simulatie: klant gearchiveerd — ' + c.name);
      });
    },

    restoreCustomer: function (id) {
      return mutate(function (data) {
        var c = findById(data.customers, id);
        if (!c || c.status === 'deleted') return;
        var nowIso = new Date().toISOString();
        c.status = 'active';
        c.archivedAt = null;
        c.activity = c.activity || [];
        c.activity.unshift({ at: nowIso, kind: 'restored', text: 'Klant hersteld uit archief' });
        c.activity = c.activity.slice(0, 40);
        pushLog(data, 'Simulatie: klant hersteld — ' + c.name);
      });
    },

    /** Soft-delete: hide customer, keep linked opportunities/quotes/projects/appointments. */
    softDeleteCustomer: function (id) {
      return mutate(function (data) {
        var c = findById(data.customers, id);
        if (!c || c.status === 'deleted') return;
        var nowIso = new Date().toISOString();
        c.status = 'deleted';
        c.deletedAt = nowIso;
        c.activity = c.activity || [];
        c.activity.unshift({
          at: nowIso,
          kind: 'deleted',
          text: 'Klant verwijderd — gekoppelde dossiers blijven bewaard'
        });
        c.activity = c.activity.slice(0, 40);
        pushLog(data, 'Simulatie: klant soft-deleted — ' + c.name + ' (koppelingen behouden)');
      });
    },

    addCustomerNote: function (id, text) {
      return mutate(function (data) {
        var c = findById(data.customers, id);
        if (!c || c.status === 'deleted') return;
        var noteText = String(text || '').trim().slice(0, 500);
        if (!noteText) return;
        var nowIso = new Date().toISOString();
        c.notes = c.notes || [];
        c.notes.unshift({ id: 'n-' + Date.now(), text: noteText, at: nowIso });
        c.notes = c.notes.slice(0, 30);
        c.activity = c.activity || [];
        c.activity.unshift({ at: nowIso, kind: 'note', text: 'Notitie toegevoegd' });
        c.activity = c.activity.slice(0, 40);
        pushLog(data, 'Simulatie: notitie op klant — ' + c.name);
      });
    },

    addOpportunity: function (payload) {
      return mutate(function (data) {
        var today = new Date();
        var ymd =
          today.getFullYear() +
          '-' +
          String(today.getMonth() + 1).padStart(2, '0') +
          '-' +
          String(today.getDate()).padStart(2, '0');
        var customerId = payload.customerId;
        if (!customerId) {
          customerId = 'c-' + Date.now();
          data.customers.unshift({
            id: customerId,
            name: payload.customerName || 'Nieuwe klant',
            phone: payload.phone || '',
            email: '',
            city: payload.city || '',
            address: payload.city || '',
            source: 'phone'
          });
        }
        var id = 'o-' + Date.now();
        data.opportunities.unshift({
          id: id,
          customerId: customerId,
          title: payload.title || 'Nieuwe aanvraag',
          city: payload.city || '',
          status: 'new',
          source: payload.source || 'phone',
          estimateEur: null,
          customerBudgetEur: payload.customerBudgetEur == null ? null : payload.customerBudgetEur,
          preferredExecution: payload.preferredExecution || null,
          summary: payload.summary || 'Handmatig geregistreerd (simulatie).',
          needsResponse: true,
          openedAt: ymd,
          attachments: Number(payload.attachments) || 0,
          notes: []
        });
        data.tasks.unshift({
          id: 't-' + Date.now(),
          text: 'Nieuwe handmatige aanvraag: ' + (payload.customerName || payload.title || 'klant'),
          href: '/professionals/dashboard?id=' + id,
          kind: 'request'
        });
        pushLog(data, 'Simulatie: handmatige aanvraag toegevoegd');
      });
    },

    setOpportunityStatus: function (id, status) {
      return mutate(function (data) {
        var o = findById(data.opportunities, id);
        if (!o) return;
        o.status = status;
        if (status !== 'new') o.needsResponse = false;
        pushLog(data, 'Simulatie: aanvraag ' + id + ' → ' + status);
      });
    },

    resolveApptYmd: resolveApptYmd,
    toYmd: toYmd,

    timeToMinutes: function (time) {
      var p = String(time || '0:0').split(':');
      return Number(p[0]) * 60 + Number(p[1] || 0);
    },

    appointmentSpan: function (a, fallbackMinutes) {
      var start = api.timeToMinutes(a && a.time);
      var mins = null;
      if (a && a.durationMinutes != null && a.durationMinutes > 0) mins = Number(a.durationMinutes);
      else if (a && a.endTime) mins = api.timeToMinutes(a.endTime) - start;
      if (mins == null || !isFinite(mins) || mins <= 0) mins = fallbackMinutes == null ? 60 : fallbackMinutes;
      return { start: start, end: start + mins };
    },

    appointmentConflicts: function (dateYmd, time, excludeId, durationMinutes) {
      var data = load();
      var ymd = resolveApptYmd(dateYmd);
      var probe = {
        time: time,
        durationMinutes: durationMinutes == null ? null : durationMinutes,
        endTime: null
      };
      var span = api.appointmentSpan(probe, 60);
      var hits = [];
      (data.appointments || []).forEach(function (a) {
        if (!a || a.id === excludeId) return;
        if (a.status === 'cancelled' || a.status === 'completed') return;
        if (resolveApptYmd(a.date) !== ymd) return;
        var other = api.appointmentSpan(a, 60);
        if (span.start < other.end && other.start < span.end) hits.push(a);
      });
      (data.blockedSlots || []).forEach(function (b) {
        if (!b || b.date !== ymd) return;
        var other = api.appointmentSpan(
          { time: b.time, durationMinutes: b.durationMinutes, endTime: b.endTime },
          b.durationMinutes || 60
        );
        if (span.start < other.end && other.start < span.end) {
          hits.push({ id: 'blocked-' + (b.id || b.time), title: b.title || 'Geblokkeerde tijd', blocked: true, time: b.time });
        }
      });
      return hits;
    },

    confirmAppointment: function (id) {
      return mutate(function (data) {
        var a = findById(data.appointments, id);
        if (!a) return;
        a.status = 'confirmed';
        if (/gewenst/i.test(a.title || '')) a.title = 'Plaatsbezoek';
        var o = findById(data.opportunities, a.opportunityId);
        if (o) {
          o.needsResponse = false;
          if (o.status === 'new') o.status = 'visit_planned';
        }
        pushLog(data, 'Simulatie: afspraak bevestigd — ' + a.title);
      });
    },

    rescheduleAppointment: function (id, time, dateYmd) {
      return mutate(function (data) {
        var a = findById(data.appointments, id);
        if (!a) return;
        var payload = {};
        if (typeof time === 'object' && time) payload = time;
        else {
          payload.time = time;
          payload.date = dateYmd;
        }
        if (payload.date) a.date = resolveApptYmd(payload.date);
        if (payload.time) a.time = payload.time;
        if (payload.endTime != null) a.endTime = payload.endTime || null;
        if (payload.durationMinutes != null) a.durationMinutes = payload.durationMinutes;
        if (payload.title) a.title = payload.title;
        if (payload.notes != null) a.notes = String(payload.notes || '').slice(0, 500);
        if (payload.opportunityId !== undefined) a.opportunityId = payload.opportunityId || null;
        if (payload.customerId) a.customerId = payload.customerId;
        if (payload.projectTitle || payload.title) {
          var c = findById(data.customers, a.customerId) || {};
          a.place = (payload.projectTitle || a.title) + (c.city ? ' • ' + c.city : '');
        }
        if (a.status === 'requested' && payload.confirm !== false) a.status = 'confirmed';
        if (/gewenst/i.test(a.title || '') && a.status === 'confirmed') a.title = 'Plaatsbezoek';
        var o = findById(data.opportunities, a.opportunityId);
        if (o && o.status === 'new') {
          o.status = 'visit_planned';
          o.needsResponse = false;
        }
        pushLog(data, 'Simulatie: afspraak verzet naar ' + a.date + ' ' + a.time);
      });
    },

    cancelAppointment: function (id) {
      return mutate(function (data) {
        var a = findById(data.appointments, id);
        if (!a) return;
        a.status = 'cancelled';
        a.cancelledAt = new Date().toISOString();
        /* Record retained for history; cancelled slots free capacity in conflict checks. */
        pushLog(data, 'Simulatie: afspraak geannuleerd (historiek behouden) — ' + a.title);
      });
    },

    completeAppointment: function (id) {
      return mutate(function (data) {
        var a = findById(data.appointments, id);
        if (!a || a.status === 'cancelled') return;
        a.status = 'completed';
        pushLog(data, 'Simulatie: afspraak afgerond — ' + a.title);
      });
    },

    createAppointment: function (payload) {
      return mutate(function (data) {
        payload = payload || {};
        var customerId = payload.customerId;
        if (!customerId && payload.newCustomer) {
          var nc = payload.newCustomer;
          var phone = String(nc.phone || '')
            .replace(/\s+/g, '')
            .toLowerCase();
          var email = String(nc.email || '')
            .trim()
            .toLowerCase();
          var dup = null;
          (data.customers || []).forEach(function (c) {
            if (dup) return;
            var cPhone = String(c.phone || '')
              .replace(/\s+/g, '')
              .toLowerCase();
            var cEmail = String(c.email || '')
              .trim()
              .toLowerCase();
            if (phone && cPhone && phone === cPhone) dup = c;
            else if (email && cEmail && email === cEmail) dup = c;
          });
          if (dup) {
            customerId = dup.id;
          } else {
            customerId = 'c-' + Date.now();
            var address = nc.address || '';
            var city = nc.city || '';
            if (!city && address) {
              var parts = String(address).split(',');
              city = String(parts[parts.length - 1] || '')
                .replace(/\d+/g, '')
                .trim();
            }
            data.customers.unshift({
              id: customerId,
              name: nc.name || 'Nieuwe klant',
              phone: nc.phone || '',
              email: nc.email || '',
              city: city,
              address: address,
              source: nc.source || 'phone'
            });
            pushLog(data, 'Simulatie: klant toegevoegd bij afspraak — ' + (nc.name || 'Nieuwe klant'));
          }
        }
        var c = findById(data.customers, customerId);
        if (!c) return;
        var dateYmd = resolveApptYmd(payload.date || toYmd(new Date()));
        var time = payload.time || '10:00';
        var title = payload.title || 'Plaatsbezoek';
        var opportunityId = payload.opportunityId || null;
        var existing = null;
        if (opportunityId) {
          for (var i = 0; i < data.appointments.length; i++) {
            if (data.appointments[i].opportunityId === opportunityId && data.appointments[i].status !== 'cancelled') {
              existing = data.appointments[i];
              break;
            }
          }
        }
        if (existing) {
          existing.date = dateYmd;
          existing.time = time;
          existing.title = title;
          existing.status = 'confirmed';
          if (payload.durationMinutes != null) existing.durationMinutes = payload.durationMinutes;
          if (payload.endTime != null) existing.endTime = payload.endTime || null;
          if (payload.notes != null) existing.notes = String(payload.notes || '').slice(0, 500);
        } else {
          data.appointments.unshift({
            id: 'a-' + Date.now(),
            opportunityId: opportunityId,
            customerId: customerId,
            date: dateYmd,
            time: time,
            endTime: payload.endTime || null,
            durationMinutes: payload.durationMinutes == null ? null : payload.durationMinutes,
            title: title,
            place:
              payload.place ||
              c.address ||
              (payload.projectTitle || title) + (c.city ? ' • ' + c.city : ''),
            status: 'confirmed',
            notes: String(payload.notes || '').slice(0, 500),
            photos: 0
          });
        }
        if (opportunityId) {
          var o = findById(data.opportunities, opportunityId);
          if (o) {
            o.status = 'visit_planned';
            o.needsResponse = false;
          }
        }
        pushLog(data, 'Simulatie: afspraak aangemaakt — ' + c.name + ' ' + dateYmd + ' ' + time);
      });
    },

    planAppointment: function (opportunityId, time, dateYmd) {
      return mutate(function (data) {
        var o = findById(data.opportunities, opportunityId);
        if (!o) return;
        var c = findById(data.customers, o.customerId) || {};
        var existing = null;
        for (var i = 0; i < data.appointments.length; i++) {
          if (data.appointments[i].opportunityId === opportunityId) {
            existing = data.appointments[i];
            break;
          }
        }
        var day = resolveApptYmd(dateYmd || toYmd(new Date()));
        if (existing) {
          existing.time = time || existing.time || '10:00';
          existing.date = day;
          existing.status = 'confirmed';
          existing.title = /gewenst/i.test(existing.title || '') ? 'Plaatsbezoek' : existing.title || 'Plaatsbezoek';
        } else {
          data.appointments.unshift({
            id: 'a-' + Date.now(),
            opportunityId: o.id,
            customerId: o.customerId,
            date: day,
            time: time || '10:00',
            durationMinutes: null,
            title: 'Plaatsbezoek',
            place: o.title + (o.city ? ' • ' + o.city : ''),
            status: 'confirmed',
            notes: '',
            photos: 0
          });
        }
        o.status = 'visit_planned';
        o.needsResponse = false;
        pushLog(data, 'Simulatie: plaatsbezoek gepland voor ' + (c.name || o.title));
      });
    },

    addOpportunityNote: function (opportunityId, text) {
      return mutate(function (data) {
        var o = findById(data.opportunities, opportunityId);
        if (!o) return;
        var note = String(text || '').trim().slice(0, 500);
        if (!note) return;
        o.notes = o.notes || [];
        o.notes.push(note);
        pushLog(data, 'Simulatie: interne notitie toegevoegd');
      });
    },

    addVisitNote: function (id, note) {
      return mutate(function (data) {
        var a = findById(data.appointments, id);
        if (!a) return;
        a.notes = String(note || '').slice(0, 500);
        pushLog(data, 'Simulatie: werfnota opgeslagen');
      });
    },

    addVisitPhoto: function (id) {
      return mutate(function (data) {
        var a = findById(data.appointments, id);
        if (!a) return;
        a.photos = (a.photos || 0) + 1;
        pushLog(data, 'Simulatie: foto toegevoegd (lokaal, geen upload)');
      });
    },

    followUpQuote: function (id) {
      return mutate(function (data) {
        var q = findById(data.quotes, id);
        if (!q) return;
        q.followUpDue = false;
        pushLog(data, 'Simulatie: opvolging offerte gemarkeerd — geen e-mail verzonden');
      });
    },

    acceptQuote: function (id) {
      return mutate(function (data) {
        var q = findById(data.quotes, id);
        if (!q || q.status === 'accepted') return;
        q.status = 'accepted';
        q.followUpDue = false;
        var o = findById(data.opportunities, q.opportunityId);
        if (o) {
          o.status = 'won';
          o.needsResponse = false;
        }
        var existing = null;
        for (var i = 0; i < data.projects.length; i++) {
          if (data.projects[i].quoteId === q.id) existing = data.projects[i];
        }
        if (!existing) {
          var cust = findById(data.customers, q.customerId) || {};
          var start = toYmd(new Date());
          data.projects.unshift(
            normalizeProject({
              id: 'p-' + Date.now(),
              quoteId: q.id,
              opportunityId: q.opportunityId,
              customerId: q.customerId,
              title: q.title.replace(/^Offerte\s+/i, ''),
              status: 'active',
              progress: 5,
              city: cust.city || '',
              valueEur: q.amountEur,
              source: 'elyan',
              startDate: start,
              endDate: '',
              phases: defaultProjectPhases(),
              notes: [],
              documents: [],
              photos: [],
              createdAt: new Date().toISOString()
            })
          );
        }
        pushLog(data, 'Simulatie: offerte geaccepteerd → project aangemaakt (geen productie)');
      });
    },

    createProject: function (payload) {
      var id = 'p-' + Date.now();
      mutate(function (data) {
        var customerId = payload.customerId || null;
        var newCustomer = null;
        if (!customerId && payload.newCustomer && payload.newCustomer.name) {
          customerId = 'c-' + Date.now();
          newCustomer = {
            id: customerId,
            name: String(payload.newCustomer.name || '').trim(),
            phone: String(payload.newCustomer.phone || '').trim(),
            email: String(payload.newCustomer.email || '').trim(),
            city: String(payload.newCustomer.city || payload.city || '').trim(),
            address: String(payload.newCustomer.address || '').trim(),
            source: 'own_network',
            status: 'active',
            notes: [],
            activity: [{ at: new Date().toISOString(), kind: 'created', text: 'Klant aangemaakt' }],
            createdAt: new Date().toISOString()
          };
          data.customers.unshift(newCustomer);
        }
        var cust = customerId ? findById(data.customers, customerId) : null;
        var project = normalizeProject({
          id: id,
          quoteId: payload.quoteId || null,
          opportunityId: payload.opportunityId || null,
          customerId: customerId,
          title: String(payload.title || '').trim() || 'Nieuw project',
          status: payload.status === 'planned' ? 'planned' : 'active',
          progress: Math.max(0, Math.min(100, Number(payload.progress) || 0)),
          city: String(payload.city || (cust && cust.city) || '').trim(),
          valueEur: payload.valueEur == null || payload.valueEur === '' ? null : Number(payload.valueEur),
          source: payload.source === 'elyan' ? 'elyan' : 'own',
          startDate: payload.startDate || '',
          endDate: payload.endDate || '',
          phases:
            Array.isArray(payload.phases) && payload.phases.length
              ? payload.phases
              : defaultProjectPhases(),
          notes: [],
          documents: [],
          photos: [],
          createdAt: new Date().toISOString()
        });
        if (project.progress >= 100) {
          project.status = 'completed';
          project.completedAt = new Date().toISOString();
        }
        data.projects.unshift(project);
        pushLog(data, 'Simulatie: project aangemaakt — ' + project.title);
      });
      return id;
    },

    updateProject: function (id, patch) {
      return mutate(function (data) {
        var p = findById(data.projects, id);
        if (!p || p.status === 'deleted') return;
        normalizeProject(p);
        if (patch.title != null) p.title = String(patch.title || '').trim() || p.title;
        if (patch.city != null) p.city = String(patch.city || '').trim();
        if (patch.customerId != null) p.customerId = patch.customerId || null;
        if (patch.valueEur !== undefined) {
          p.valueEur =
            patch.valueEur === '' || patch.valueEur == null ? null : Number(patch.valueEur);
        }
        if (patch.startDate != null) p.startDate = patch.startDate || '';
        if (patch.endDate != null) p.endDate = patch.endDate || '';
        if (patch.source) p.source = patch.source === 'elyan' ? 'elyan' : 'own';
        if (patch.status === 'planned' || patch.status === 'active' || patch.status === 'completed') {
          p.status = patch.status;
          if (patch.status === 'completed') {
            p.progress = 100;
            p.completedAt = p.completedAt || new Date().toISOString();
          }
        }
        pushLog(data, 'Simulatie: project bijgewerkt — ' + p.title);
      });
    },

    setProjectProgress: function (id, progress) {
      return mutate(function (data) {
        var p = findById(data.projects, id);
        if (!p || p.status === 'deleted') return;
        normalizeProject(p);
        p.progress = Math.max(0, Math.min(100, Number(progress) || 0));
        if (p.progress >= 100) {
          p.status = 'completed';
          p.completedAt = new Date().toISOString();
        } else if (p.status === 'planned' || p.status === 'completed') {
          p.status = 'active';
          p.completedAt = null;
        }
        pushLog(data, 'Simulatie: projectvoortgang ' + p.progress + '%');
      });
    },

    completeProject: function (id) {
      return this.setProjectProgress(id, 100);
    },

    archiveProject: function (id) {
      return mutate(function (data) {
        var p = findById(data.projects, id);
        if (!p || p.status === 'deleted') return;
        p.status = 'archived';
        p.archivedAt = new Date().toISOString();
        pushLog(data, 'Simulatie: project gearchiveerd — ' + p.title);
      });
    },

    restoreProject: function (id) {
      return mutate(function (data) {
        var p = findById(data.projects, id);
        if (!p || p.status === 'deleted') return;
        p.status = Number(p.progress) >= 100 ? 'completed' : Number(p.progress) > 0 ? 'active' : 'planned';
        p.archivedAt = null;
        pushLog(data, 'Simulatie: project hersteld — ' + p.title);
      });
    },

    softDeleteProject: function (id) {
      return mutate(function (data) {
        var p = findById(data.projects, id);
        if (!p) return;
        p.status = 'deleted';
        p.deletedAt = new Date().toISOString();
        pushLog(data, 'Simulatie: project verwijderd (soft) — ' + p.title);
      });
    },

    toggleProjectPhase: function (projectId, phaseId) {
      return mutate(function (data) {
        var p = findById(data.projects, projectId);
        if (!p || p.status === 'deleted') return;
        normalizeProject(p);
        for (var i = 0; i < p.phases.length; i++) {
          if (p.phases[i].id === phaseId) {
            p.phases[i].done = !p.phases[i].done;
            break;
          }
        }
        pushLog(data, 'Simulatie: projectfase bijgewerkt');
      });
    },

    addProjectPhase: function (projectId, title) {
      return mutate(function (data) {
        var p = findById(data.projects, projectId);
        if (!p || p.status === 'deleted') return;
        normalizeProject(p);
        var text = String(title || '').trim();
        if (!text) return;
        p.phases.push({ id: 'ph-' + Date.now(), title: text, done: false });
        pushLog(data, 'Simulatie: projectfase toegevoegd');
      });
    },

    removeProjectPhase: function (projectId, phaseId) {
      return mutate(function (data) {
        var p = findById(data.projects, projectId);
        if (!p || p.status === 'deleted') return;
        normalizeProject(p);
        p.phases = p.phases.filter(function (ph) {
          return ph.id !== phaseId;
        });
        pushLog(data, 'Simulatie: projectfase verwijderd');
      });
    },

    addProjectNote: function (projectId, text) {
      return mutate(function (data) {
        var p = findById(data.projects, projectId);
        if (!p || p.status === 'deleted') return;
        normalizeProject(p);
        var body = String(text || '').trim();
        if (!body) return;
        p.notes.unshift({ id: 'pn-' + Date.now(), text: body, at: new Date().toISOString() });
        pushLog(data, 'Simulatie: projectnotitie toegevoegd');
      });
    },

    addProjectDocument: function (projectId, name) {
      return mutate(function (data) {
        var p = findById(data.projects, projectId);
        if (!p || p.status === 'deleted') return;
        normalizeProject(p);
        var label = String(name || '').trim() || 'Document.pdf';
        p.documents.unshift({ id: 'pd-' + Date.now(), name: label, at: new Date().toISOString() });
        pushLog(data, 'Simulatie: projectdocument toegevoegd (geen upload)');
      });
    },

    addProjectPhoto: function (projectId, name) {
      return mutate(function (data) {
        var p = findById(data.projects, projectId);
        if (!p || p.status === 'deleted') return;
        normalizeProject(p);
        var label = String(name || '').trim() || 'Foto.jpg';
        p.photos.unshift({ id: 'pp-' + Date.now(), name: label, at: new Date().toISOString() });
        pushLog(data, 'Simulatie: projectfoto toegevoegd (geen upload)');
      });
    },

    ingestBooking: function (payload) {
      return mutate(function (data) {
        var cid = 'c-' + Date.now();
        var oid = 'o-' + Date.now();
        var aid = 'a-' + Date.now();
        data.customers.unshift({
          id: cid,
          name: payload.name || 'Nieuwe aanvraag',
          phone: payload.phone || '',
          email: payload.email || '',
          city: payload.city || '',
          address: payload.address || '',
          source: 'booking_link'
        });
        var today = new Date();
        var ymd =
          today.getFullYear() +
          '-' +
          String(today.getMonth() + 1).padStart(2, '0') +
          '-' +
          String(today.getDate()).padStart(2, '0');
        data.opportunities.unshift({
          id: oid,
          customerId: cid,
          title: payload.service || 'Nieuwe aanvraag',
          city: payload.city || '',
          status: 'new',
          source: 'booking_link',
          estimateEur: null,
          customerBudgetEur: null,
          preferredExecution: null,
          summary: payload.description || '',
          needsResponse: true,
          openedAt: ymd,
          attachments: 0,
          notes: []
        });
        if (payload.slot) {
          data.appointments.unshift({
            id: aid,
            opportunityId: oid,
            customerId: cid,
            date: ymd,
            time: payload.slot,
            durationMinutes: null,
            title: 'Gewenst plaatsbezoek',
            place: (payload.service || 'Aanvraag') + (payload.city ? ' • ' + payload.city : ''),
            status: 'requested',
            notes: '',
            photos: 0
          });
        }
        data.tasks.unshift({
          id: 't-' + Date.now(),
          text: 'Nieuwe boekingslink-aanvraag: ' + (payload.name || 'klant'),
          href: '/professionals/dashboard?id=' + oid,
          kind: 'request'
        });
        pushLog(data, 'Simulatie: boekingslink-aanvraag ontvangen (geen e-mail)');
      });
    }
  };

  root.ElyanBusinessDemo = api;
})(window);
