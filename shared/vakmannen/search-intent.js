/**
 * ELYAN SearchIntent — UI-independent search domain model.
 *
 * Browser + Node. No DOM / window / location APIs.
 *
 * Work kinds:
 * - all: no category/service
 * - category: broad trade selected
 * - service: specific service within a category
 *
 * Values on the intent are only **selected** (valid) or **absent** (null).
 * Invalid inputs are recorded on `issues` and not copied into selected fields.
 *
 * @typedef {'all'|'category'|'service'} WorkKind
 * @typedef {'none'|'postcode'|'gemeente'|'province'} LocationKind
 * @typedef {'relevance'|'distance'|'newest'} SearchSort
 * @typedef {''|'available'|'limited'|'full'} AvailabilityFilter
 *
 * @typedef {{
 *   kind: WorkKind,
 *   categoryId: string|null,
 *   serviceId: string|null
 * }} WorkIntent
 *
 * @typedef {{
 *   kind: LocationKind,
 *   postcode: string|null,
 *   gemeente: string|null,
 *   provincieId: string|null
 * }} LocationIntent
 *
 * @typedef {{
 *   availability: AvailabilityFilter,
 *   includeUnpriced: boolean
 * }} FiltersIntent
 *
 * @typedef {{
 *   code: string,
 *   field?: string,
 *   raw?: string,
 *   message?: string
 * }} SearchIssue
 *
 * @typedef {{
 *   work: WorkIntent,
 *   location: LocationIntent,
 *   filters: FiltersIntent,
 *   sort: SearchSort,
 *   page: number,
 *   pageSize: number,
 *   issues: SearchIssue[]
 * }} SearchIntent
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./taxonomy-provider'));
  } else {
    var EV = root.ElyanVakmannen = root.ElyanVakmannen || {};
    EV.SearchIntent = factory(EV.TaxonomyProvider);
  }
})(typeof self !== 'undefined' ? self : this, function (Taxonomy) {
  'use strict';

  var SUPPORTED_SORTS = ['relevance', 'distance', 'newest', 'rating', 'visit', 'start', 'price_asc', 'price_desc'];
  var DEFAULT_PAGE = 1;
  var DEFAULT_PAGE_SIZE = 12;
  var MAX_PAGE_SIZE = 24;
  var AVAIL = ['available', 'limited', 'full'];
  var PUBLIC_PROVINCES = [
    'antwerpen',
    'oost_vlaanderen',
    'west_vlaanderen',
    'vlaams_brabant',
    'limburg',
    'brussel'
  ];

  /**
   * @returns {SearchIntent}
   */
  function emptyIntent() {
    return {
      work: { kind: 'all', categoryId: null, serviceId: null },
      location: { kind: 'none', postcode: null, gemeente: null, provincieId: null },
      filters: { availability: '', includeUnpriced: true, minRating: '', freeVisit: false },
      sort: 'relevance',
      page: DEFAULT_PAGE,
      pageSize: DEFAULT_PAGE_SIZE,
      issues: []
    };
  }

  function pushIssue(issues, issue) {
    issues.push(issue);
  }

  /**
   * Normalize province id to underscore form used by marketplace-location.
   * @param {string} raw
   * @returns {string}
   */
  function normalizeProvincieId(raw) {
    return String(raw || '')
      .trim()
      .toLowerCase()
      .replace(/-/g, '_');
  }

  /**
   * Path regio slug (hyphen) ↔ provincieId (underscore).
   * @param {string} slug
   * @returns {string}
   */
  function regioSlugToProvincieId(slug) {
    return normalizeProvincieId(slug);
  }

  /**
   * @param {string} provincieId
   * @returns {string|null}
   */
  function provincieIdToRegioSlug(provincieId) {
    var id = normalizeProvincieId(provincieId);
    if (PUBLIC_PROVINCES.indexOf(id) < 0) return null;
    return id.replace(/_/g, '-');
  }

  /**
   * @param {string} id
   * @returns {boolean}
   */
  function isProvincieId(id) {
    return PUBLIC_PROVINCES.indexOf(normalizeProvincieId(id)) >= 0;
  }

  /**
   * @param {string} raw
   * @returns {SearchSort|null} null if unsupported/invalid
   */
  function coerceSort(raw) {
    var s = String(raw || '').trim().toLowerCase();
    if (!s || s === 'match' || s === 'aanbevolen') return 'relevance';
    if (SUPPORTED_SORTS.indexOf(s) >= 0) return s;
    return null;
  }

  /**
   * Build a SearchIntent from partial input. Invalid values → issues, not selected fields.
   *
   * @param {object} [input]
   * @returns {SearchIntent}
   */
  function createIntent(input) {
    input = input || {};
    var intent = emptyIntent();
    var issues = intent.issues;

    /* —— work —— */
    var catRaw = input.categoryId != null ? String(input.categoryId).trim() : '';
    var svcRaw = input.serviceId != null ? String(input.serviceId).trim() : '';

    if (catRaw) {
      if (Taxonomy.isCategoryId(catRaw)) {
        intent.work.categoryId = catRaw;
        intent.work.kind = 'category';
      } else {
        pushIssue(issues, {
          code: 'invalid_category',
          field: 'categoryId',
          raw: catRaw,
          message: 'Unknown category id'
        });
      }
    }

    if (svcRaw) {
      if (!intent.work.categoryId) {
        pushIssue(issues, {
          code: 'service_without_category',
          field: 'serviceId',
          raw: svcRaw,
          message: 'Service ignored because no valid category is selected'
        });
      } else if (Taxonomy.isServiceId(intent.work.categoryId, svcRaw)) {
        intent.work.serviceId = svcRaw;
        intent.work.kind = 'service';
      } else {
        pushIssue(issues, {
          code: 'invalid_service',
          field: 'serviceId',
          raw: svcRaw,
          message: 'Unknown service id for category'
        });
      }
    }

    /* —— location —— */
    var pc = input.postcode != null ? String(input.postcode).replace(/\s+/g, '').trim() : '';
    var gem = input.gemeente != null ? String(input.gemeente).trim() : '';
    var prov = input.provincieId != null ? normalizeProvincieId(input.provincieId) : '';

    if (pc) {
      if (/^[1-9][0-9]{3}$/.test(pc)) {
        intent.location.postcode = pc;
      } else {
        pushIssue(issues, {
          code: 'invalid_postcode',
          field: 'postcode',
          raw: pc,
          message: 'Postcode must be 4 digits (Belgian)'
        });
      }
    }

    if (gem) {
      intent.location.gemeente = gem;
    }

    if (prov) {
      if (isProvincieId(prov)) {
        intent.location.provincieId = normalizeProvincieId(prov);
      } else {
        pushIssue(issues, {
          code: 'invalid_province',
          field: 'provincieId',
          raw: String(input.provincieId),
          message: 'Unknown province id'
        });
      }
    }

    if (intent.location.postcode) {
      intent.location.kind = 'postcode';
    } else if (intent.location.gemeente) {
      intent.location.kind = 'gemeente';
    } else if (intent.location.provincieId) {
      intent.location.kind = 'province';
    } else {
      intent.location.kind = 'none';
    }

    /* —— filters —— */
    if (input.availability != null && String(input.availability).trim() !== '') {
      var av = String(input.availability).trim().toLowerCase();
      if (av === 'all') {
        intent.filters.availability = '';
      } else if (AVAIL.indexOf(av) >= 0) {
        intent.filters.availability = av;
      } else {
        pushIssue(issues, {
          code: 'invalid_availability',
          field: 'availability',
          raw: av,
          message: 'Unsupported availability filter'
        });
      }
    }

    if (input.includeUnpriced === false || input.includeUnpriced === 'false') {
      intent.filters.includeUnpriced = false;
    } else {
      intent.filters.includeUnpriced = true;
    }

    var minRating = String(input.minRating == null ? '' : input.minRating).trim();
    intent.filters.minRating = minRating === '40' || minRating === '45' ? minRating : '';
    intent.filters.freeVisit = input.freeVisit === true || input.freeVisit === 'true' || input.freeVisit === '1';

    /* —— sort —— */
    if (input.sort != null && String(input.sort).trim() !== '') {
      var sort = coerceSort(input.sort);
      if (sort) {
        intent.sort = sort;
      } else {
        pushIssue(issues, {
          code: 'unsupported_sort',
          field: 'sort',
          raw: String(input.sort),
          message: 'Sort not supported by production API; defaulting to relevance'
        });
        intent.sort = 'relevance';
      }
    }

    /* —— pagination —— */
    var page = input.page != null ? Number(input.page) : DEFAULT_PAGE;
    if (!isFinite(page) || page < 1 || Math.floor(page) !== page) {
      if (input.page != null && String(input.page).trim() !== '') {
        pushIssue(issues, {
          code: 'invalid_page',
          field: 'page',
          raw: String(input.page),
          message: 'Invalid page; using default'
        });
      }
      intent.page = DEFAULT_PAGE;
    } else {
      intent.page = page;
    }

    var pageSize = input.pageSize != null ? Number(input.pageSize) : DEFAULT_PAGE_SIZE;
    if (!isFinite(pageSize) || pageSize < 1 || Math.floor(pageSize) !== pageSize) {
      if (input.pageSize != null && String(input.pageSize).trim() !== '') {
        pushIssue(issues, {
          code: 'invalid_page_size',
          field: 'pageSize',
          raw: String(input.pageSize),
          message: 'Invalid pageSize; using default'
        });
      }
      intent.pageSize = DEFAULT_PAGE_SIZE;
    } else if (pageSize > MAX_PAGE_SIZE) {
      pushIssue(issues, {
        code: 'page_size_clamped',
        field: 'pageSize',
        raw: String(input.pageSize),
        message: 'pageSize clamped to max ' + MAX_PAGE_SIZE
      });
      intent.pageSize = MAX_PAGE_SIZE;
    } else {
      intent.pageSize = pageSize;
    }

    return intent;
  }

  /**
   * API-facing query object (only supported keys/values).
   * Omits empty optionals. Never emits unsupported sort.
   *
   * @param {SearchIntent} intent
   * @returns {object}
   */
  function toApiQuery(intent) {
    intent = intent || emptyIntent();
    var q = {};
    if (intent.work.categoryId) q.category = intent.work.categoryId;
    if (intent.work.serviceId) q.dienst = intent.work.serviceId;
    if (intent.location.postcode) q.postcode = intent.location.postcode;
    if (intent.location.gemeente) q.gemeente = intent.location.gemeente;
    if (intent.location.provincieId) q.provincie = intent.location.provincieId;
    if (intent.filters.availability) q.availability = intent.filters.availability;
    if (intent.filters.includeUnpriced === false) q.includeUnpriced = 'false';
    if (intent.filters.minRating) q.minRating = intent.filters.minRating;
    if (intent.filters.freeVisit) q.gratisBezoek = '1';
    var sort = intent.sort && SUPPORTED_SORTS.indexOf(intent.sort) >= 0 ? intent.sort : 'relevance';
    if (sort !== 'relevance') q.sort = sort;
    if (intent.page && intent.page !== DEFAULT_PAGE) q.page = String(intent.page);
    if (intent.pageSize && intent.pageSize !== DEFAULT_PAGE_SIZE) q.pageSize = String(intent.pageSize);
    return q;
  }

  return {
    SUPPORTED_SORTS: SUPPORTED_SORTS.slice(),
    DEFAULT_PAGE: DEFAULT_PAGE,
    DEFAULT_PAGE_SIZE: DEFAULT_PAGE_SIZE,
    MAX_PAGE_SIZE: MAX_PAGE_SIZE,
    PUBLIC_PROVINCES: PUBLIC_PROVINCES.slice(),
    emptyIntent: emptyIntent,
    createIntent: createIntent,
    coerceSort: coerceSort,
    normalizeProvincieId: normalizeProvincieId,
    regioSlugToProvincieId: regioSlugToProvincieId,
    provincieIdToRegioSlug: provincieIdToRegioSlug,
    isProvincieId: isProvincieId,
    toApiQuery: toApiQuery
  };
});
