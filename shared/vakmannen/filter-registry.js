/**
 * ELYAN FilterRegistry — centralized contractor search filter definitions.
 * Browser + Node. No DOM.
 *
 * UI and API mapping must read this module; do not duplicate definitions in page JS.
 *
 * @typedef {'location'|'availability'|'rating'|'pricing'|'service'|'company'|'work'} FilterGroup
 * @typedef {'single'|'multi'|'boolean'|'number_range'|'date_range'|'hierarchical'} FilterInputType
 * @typedef {'ready'|'blocked_missing_data'|'blocked_semantics'|'deprecated'|'hidden'} FilterAvailability
 *
 * @typedef {{
 *   value: string,
 *   label: string
 * }} FilterEnumValue
 *
 * @typedef {{
 *   id: string,
 *   label: string,
 *   group: FilterGroup,
 *   inputType: FilterInputType,
 *   defaultValue: *,
 *   urlKey: string|null,
 *   apiKey: string|null,
 *   intentPath: string,
 *   enumValues?: FilterEnumValue[],
 *   appliesTo: string|{ requiresCategory?: boolean, requiresService?: boolean },
 *   visibility: FilterAvailability,
 *   sheet: boolean,
 *   resetValue: *,
 *   missingDataBehavior: string,
 *   validation: { allowed?: string[], type?: string },
 *   notes?: string
 * }} FilterDefinition
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./taxonomy-provider'));
  } else {
    var EV = root.ElyanVakmannen = root.ElyanVakmannen || {};
    EV.FilterRegistry = factory(EV.TaxonomyProvider);
  }
})(typeof self !== 'undefined' ? self : this, function (Taxonomy) {
  'use strict';

  /**
   * Capacity values supported by production search API.
   * Customer-facing semantics = partner capacity for new work — not site-visit dates.
   */
  var CAPACITY_VALUES = [
    { value: '', label: 'Alle vakbedrijven' },
    { value: 'available', label: 'Neemt nieuwe opdrachten aan' },
    { value: 'limited', label: 'Beperkte capaciteit' },
    { value: 'full', label: 'Momenteel volzet' }
  ];

  /**
   * Full catalogue — including blocked / hidden entries for documentation.
   * @type {FilterDefinition[]}
   */
  var DEFINITIONS = [
    {
      id: 'service_specialization',
      label: 'Specialisatie',
      group: 'service',
      inputType: 'single',
      defaultValue: '',
      urlKey: 'dienst',
      apiKey: 'dienst',
      intentPath: 'work.serviceId',
      appliesTo: { requiresCategory: true },
      visibility: 'ready',
      // Not a permanent filter group: shown only through CATEGORY_FILTERS (e.g. roof type) when data supports it.
      sheet: false,
      resetValue: '',
      missingDataBehavior: 'hide_when_no_category_or_no_services',
      validation: { type: 'service_id_for_category' },
      notes: 'L2 service within selected category. Category itself stays on the main search form.'
    },
    {
      id: 'rating_min',
      label: 'Klantbeoordelingen',
      group: 'rating',
      inputType: 'single',
      defaultValue: '',
      urlKey: 'minRating',
      apiKey: 'minRating',
      intentPath: 'filters.minRating',
      enumValues: [
        { value: '', label: 'Alle beoordelingen' },
        { value: '40', label: '4,0 en hoger' },
        { value: '45', label: '4,5 en hoger' }
      ],
      appliesTo: '*',
      visibility: 'ready',
      sheet: true,
      resetValue: '',
      missingDataBehavior: 'empty_includes_unreviewed; only offered when genuine review data is sufficient',
      validation: { allowed: ['', '40', '45'] },
      capability: 'minRating',
      notes: 'Requires backend capability "minRating" + reliable review aggregates. Default includes contractors without reviews.'
    },
    {
      id: 'free_visit',
      label: 'Plaatsbezoek',
      group: 'availability',
      inputType: 'boolean',
      defaultValue: false,
      urlKey: 'gratisBezoek',
      apiKey: 'gratisBezoek',
      intentPath: 'filters.freeVisit',
      appliesTo: '*',
      // Ready in the registry; offered only when the backend advertises 'freeFirstVisit' AND cards carry an explicit boolean.
      visibility: 'ready',
      sheet: true,
      resetValue: false,
      missingDataBehavior: 'hide; only explicit free first visit counts',
      validation: {},
      capability: 'freeFirstVisit',
      notes: 'Needs onboarding field + card flag freeFirstVisit (explicit true only).'
    },
    {
      id: 'avail_capacity',
      label: 'Capaciteit',
      group: 'availability',
      inputType: 'single',
      defaultValue: '',
      urlKey: 'availability',
      apiKey: 'availability',
      intentPath: 'filters.availability',
      enumValues: CAPACITY_VALUES.slice(),
      appliesTo: '*',
      visibility: 'ready',
      sheet: true,
      resetValue: '',
      missingDataBehavior: 'empty_means_all',
      validation: { allowed: ['', 'available', 'limited', 'full'] },
      notes: 'Capacity for new projects — not visit-date windows.'
    },
    {
      id: 'priced_only',
      label: 'Met richtprijzen',
      group: 'pricing',
      inputType: 'boolean',
      defaultValue: false,
      urlKey: 'includeUnpriced',
      apiKey: 'includeUnpriced',
      intentPath: 'filters.includeUnpriced',
      // API scopes includeUnpriced to the selected service when present, else to any public pricing.
      appliesTo: '*',
      visibility: 'ready',
      sheet: true,
      resetValue: false,
      missingDataBehavior: 'hide_without_service; missing price never treated as zero',
      validation: { type: 'boolean_inverted_includeUnpriced' },
      /* F1: availability of guide-price data (mechanism C) — not numeric comparability */
      hint:
        'Toont enkel vakbedrijven met een geldige publieke richtprijs. Geen prijsfilter op bedrag.',
      notes:
        'UI true → API includeUnpriced=false. Requires selected service. Uses approved public snapshot pricing only. Excludes on-request-only. Does NOT imply numeric unit-price comparability (O10 / F2). Missing price never treated as zero.'
    },

    /* —— Location: primary search facets (not duplicated in advanced sheet) —— */
    {
      id: 'location_postcode',
      label: 'Postcode',
      group: 'location',
      inputType: 'single',
      defaultValue: null,
      urlKey: 'postcode',
      apiKey: 'postcode',
      intentPath: 'location.postcode',
      appliesTo: '*',
      visibility: 'ready',
      sheet: false,
      resetValue: null,
      missingDataBehavior: 'omit',
      validation: { type: 'be_postcode' },
      notes: 'Main search form only.'
    },
    {
      id: 'location_gemeente',
      label: 'Gemeente',
      group: 'location',
      inputType: 'single',
      defaultValue: null,
      urlKey: 'gemeente',
      apiKey: 'gemeente',
      intentPath: 'location.gemeente',
      appliesTo: '*',
      visibility: 'ready',
      sheet: false,
      resetValue: null,
      missingDataBehavior: 'omit',
      validation: { type: 'string' },
      notes: 'Main search form only.'
    },
    {
      id: 'location_province',
      label: 'Provincie',
      group: 'location',
      inputType: 'single',
      defaultValue: null,
      urlKey: 'provincie',
      apiKey: 'provincie',
      intentPath: 'location.provincieId',
      appliesTo: '*',
      visibility: 'ready',
      sheet: false,
      resetValue: null,
      missingDataBehavior: 'omit',
      validation: { type: 'provincie_id' },
      notes: 'Main search / path regio — not duplicated in sheet.'
    },

    /* —— Blocked / deprecated (documented, never shown) —— */
    {
      id: 'avail_visit_window',
      label: 'Plaatsbezoek',
      group: 'availability',
      inputType: 'single',
      defaultValue: 'all',
      urlKey: 'visit',
      apiKey: null,
      intentPath: null,
      appliesTo: '*',
      visibility: 'blocked_missing_data',
      sheet: false,
      resetValue: 'all',
      missingDataBehavior: 'hide',
      validation: {},
      notes: 'No reliable earliestVisitAt in public cards.'
    },
    {
      id: 'rating_min_10',
      label: 'Beoordeling',
      group: 'rating',
      inputType: 'single',
      defaultValue: '0',
      urlKey: 'rating',
      apiKey: null,
      intentPath: null,
      appliesTo: '*',
      visibility: 'blocked_missing_data',
      sheet: false,
      resetValue: '0',
      missingDataBehavior: 'hide',
      validation: {},
      notes: 'Google ratings not projected on production search cards.'
    },
    {
      id: 'price_range',
      label: 'Richtprijsbereik',
      group: 'pricing',
      inputType: 'number_range',
      defaultValue: null,
      urlKey: 'price_min',
      apiKey: null,
      intentPath: null,
      appliesTo: { requiresService: true },
      visibility: 'blocked_missing_data',
      sheet: false,
      resetValue: null,
      missingDataBehavior: 'hide',
      validation: {},
      notes: 'P8 — no numerical slider in P4; API has no range filter.'
    },
    {
      id: 'verified',
      label: 'Geverifieerd',
      group: 'company',
      inputType: 'boolean',
      defaultValue: false,
      urlKey: 'verified',
      apiKey: null,
      intentPath: null,
      appliesTo: '*',
      visibility: 'deprecated',
      sheet: false,
      resetValue: false,
      missingDataBehavior: 'hide',
      validation: {},
      notes: 'All published partners already pass verification. Do not expose.'
    },
    {
      id: 'own_team',
      label: 'Eigen team',
      group: 'company',
      inputType: 'boolean',
      defaultValue: false,
      urlKey: 'own_team',
      apiKey: null,
      intentPath: null,
      appliesTo: '*',
      visibility: 'blocked_missing_data',
      sheet: false,
      resetValue: false,
      missingDataBehavior: 'hide',
      validation: {},
      notes: 'Demo-only historically; not on production public cards.'
    }
  ];

  /** Query keys that must not be accepted as production filters. */
  var REJECTED_QUERY_KEYS = ['rating', 'visit', 'visit_from', 'visit_to', 'price_min', 'price_max', 'price_mode', 'verified', 'own_team', 'avail'];

  /**
   * @param {string} id
   * @returns {FilterDefinition|null}
   */
  function get(id) {
    for (var i = 0; i < DEFINITIONS.length; i++) {
      if (DEFINITIONS[i].id === id) return DEFINITIONS[i];
    }
    return null;
  }

  /**
   * @returns {FilterDefinition[]}
   */
  function listAll() {
    return DEFINITIONS.slice();
  }

  /**
   * @param {import('./search-intent').SearchIntent|object} [intent]
   * @returns {{ categoryId: string|null, serviceId: string|null, workKind: string }}
   */
  function intentContext(intent) {
    intent = intent || {};
    var work = intent.work || {};
    return {
      categoryId: work.categoryId || null,
      serviceId: work.serviceId || null,
      workKind: work.kind || (work.serviceId ? 'service' : work.categoryId ? 'category' : 'all')
    };
  }

  /**
   * @param {FilterDefinition} def
   * @param {object} ctx
   * @returns {boolean}
   */
  function matchesAppliesTo(def, ctx) {
    var a = def.appliesTo;
    if (!a || a === '*') return true;
    if (a.requiresService && !ctx.serviceId) return false;
    if (a.requiresCategory && !ctx.categoryId) return false;
    return true;
  }

  /**
   * Whether the filter may appear in UI for this intent.
   * @param {FilterDefinition|string} defOrId
   * @param {object} [intent]
   * @returns {boolean}
   */
  function isApplicable(defOrId, intent) {
    var def = typeof defOrId === 'string' ? get(defOrId) : defOrId;
    if (!def) return false;
    if (def.visibility !== 'ready') return false;
    var ctx = intentContext(intent);
    if (!matchesAppliesTo(def, ctx)) return false;
    if (def.id === 'service_specialization') {
      if (!ctx.categoryId || !Taxonomy) return false;
      var services = Taxonomy.listServices(ctx.categoryId) || [];
      return services.length > 0;
    }
    return true;
  }

  /**
   * Filters to render inside the advanced filter sheet (and desktop filter panel).
   * @param {object} [intent]
   * @returns {FilterDefinition[]}
   */
  function listSheetFilters(intent) {
    return DEFINITIONS.filter(function (def) {
      return def.sheet && isApplicable(def, intent);
    });
  }

  /**
   * Dynamic enum for specialization.
   * @param {string} categoryId
   * @returns {FilterEnumValue[]}
   */
  function specializationOptions(categoryId) {
    var out = [{ value: '', label: 'Alle specialisaties' }];
    if (!categoryId || !Taxonomy) return out;
    (Taxonomy.listServices(categoryId) || []).forEach(function (s) {
      out.push({ value: s.id, label: s.label });
    });
    return out;
  }

  /**
   * @param {FilterDefinition} def
   * @param {object} [intent]
   * @returns {FilterEnumValue[]}
   */
  function optionsFor(def, intent) {
    if (def.id === 'service_specialization') {
      return specializationOptions(intentContext(intent).categoryId);
    }
    return (def.enumValues || []).slice();
  }

  /**
   * Draft bag used by the filter sheet (sheet-owned fields).
   * categoryId is optional — used by F2A mobile sheet work picker; legacy sheets may omit it.
   * @param {object} intent
   * @returns {{ categoryId: string, serviceId: string, availability: string, pricedOnly: boolean }}
   */
  function draftFromIntent(intent) {
    intent = intent || {};
    var filters = intent.filters || {};
    var work = intent.work || {};
    return {
      categoryId: work.categoryId || '',
      serviceId: work.serviceId || '',
      availability: filters.availability || '',
      pricedOnly: filters.includeUnpriced === false,
      minRating: filters.minRating || '',
      freeVisit: filters.freeVisit === true
    };
  }

  /**
   * Reset sheet draft values (location stays outside sheet).
   * @returns {{ categoryId: string, serviceId: string, availability: string, pricedOnly: boolean }}
   */
  function emptyDraft() {
    return { categoryId: '', serviceId: '', availability: '', pricedOnly: false, minRating: '', freeVisit: false };
  }

  /**
   * Validate a draft value for a filter; returns coerced value or null if invalid.
   * @param {FilterDefinition} def
   * @param {*} raw
   * @param {object} [intent]
   * @returns {{ ok: boolean, value?: *, code?: string }}
   */
  function validateValue(def, raw, intent) {
    if (!def) return { ok: false, code: 'unknown_filter' };
    if (def.id === 'service_specialization') {
      var v = raw == null ? '' : String(raw).trim();
      if (!v) return { ok: true, value: '' };
      var cat = intentContext(intent).categoryId;
      if (!cat || !Taxonomy || !Taxonomy.isServiceId(cat, v)) {
        return { ok: false, code: 'invalid_service', value: '' };
      }
      return { ok: true, value: v };
    }
    if (def.id === 'avail_capacity') {
      var av = raw == null ? '' : String(raw).trim();
      if (av === 'all') av = '';
      var allowed = ['', 'available', 'limited', 'full'];
      if (allowed.indexOf(av) < 0) return { ok: false, code: 'invalid_availability' };
      return { ok: true, value: av };
    }
    if (def.id === 'priced_only') {
      return { ok: true, value: !!raw };
    }
    if (def.id === 'rating_min') {
      var rv = raw == null ? '' : String(raw).trim();
      if (rv !== '' && rv !== '40' && rv !== '45') return { ok: false, code: 'invalid_rating' };
      return { ok: true, value: rv };
    }
    return { ok: true, value: raw };
  }

  /**
   * Map draft → fields for SearchIntent.createIntent (sheet fields only).
   * @param {object} draft
   * @param {object} baseIntent
   * @returns {{ categoryId: string|null, serviceId: string|null, availability: string, includeUnpriced: boolean }}
   */
  function draftToIntentFields(draft, baseIntent) {
    draft = draft || emptyDraft();
    var baseCat =
      (baseIntent && baseIntent.work && baseIntent.work.categoryId) || null;
    var catId = null;
    if (draft.categoryId != null && String(draft.categoryId).trim() !== '') {
      catId = String(draft.categoryId).trim();
      if (Taxonomy && Taxonomy.isCategoryId && !Taxonomy.isCategoryId(catId)) {
        catId = baseCat;
      }
    } else if (Object.prototype.hasOwnProperty.call(draft, 'categoryId')) {
      /* Explicit empty category in draft (F2A work picker cleared) */
      catId = null;
    } else {
      catId = baseCat;
    }

    var svc = '';
    if (catId && draft.serviceId) {
      var sv = validateValue(get('service_specialization'), draft.serviceId, {
        work: { categoryId: catId, serviceId: null, kind: 'category' }
      });
      if (sv.ok) svc = sv.value || '';
    }

    var av = '';
    var cv = validateValue(get('avail_capacity'), draft.availability);
    if (cv.ok) av = cv.value || '';

    var pricedOnly = !!draft.pricedOnly;
    var rv2 = validateValue(get('rating_min'), draft.minRating);
    var minRating = rv2.ok ? rv2.value || '' : '';
    var freeVisit = draft.freeVisit === true;

    return {
      categoryId: catId || null,
      serviceId: svc || null,
      availability: av || '',
      includeUnpriced: !pricedOnly,
      minRating: minRating,
      freeVisit: freeVisit
    };
  }

  /**
   * API query contribution from intent for enabled filters only.
   * @param {object} intent
   * @returns {object}
   */
  function toApiFilterParams(intent) {
    var out = {};
    var ctx = intentContext(intent);
    if (isApplicable('service_specialization', intent) && ctx.serviceId) {
      out.dienst = ctx.serviceId;
    }
    if (isApplicable('avail_capacity', intent) && intent.filters && intent.filters.availability) {
      out.availability = intent.filters.availability;
    }
    if (intent.filters && intent.filters.includeUnpriced === false) {
      out.includeUnpriced = 'false';
    }
    if (intent.filters && intent.filters.minRating) {
      out.minRating = intent.filters.minRating;
    }
    if (intent.filters && intent.filters.freeVisit) {
      out.gratisBezoek = '1';
    }
    return out;
  }

  /**
   * @param {Record<string, string>} query
   * @returns {{ ok: true }|{ ok: false, code: string, field: string }}
   */
  function rejectUnsupportedQueryKeys(query) {
    query = query || {};
    for (var i = 0; i < REJECTED_QUERY_KEYS.length; i++) {
      var k = REJECTED_QUERY_KEYS[i];
      if (query[k] != null && String(query[k]).trim() !== '') {
        return { ok: false, code: 'unsupported_filter', field: k };
      }
    }
    return { ok: true };
  }

  /**
   * Whether draft differs from applied sheet fields.
   * @param {object} draft
   * @param {object} intent
   * @returns {boolean}
   */
  function isDraftDirty(draft, intent) {
    var applied = draftFromIntent(intent);
    draft = draft || applied;
    return (
      String(draft.categoryId || '') !== String(applied.categoryId || '') ||
      String(draft.serviceId || '') !== String(applied.serviceId || '') ||
      String(draft.availability || '') !== String(applied.availability || '') ||
      !!draft.pricedOnly !== !!applied.pricedOnly ||
      String(draft.minRating || '') !== String(applied.minRating || '') ||
      !!draft.freeVisit !== !!applied.freeVisit
    );
  }

  /**
   * Category-specific decision filters. Options are existing taxonomy service ids (never invented),
   * mapped onto the shared `dienst` filter. Offered only when providers in the search context
   * genuinely differ on them (card.serviceIds).
   */
  var CATEGORY_FILTERS = {
    dakwerken: {
      id: 'roof_type',
      label: 'Type dak',
      allLabel: 'Alle daktypes',
      options: [
        { value: 'hellend', label: 'Hellend dak' },
        { value: 'plat', label: 'Plat dak' }
      ]
    }
  };

  function hasCardData(cards, fn) {
    var yes = 0;
    cards.forEach(function (c) { if (fn(c)) yes++; });
    return yes;
  }

  /**
   * Which filter groups are meaningful for the (unfiltered) search context.
   * A group is only true when it would actually refine the set and its data is reliable.
   * @param {Array<object>} cards  context cards (search without sheet filters)
   * @param {object} [intent]
   * @param {{ filters?: string[] }} [caps]  backend capabilities (default: availability + pricing only)
   */
  function supportFromCards(cards, intent, caps) {
    cards = Array.isArray(cards) ? cards : [];
    var advertised = caps && Array.isArray(caps.filters) ? caps.filters : ['availability', 'pricing'];
    var total = cards.length;
    var out = { total: total, priced: false, availability: false, rating: false, freeVisit: false, category: null };
    if (total < 2) return out;

    var priced = hasCardData(cards, function (c) { return c && c.hasPublicPricing === true; });
    out.priced = advertised.indexOf('pricing') >= 0 && priced > 0 && priced < total;

    var open = hasCardData(cards, function (c) { return c && c.capacityId === 'available'; });
    out.availability = advertised.indexOf('availability') >= 0 && open > 0 && open < total;

    if (advertised.indexOf('minRating') >= 0) {
      var ratings = [];
      cards.forEach(function (c) {
        var g = c && c.google;
        if (g && g.show === true && g.status === 'live' && Number(g.count) > 0 && Number(g.rating) > 0) {
          ratings.push(Number(g.rating));
        }
      });
      // Enough genuine reviews, and at least one threshold really splits the set.
      var ge40 = ratings.filter(function (r) { return r >= 4.0; }).length;
      var ge45 = ratings.filter(function (r) { return r >= 4.5; }).length;
      out.rating = ratings.length >= 3 && ((ge40 > 0 && ge40 < total) || (ge45 > 0 && ge45 < total));
    }

    if (advertised.indexOf('freeFirstVisit') >= 0) {
      var free = hasCardData(cards, function (c) { return c && c.freeFirstVisit === true; });
      out.freeVisit = free > 0 && free < total;
    }

    var catId = intent && intent.work && intent.work.categoryId;
    var cf = catId && CATEGORY_FILTERS[catId];
    if (cf && Taxonomy) {
      var opts = cf.options.filter(function (o) {
        if (!Taxonomy.isServiceId(catId, o.value)) return false;
        var n = hasCardData(cards, function (c) {
          return c && Array.isArray(c.serviceIds) && c.serviceIds.indexOf(o.value) >= 0;
        });
        return n > 0 && n < total;
      });
      if (opts.length >= 1) out.category = { id: cf.id, label: cf.label, allLabel: cf.allLabel, options: opts };
    }
    return out;
  }

  return {
    CATEGORY_FILTERS: CATEGORY_FILTERS,
    supportFromCards: supportFromCards,
    DEFINITIONS: DEFINITIONS,
    CAPACITY_VALUES: CAPACITY_VALUES.slice(),
    REJECTED_QUERY_KEYS: REJECTED_QUERY_KEYS.slice(),
    get: get,
    listAll: listAll,
    listSheetFilters: listSheetFilters,
    isApplicable: isApplicable,
    optionsFor: optionsFor,
    specializationOptions: specializationOptions,
    draftFromIntent: draftFromIntent,
    emptyDraft: emptyDraft,
    validateValue: validateValue,
    draftToIntentFields: draftToIntentFields,
    toApiFilterParams: toApiFilterParams,
    rejectUnsupportedQueryKeys: rejectUnsupportedQueryKeys,
    isDraftDirty: isDraftDirty,
    intentContext: intentContext
  };
});
